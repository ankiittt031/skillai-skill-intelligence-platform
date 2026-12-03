import re
from typing import Dict, List, Optional, Tuple
from sqlalchemy.orm import Session

from app.models.entities import (
    AssessmentResult,
    Competency,
    EmployeeProfile,
    JobRole,
    RoleCompetency,
    User,
    UserCompetency,
)
from app.schemas.schemas import ManualSkillItem, QuestionnaireAnswer
from app.services.embeddings import get_semantic_engine
from app.services.questionnaire_bank import QUESTIONNAIRE_BANK

LEVEL_LABELS = {
    0: "No Knowledge",
    1: "Beginner",
    2: "Basic",
    3: "Intermediate",
    4: "Advanced",
    5: "Expert",
}


def _normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").lower()).strip()


def _phrase_in_text(phrase: str, text: str) -> bool:
    p = _normalize_text(phrase)
    if not p:
        return False
    # Word-boundary match for short tokens like 'r', 'ai', 'sql', 'gis', 'sas'
    pattern = r"(?<![a-z0-9])" + re.escape(p) + r"(?![a-z0-9])"
    return re.search(pattern, text) is not None


def _ensure_competency_embeddings(db: Session, competencies: List[Competency]) -> None:
    engine = get_semantic_engine()
    docs = [f"{c.name}. {c.category}. {c.description}. {' '.join(c.keywords or [])}" for c in competencies]
    engine.fit_corpus(docs)
    updated = False
    for comp, doc in zip(competencies, docs):
        if not comp.embedding:
            comp.embedding = engine.encode(doc)
            updated = True
    if updated:
        db.commit()


def run_ai_profile_assessment(db: Session, user: User) -> AssessmentResult:
    profile: Optional[EmployeeProfile] = (
        db.query(EmployeeProfile).filter(EmployeeProfile.user_id == user.id).first()
    )
    if not profile:
        raise ValueError("Employee profile must be created before running AI profile analysis.")

    competencies: List[Competency] = db.query(Competency).all()
    _ensure_competency_embeddings(db, competencies)
    engine = get_semantic_engine()

    declared_all = [
        *(profile.existing_technical_skills or []),
        *(profile.statistical_skills or []),
        *(profile.behavioural_skills or []),
    ]
    declared_text = _normalize_text(" , ".join(declared_all))
    experience_text = _normalize_text(
        f"{profile.designation} {profile.current_assignment or ''} {profile.work_experience_summary or ''}"
    )
    education_training_text = _normalize_text(
        f"{profile.educational_qualification or ''} {profile.previous_training or ''}"
    )
    full_profile_text = _normalize_text(
        f"{declared_text} {experience_text} {education_training_text} {profile.career_goals or ''}"
    )
    profile_vec = engine.encode(full_profile_text)

    years = float(profile.work_experience_years or 0.0)
    existing_map: Dict[int, UserCompetency] = {
        uc.competency_id: uc
        for uc in db.query(UserCompetency).filter(UserCompetency.user_id == user.id).all()
    }

    evaluated_details = []
    score_sum = 0.0

    for comp in competencies:
        terms = [comp.name] + list(comp.keywords or [])
        in_declared = any(_phrase_in_text(term, declared_text) for term in terms)
        in_experience = any(_phrase_in_text(term, experience_text) for term in terms)
        in_edu_train = any(_phrase_in_text(term, education_training_text) for term in terms)
        sem_sim = engine.cosine_similarity(profile_vec, comp.embedding)

        # Conservative rule-based + semantic scoring:
        # Never automatically assigns Expert (5) just because a skill appears in profile.
        inferred_level = 0
        evidence_parts: List[str] = []

        if in_declared:
            inferred_level = max(inferred_level, 2)  # Conservative Basic baseline for declared skill
            evidence_parts.append("listed in self-declared skills")

        if in_experience:
            inferred_level = max(inferred_level, 2)
            if years >= 6.0 and (in_declared or in_edu_train):
                inferred_level = max(inferred_level, 3)
            evidence_parts.append("evidenced in current assignment / work experience")

        if in_edu_train:
            inferred_level = max(inferred_level, 2)
            if in_experience or years >= 4.0:
                inferred_level = min(3, inferred_level + 1)
            evidence_parts.append("supported by academic qualification or previous training")

        if inferred_level == 0 and sem_sim >= 0.34:
            inferred_level = 1
            evidence_parts.append(f"weak semantic match ({sem_sim:.2f}) from profile context")
        elif inferred_level >= 2 and sem_sim >= 0.48 and years >= 8.0 and in_experience and in_edu_train:
            # Cap AI-inferred level at 4; level 5 requires verified assessment/demonstration
            inferred_level = 4
            evidence_parts.append(f"strong semantic alignment ({sem_sim:.2f}) with {years:.1f} yrs experience")

        self_declared_val = 2 if in_declared else None
        existing = existing_map.get(comp.id)

        # Respect prior verified assessments if higher or explicitly verified
        if existing and existing.verified_level is not None:
            effective_level = existing.verified_level
            source_type = "assessment_verified"
            confidence = 0.92
            explanation = (
                f"Assessment-verified Level {effective_level} ({LEVEL_LABELS[effective_level]}). "
                f"AI profile analysis independently inferred Level {inferred_level} ({LEVEL_LABELS[inferred_level]}) "
                f"based on: {', '.join(evidence_parts) if evidence_parts else 'no strong profile evidence'}."
            )
        else:
            effective_level = inferred_level
            if in_declared and not in_experience and not in_edu_train:
                source_type = "self_declared"
                confidence = 0.55
            else:
                source_type = "ai_inferred"
                confidence = round(min(0.84, 0.45 + sem_sim * 0.35 + (0.1 if in_experience else 0.0)), 2)

            if evidence_parts:
                explanation = (
                    f"{'Self-declared' if source_type == 'self_declared' else 'AI-inferred'} Level {effective_level} "
                    f"({LEVEL_LABELS[effective_level]}): {'; '.join(evidence_parts)} (semantic similarity {sem_sim:.2f}). "
                    f"Conservatively capped below Expert (5) until verified via competency questionnaire or trainer review."
                )
            else:
                explanation = (
                    f"AI-inferred Level 0 (No Knowledge): no direct keyword or strong semantic evidence "
                    f"(similarity {sem_sim:.2f}) found in profile, training, or assignment."
                )

        if existing:
            existing.ai_inferred_level = inferred_level
            if self_declared_val is not None:
                existing.self_declared_level = existing.self_declared_level or self_declared_val
            existing.current_level = effective_level
            existing.source_type = source_type
            existing.confidence_score = confidence
            existing.explanation = explanation
        else:
            uc = UserCompetency(
                user_id=user.id,
                competency_id=comp.id,
                current_level=effective_level,
                self_declared_level=self_declared_val,
                ai_inferred_level=inferred_level,
                verified_level=None,
                source_type=source_type,
                confidence_score=confidence,
                explanation=explanation,
            )
            db.add(uc)

        score_sum += (effective_level / 5.0) * 100.0
        evaluated_details.append(
            {
                "competency_id": comp.id,
                "competency_name": comp.name,
                "category": comp.category,
                "inferred_level": inferred_level,
                "effective_level": effective_level,
                "source_type": source_type,
                "semantic_similarity": round(sem_sim, 3),
                "explanation": explanation,
            }
        )

    overall_score = round(score_sum / max(1, len(competencies)), 1)
    detected_count = sum(1 for item in evaluated_details if item["effective_level"] > 0)

    summary = (
        f"AI Profile Analysis evaluated {len(competencies)} framework competencies using "
        f"{engine.backend_name} semantic matching and conservative rule-based scoring. "
        f"Identified {detected_count} active competencies across your profile (overall raw index {overall_score}%). "
        f"Self-declared and AI-inferred skills are explicitly separated from assessment-verified scores."
    )

    result = AssessmentResult(
        user_id=user.id,
        assessment_type="ai_profile_analysis",
        overall_score=overall_score,
        skills_evaluated_count=len(competencies),
        summary=summary,
        details={
            "embedding_backend": engine.backend_name,
            "detected_skills_count": detected_count,
            "competencies": evaluated_details,
        },
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return result


def run_manual_assessment(
    db: Session,
    target_user: User,
    assessor: User,
    items: List[ManualSkillItem],
) -> AssessmentResult:
    if not items:
        raise ValueError("At least one manual skill rating is required.")

    is_verifier = assessor.role in ("Trainer", "Administrator")
    comp_map = {c.id: c for c in db.query(Competency).all()}
    existing_map = {
        uc.competency_id: uc
        for uc in db.query(UserCompetency).filter(UserCompetency.user_id == target_user.id).all()
    }

    updated_items = []
    for item in items:
        comp = comp_map.get(item.competency_id)
        if not comp:
            continue
        uc = existing_map.get(comp.id)
        source_type = "assessment_verified" if is_verifier else "self_declared"
        note_text = f" Note: {item.notes}" if item.notes else ""
        explanation = (
            f"{'Trainer/Admin verified' if is_verifier else 'Self-declared'} manual assessment "
            f"set proficiency to Level {item.level} ({LEVEL_LABELS[item.level]}).{note_text}"
        )

        if uc:
            if is_verifier:
                uc.verified_level = item.level
                uc.current_level = item.level
                uc.source_type = "assessment_verified"
                uc.confidence_score = 0.95
            else:
                uc.self_declared_level = item.level
                # Do not override a verified level downward/upward from self-declaration alone
                if uc.verified_level is None:
                    uc.current_level = item.level
                    uc.source_type = "self_declared"
                    uc.confidence_score = 0.65
            uc.explanation = explanation
        else:
            uc = UserCompetency(
                user_id=target_user.id,
                competency_id=comp.id,
                current_level=item.level,
                self_declared_level=None if is_verifier else item.level,
                verified_level=item.level if is_verifier else None,
                source_type=source_type,
                confidence_score=0.95 if is_verifier else 0.65,
                explanation=explanation,
            )
            db.add(uc)

        updated_items.append(
            {
                "competency_id": comp.id,
                "competency_name": comp.name,
                "level": item.level,
                "source_type": source_type,
                "explanation": explanation,
            }
        )

    avg_score = round(
        (sum(i["level"] for i in updated_items) / max(1, len(updated_items))) / 5.0 * 100.0,
        1,
    )
    summary = (
        f"Manual assessment recorded {len(updated_items)} competencies by {assessor.full_name} "
        f"({assessor.role}). Average assessed proficiency: {avg_score}%."
    )
    result = AssessmentResult(
        user_id=target_user.id,
        assessment_type="manual_assessment",
        overall_score=avg_score,
        skills_evaluated_count=len(updated_items),
        summary=summary,
        details={"assessor_role": assessor.role, "items": updated_items},
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return result


def run_questionnaire_assessment(
    db: Session,
    user: User,
    answers: List[QuestionnaireAnswer],
) -> AssessmentResult:
    if not answers:
        raise ValueError("Please answer at least one assessment question.")

    bank_map = {q["id"]: q for q in QUESTIONNAIRE_BANK}
    comp_by_code = {c.code: c for c in db.query(Competency).all()}
    existing_map = {
        uc.competency_id: uc
        for uc in db.query(UserCompetency).filter(UserCompetency.user_id == user.id).all()
    }

    feedback_items = []
    correct_count = 0

    for ans in answers:
        q = bank_map.get(ans.question_id)
        if not q:
            continue
        is_correct = ans.selected_option_index == q["correct_index"]
        if is_correct:
            correct_count += 1
        awarded = q["awarded_level_if_correct"] if is_correct else (1 if ans.selected_option_index > 0 else 0)

        comp = comp_by_code.get(q["competency_code"])
        if comp:
            explanation = (
                f"Questionnaire verified ({q['id']}): "
                f"{'Correct technical response' if is_correct else 'Incorrect/introductory response'} "
                f"-> Verified Level {awarded} ({LEVEL_LABELS[awarded]})."
            )
            uc = existing_map.get(comp.id)
            if uc:
                uc.verified_level = awarded
                uc.current_level = awarded
                uc.source_type = "assessment_verified"
                uc.confidence_score = 0.92
                uc.explanation = explanation
            else:
                uc = UserCompetency(
                    user_id=user.id,
                    competency_id=comp.id,
                    current_level=awarded,
                    verified_level=awarded,
                    source_type="assessment_verified",
                    confidence_score=0.92,
                    explanation=explanation,
                )
                db.add(uc)

        feedback_items.append(
            {
                "question_id": q["id"],
                "competency_name": q["competency_name"],
                "category": q["category"],
                "is_correct": is_correct,
                "awarded_level": awarded,
                "correct_option": q["options"][q["correct_index"]],
            }
        )

    score_pct = round((correct_count / max(1, len(feedback_items))) * 100.0, 1)
    summary = (
        f"Competency Questionnaire completed: {correct_count}/{len(feedback_items)} correct "
        f"({score_pct}% accuracy). Verified levels have been recorded in your competency ledger."
    )
    result = AssessmentResult(
        user_id=user.id,
        assessment_type="questionnaire",
        overall_score=score_pct,
        skills_evaluated_count=len(feedback_items),
        summary=summary,
        details={"correct_count": correct_count, "total": len(feedback_items), "items": feedback_items},
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return result

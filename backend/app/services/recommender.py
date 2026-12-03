from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.entities import (
    Competency,
    CourseRecommendation,
    EmployeeProfile,
    LearningPathway,
    LearningProgress,
    LearningResource,
    SkillGapReport,
    User,
)
from app.services.embeddings import get_semantic_engine
from app.services.skill_gap import compute_skill_gap_report


def _ensure_resource_embeddings(db: Session, resources: List[LearningResource]) -> None:
    engine = get_semantic_engine()
    docs = [
        f"{r.title}. {r.provider}. {r.related_skill}. {r.difficulty_level}. {r.description}. {' '.join(r.tags or [])}"
        for r in resources
    ]
    engine.fit_corpus(docs)
    updated = False
    for res, doc in zip(resources, docs):
        if not res.embedding:
            res.embedding = engine.encode(doc)
            updated = True
    if updated:
        db.commit()


def generate_recommendations_and_pathways(db: Session, user: User) -> Dict:
    profile: Optional[EmployeeProfile] = (
        db.query(EmployeeProfile).filter(EmployeeProfile.user_id == user.id).first()
    )
    if not profile:
        raise ValueError("Employee profile is required before generating course recommendations.")

    latest_gap: Optional[SkillGapReport] = (
        db.query(SkillGapReport)
        .filter(SkillGapReport.user_id == user.id)
        .order_by(SkillGapReport.created_at.desc())
        .first()
    )
    if not latest_gap:
        latest_gap = compute_skill_gap_report(db, user)

    resources: List[LearningResource] = db.query(LearningResource).all()
    _ensure_resource_embeddings(db, resources)
    engine = get_semantic_engine()

    user_context_text = (
        f"{profile.job_role_title} {profile.department_name} {profile.designation} "
        f"{profile.current_assignment or ''} {profile.career_goals or ''} "
        f"{profile.educational_qualification or ''}"
    )
    user_vec = engine.encode(user_context_text)

    prev_training_lower = (profile.previous_training or "").lower()
    progress_map: Dict[int, LearningProgress] = {
        lp.resource_id: lp
        for lp in db.query(LearningProgress).filter(LearningProgress.user_id == user.id).all()
    }

    # Build gap lookup by competency_id and name
    gap_by_comp_id = {item["competency_id"]: item for item in latest_gap.detailed_items}
    gap_by_name = {item["competency_name"].lower(): item for item in latest_gap.detailed_items}

    # Clear previous recommendations for clean regeneration
    db.query(CourseRecommendation).filter(CourseRecommendation.user_id == user.id).delete()
    db.query(LearningPathway).filter(LearningPathway.user_id == user.id).delete()

    scored_recommendations = []
    for res in resources:
        gap_item = None
        if res.competency_id and res.competency_id in gap_by_comp_id:
            gap_item = gap_by_comp_id[res.competency_id]
        elif res.related_skill.lower() in gap_by_name:
            gap_item = gap_by_name[res.related_skill.lower()]

        gap_val = gap_item["gap"] if gap_item else 0
        current_lvl = gap_item["current_level"] if gap_item else 0
        required_lvl = gap_item["required_level"] if gap_item else 2
        priority_weight = gap_item["priority_weight"] if gap_item else 1.0

        # Skip courses for already achieved competencies unless career goal strongly aligns
        sem_sim = engine.cosine_similarity(user_vec, res.embedding)
        if gap_val == 0 and sem_sim < 0.35:
            continue

        # 1. Gap severity component (0..1)
        gap_score = min(1.0, (gap_val / 4.0) * (priority_weight / 1.5)) if gap_val > 0 else 0.1

        # 2. Difficulty alignment component (0..1)
        # Prefer courses targeting current_lvl + 1 or + 2 up to required_lvl
        ideal_next = min(5, current_lvl + 1)
        level_distance = abs(res.target_level - ideal_next)
        if res.target_level <= current_lvl and gap_val > 0:
            diff_align = 0.25  # Below current level
        elif res.target_level > current_lvl + 2 and current_lvl == 0:
            diff_align = 0.45  # Too advanced for complete beginner
        else:
            diff_align = max(0.2, 1.0 - 0.22 * level_distance)

        # 3. Novelty vs previous training & completed courses
        prog = progress_map.get(res.id)
        is_completed = prog is not None and prog.status == "completed"
        already_in_prev = res.title.lower() in prev_training_lower
        novelty_score = 0.15 if (is_completed or already_in_prev) else 1.0

        # Weighted transparent total score (0..100)
        total_score = round(
            (0.45 * gap_score + 0.25 * sem_sim + 0.20 * diff_align + 0.10 * novelty_score) * 100.0,
            1,
        )

        if gap_val >= 2 or (gap_item and gap_item["priority"] == "Critical"):
            rec_priority = "Critical"
        elif gap_val == 1 and required_lvl >= 3:
            rec_priority = "High"
        elif gap_val >= 1:
            rec_priority = "Medium"
        else:
            rec_priority = "Low"

        reason = (
            f"Addresses '{res.related_skill}' skill gap of {gap_val} level(s) "
            f"(Current: {current_lvl}/5 -> Required: {required_lvl}/5 for {profile.job_role_title}). "
            f"{res.difficulty_level} module aligns with your current stage (semantic match {sem_sim:.2f})."
        )
        if is_completed:
            reason += " [Already marked Completed in your learning log.]"

        rec = CourseRecommendation(
            user_id=user.id,
            resource_id=res.id,
            priority=rec_priority,
            relevance_score=total_score,
            semantic_similarity=round(sem_sim, 3),
            gap_addressed=gap_val,
            reason=reason,
            score_breakdown={
                "gap_component": round(gap_score * 45.0, 1),
                "semantic_component": round(sem_sim * 25.0, 1),
                "difficulty_alignment": round(diff_align * 20.0, 1),
                "novelty_component": round(novelty_score * 10.0, 1),
            },
        )
        scored_recommendations.append(rec)

    scored_recommendations.sort(key=lambda r: (-r.gap_addressed, -r.relevance_score))
    top_recs = scored_recommendations[:18]
    for rec in top_recs:
        db.add(rec)

    # Module G: Build sequenced Learning Pathways for top 4 competencies with gaps
    gap_items_sorted = [
        item for item in latest_gap.detailed_items if item["gap"] > 0
    ]
    gap_items_sorted.sort(key=lambda x: (-x["gap"], -x["priority_weight"]))

    pathways_created = []
    for item in gap_items_sorted[:4]:
        comp_id = item["competency_id"]
        comp_name = item["competency_name"]
        matching_resources = [
            r for r in resources
            if r.competency_id == comp_id or r.related_skill.lower() == comp_name.lower()
        ]
        # Order Beginner -> Intermediate -> Advanced using sequence_order & target_level
        matching_resources.sort(key=lambda r: (r.target_level, r.sequence_order, r.duration_hours))

        if not matching_resources:
            continue

        steps = []
        for idx, res in enumerate(matching_resources, start=1):
            prog = progress_map.get(res.id)
            status = prog.status if prog else "pending"
            pct = prog.progress_percent if prog else 0
            steps.append(
                {
                    "step_number": idx,
                    "resource_id": res.id,
                    "code": res.code,
                    "title": res.title,
                    "provider": res.provider,
                    "is_sample_catalogue": res.is_sample_catalogue,
                    "difficulty_level": res.difficulty_level,
                    "target_level": res.target_level,
                    "duration_hours": res.duration_hours,
                    "expected_outcome": res.expected_outcome,
                    "status": status,
                    "progress_percent": pct,
                }
            )

        pathway = LearningPathway(
            user_id=user.id,
            title=f"{comp_name} Mastery Pathway",
            target_competency=comp_name,
            current_level=item["current_level"],
            target_level=item["required_level"],
            expected_improvement=float(item["gap"]),
            steps=steps,
        )
        db.add(pathway)
        pathways_created.append(pathway)

    db.commit()
    return {
        "recommendations_count": len(top_recs),
        "pathways_count": len(pathways_created),
    }

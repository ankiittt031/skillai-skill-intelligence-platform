import json
from typing import Dict, Optional
import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.entities import (
    CourseRecommendation,
    EmployeeProfile,
    LearningPathway,
    LearningResource,
    SkillGapReport,
    User,
    UserCompetency,
)


def _build_local_analytical_answer(
    question: str,
    user: User,
    profile: Optional[EmployeeProfile],
    gap_report: Optional[SkillGapReport],
    recommendations: list,
    pathways: list,
) -> Dict:
    q = question.lower().strip()
    role_title = profile.job_role_title if profile else "Statistical Officer"

    if not gap_report:
        return {
            "answer": (
                "No skill gap report has been generated for your account yet. "
                "Please save your Employee Profile and run 'AI Profile Assessment' + 'Analyze Skill Gaps' "
                "so I can analyze your exact competencies, missing skills, and personalized courses."
            ),
            "engine_used": "local_analytical_engine",
            "is_llm_generated": False,
            "highlights": ["Run AI Profile Analysis", "Generate Skill Gap Report"],
        }

    critical = gap_report.critical_skill_gaps or []
    missing = gap_report.missing_skills or []
    weak = gap_report.weak_competencies or []

    # Check if user asks about a specific skill mentioned in their question
    mentioned_item = None
    for item in gap_report.detailed_items:
        if item["competency_name"].lower() in q:
            mentioned_item = item
            break

    if mentioned_item:
        name = mentioned_item["competency_name"]
        matching_recs = [
            (rec, res)
            for rec, res in recommendations
            if res.related_skill.lower() == name.lower()
        ]
        course_lines = [
            f"- {res.title} ({res.provider}, {res.difficulty_level}, {res.duration_hours}h) — {rec.reason}"
            for rec, res in matching_recs[:3]
        ]
        answer = (
            f"For '{name}' (Category: {mentioned_item['category']}), your current level is "
            f"{mentioned_item['current_level']}/5 ({mentioned_item['current_label']}) against a role requirement "
            f"of {mentioned_item['required_level']}/5 ({mentioned_item['required_label']}) for {role_title}. "
            f"This creates a skill gap of {mentioned_item['gap']} level(s) with priority '{mentioned_item['priority']}'.\n\n"
        )
        if course_lines:
            answer += "Recommended training modules for this skill:\n" + "\n".join(course_lines)
        else:
            answer += "Complete an assessment or regenerate recommendations to map specific courses to this competency."
        return {
            "answer": answer,
            "engine_used": "local_analytical_engine",
            "is_llm_generated": False,
            "highlights": [f"{name}: Gap {mentioned_item['gap']}", f"Priority: {mentioned_item['priority']}"],
        }

    if any(k in q for k in ("first", "priority", "start", "focus", "urgent")):
        top_items = critical[:3] if critical else weak[:3]
        if not top_items:
            answer = (
                f"You currently have no unmet skill gaps for {role_title} (Overall score: "
                f"{gap_report.overall_competency_score}%). You can focus on emerging competencies or advanced verification."
            )
        else:
            lines = [
                f"{idx}. {it['competency_name']} — Current {it['current_level']}/5 vs Required {it['required_level']}/5 "
                f"(Gap {it['gap']}, Priority: {it['priority']})"
                for idx, it in enumerate(top_items, start=1)
            ]
            answer = (
                f"Based on your weighted gap severity for {role_title}, improve these competencies first:\n"
                + "\n".join(lines)
                + "\n\nStarting with your #1 critical gap will yield the highest competency score gain."
            )
        return {
            "answer": answer,
            "engine_used": "local_analytical_engine",
            "is_llm_generated": False,
            "highlights": [it["competency_name"] for it in top_items],
        }

    if any(k in q for k in ("course", "recommend", "training", "igot", "nssta", "suitable", "designation")):
        if not recommendations:
            answer = "No course recommendations are stored yet. Click 'Generate Recommendations' to rank iGOT Karmayogi, NSSTA TPAC, and Internal courses for your profile."
        else:
            lines = [
                f"{idx}. {res.title} [{res.provider} | {res.difficulty_level} | Priority: {rec.priority}] — {rec.reason}"
                for idx, (rec, res) in enumerate(recommendations[:5], start=1)
            ]
            answer = (
                f"Top personalized courses for your designation ({profile.designation if profile else role_title}) "
                f"and role ({role_title}) from our sample catalogue:\n" + "\n".join(lines)
            )
        return {
            "answer": answer,
            "engine_used": "local_analytical_engine",
            "is_llm_generated": False,
            "highlights": [res.title for _, res in recommendations[:3]],
        }

    if any(k in q for k in ("improve", "score", "pathway", "roadmap", "how")):
        steps_count = sum(len(p.steps or []) for p in pathways)
        top_gaps = ", ".join(it["competency_name"] for it in (critical[:3] or weak[:3])) or "None"
        answer = (
            f"Your current overall competency score for {role_title} is {gap_report.overall_competency_score}%.\n\n"
            f"Actionable steps to raise your score:\n"
            f"1. Verify self-declared/AI-inferred skills by completing the Competency Assessment Questionnaire.\n"
            f"2. Address critical gaps ({top_gaps}) using your {len(pathways)} personalized learning pathway(s) "
            f"({steps_count} sequenced modules across Beginner to Advanced).\n"
            f"3. Mark completed iGOT Karmayogi / NSSTA TPAC modules in Learning Progress and re-run Skill Gap Analysis."
        )
        return {
            "answer": answer,
            "engine_used": "local_analytical_engine",
            "is_llm_generated": False,
            "highlights": [f"Score: {gap_report.overall_competency_score}%", f"Active Pathways: {len(pathways)}"],
        }

    # Default comprehensive skill gap summary
    crit_names = [c["competency_name"] for c in critical[:5]]
    miss_names = [m["competency_name"] for m in missing[:5]]
    answer = (
        f"Skill Intelligence Summary for {user.full_name} ({role_title}):\n"
        f"- Overall Role Readiness Score: {gap_report.overall_competency_score}%\n"
        f"- Critical Skill Gaps ({len(critical)}): {', '.join(crit_names) if crit_names else 'None'}\n"
        f"- Missing Skills at Level 0 ({len(missing)}): {', '.join(miss_names) if miss_names else 'None'}\n"
        f"- Achieved Competencies: {len(gap_report.achieved_competencies or [])}\n\n"
        f"{gap_report.narrative_summary}"
    )
    return {
        "answer": answer,
        "engine_used": "local_analytical_engine",
        "is_llm_generated": False,
        "highlights": crit_names[:3] if crit_names else ["Role Readiness Overview"],
    }


def answer_assistant_question(db: Session, user: User, question: str) -> Dict:
    settings = get_settings()
    profile = db.query(EmployeeProfile).filter(EmployeeProfile.user_id == user.id).first()
    gap_report = (
        db.query(SkillGapReport)
        .filter(SkillGapReport.user_id == user.id)
        .order_by(SkillGapReport.created_at.desc())
        .first()
    )
    recommendations = (
        db.query(CourseRecommendation, LearningResource)
        .join(LearningResource, CourseRecommendation.resource_id == LearningResource.id)
        .filter(CourseRecommendation.user_id == user.id)
        .order_by(CourseRecommendation.relevance_score.desc())
        .all()
    )
    pathways = db.query(LearningPathway).filter(LearningPathway.user_id == user.id).all()

    local_resp = _build_local_analytical_answer(question, user, profile, gap_report, recommendations, pathways)

    if settings.LLM_API_KEY and settings.LLM_PROVIDER.lower() != "none":
        context_payload = {
            "employee_name": user.full_name,
            "role": profile.job_role_title if profile else "Statistical Officer",
            "overall_score": gap_report.overall_competency_score if gap_report else None,
            "critical_gaps": (gap_report.critical_skill_gaps or [])[:6] if gap_report else [],
            "top_recommendations": [
                {
                    "title": res.title,
                    "provider": res.provider,
                    "skill": res.related_skill,
                    "priority": rec.priority,
                    "reason": rec.reason,
                }
                for rec, res in recommendations[:6]
            ],
        }
        try:
            with httpx.Client(timeout=15.0) as client:
                resp = client.post(
                    f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions",
                    headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
                    json={
                        "model": settings.LLM_MODEL,
                        "messages": [
                            {
                                "role": "system",
                                "content": (
                                    "You are SkillAI Assistant for India's Official Statistical System. "
                                    "Answer strictly using the provided grounded employee skill data. Do not invent courses."
                                ),
                            },
                            {
                                "role": "user",
                                "content": f"Context:\n{json.dumps(context_payload)}\n\nQuestion: {question}",
                            },
                        ],
                        "temperature": 0.2,
                    },
                )
                resp.raise_for_status()
                data = resp.json()
                llm_text = data["choices"][0]["message"]["content"]
                return {
                    "answer": llm_text,
                    "engine_used": f"llm:{settings.LLM_MODEL}",
                    "is_llm_generated": True,
                    "highlights": local_resp["highlights"],
                }
        except Exception:
            local_resp["answer"] = (
                "[External LLM unreachable; responded via Local Analytical Engine]\n\n"
                + local_resp["answer"]
            )
            return local_resp

    return local_resp

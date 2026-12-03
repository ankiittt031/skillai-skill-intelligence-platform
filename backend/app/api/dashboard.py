from collections import Counter, defaultdict
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import resolve_target_user
from app.api.recommendations import get_learning_pathways, get_recommendations
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import (
    AssessmentResult,
    Competency,
    CourseRecommendation,
    EmployeeProfile,
    LearningProgress,
    LearningResource,
    SkillGapReport,
    User,
    UserCompetency,
)
from app.schemas.schemas import AssistantQuestionRequest
from app.services.assistant import answer_assistant_question
from app.services.skill_gap import compute_skill_gap_report

router = APIRouter(tags=["Dashboards & AI Assistant"])


@router.get("/api/dashboard/learner/{user_id}")
def get_learner_dashboard(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    profile = db.query(EmployeeProfile).filter(EmployeeProfile.user_id == target_user.id).first()
    if not profile:
        return {
            "user": {"id": target_user.id, "full_name": target_user.full_name, "role": target_user.role},
            "profile_complete": False,
            "overall_competency_score": 0.0,
            "skills_assessed_count": 0,
            "skills_requiring_improvement": 0,
            "critical_gaps_count": 0,
            "domain_scores": {},
            "competency_distribution": [],
            "recommended_courses": [],
            "learning_path": {"pathways": [], "summary": {"total_courses": 0, "completed": 0, "in_progress": 0, "pending": 0, "progress_percent": 0}},
            "recent_assessments": [],
        }

    latest_gap = (
        db.query(SkillGapReport)
        .filter(SkillGapReport.user_id == target_user.id)
        .order_by(SkillGapReport.created_at.desc())
        .first()
    )
    if not latest_gap:
        latest_gap = compute_skill_gap_report(db, target_user)

    user_comps = (
        db.query(UserCompetency, Competency)
        .join(Competency, UserCompetency.competency_id == Competency.id)
        .filter(UserCompetency.user_id == target_user.id)
        .all()
    )

    skills_assessed = sum(1 for uc, _ in user_comps if uc.current_level > 0)
    source_counts = Counter(uc.source_type for uc, _ in user_comps if uc.current_level > 0)

    competency_distribution = [
        {"domain": dom, **vals} for dom, vals in (latest_gap.domain_scores or {}).items()
    ]

    recs = get_recommendations(target_user.id, db=db, current_user=current_user)
    learning_path = get_learning_pathways(target_user.id, db=db, current_user=current_user)

    recent_assessments = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == target_user.id)
        .order_by(AssessmentResult.created_at.desc())
        .limit(5)
        .all()
    )

    return {
        "user": {
            "id": target_user.id,
            "full_name": target_user.full_name,
            "email": target_user.email,
            "role": target_user.role,
            "designation": profile.designation,
            "job_role_title": profile.job_role_title,
            "department_name": profile.department_name,
        },
        "profile_complete": True,
        "overall_competency_score": latest_gap.overall_competency_score,
        "skills_assessed_count": skills_assessed,
        "total_framework_skills": len(user_comps),
        "skills_requiring_improvement": len(latest_gap.weak_competencies or []) + len(latest_gap.missing_skills or []),
        "critical_gaps_count": len(latest_gap.critical_skill_gaps or []),
        "achieved_count": len(latest_gap.achieved_competencies or []),
        "verification_breakdown": dict(source_counts),
        "domain_scores": latest_gap.domain_scores,
        "competency_distribution": competency_distribution,
        "critical_skill_gaps": (latest_gap.critical_skill_gaps or [])[:6],
        "recommended_courses": [r.model_dump() for r in recs[:6]],
        "learning_path": learning_path,
        "recent_assessments": [
            {
                "id": a.id,
                "assessment_type": a.assessment_type,
                "overall_score": a.overall_score,
                "skills_evaluated_count": a.skills_evaluated_count,
                "summary": a.summary,
                "created_at": a.created_at.isoformat(),
            }
            for a in recent_assessments
        ],
    }


@router.get("/api/dashboard/admin")
def get_admin_dashboard(
    department: Optional[str] = None,
    job_role: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Administrator", "Trainer")),
):
    profiles_query = db.query(EmployeeProfile)
    if department:
        profiles_query = profiles_query.filter(EmployeeProfile.department_name == department)
    if job_role:
        profiles_query = profiles_query.filter(EmployeeProfile.job_role_title == job_role)

    profiles = profiles_query.all()
    user_ids = [p.user_id for p in profiles]

    # Latest gap report per user
    latest_reports = {}
    for uid in user_ids:
        rep = (
            db.query(SkillGapReport)
            .filter(SkillGapReport.user_id == uid)
            .order_by(SkillGapReport.created_at.desc())
            .first()
        )
        if rep:
            latest_reports[uid] = rep

    dept_scores = defaultdict(list)
    role_gaps = defaultdict(lambda: {"employees": 0, "avg_score_sum": 0.0, "critical_gaps": 0})
    missing_counter = Counter()
    emerging_gap_counter = Counter()

    for prof in profiles:
        rep = latest_reports.get(prof.user_id)
        if not rep:
            continue
        dept_scores[prof.department_name].append(rep.overall_competency_score)
        rk = role_gaps[prof.job_role_title]
        rk["employees"] += 1
        rk["avg_score_sum"] += rep.overall_competency_score
        rk["critical_gaps"] += len(rep.critical_skill_gaps or [])

        for item in rep.detailed_items or []:
            if item["gap"] > 0:
                missing_counter[item["competency_name"]] += 1
                if item.get("is_emerging"):
                    emerging_gap_counter[item["competency_name"]] += 1

    department_competency_distribution = [
        {
            "department": d,
            "employee_count": len(scores),
            "avg_competency_score": round(sum(scores) / max(1, len(scores)), 1),
        }
        for d, scores in sorted(dept_scores.items())
    ]

    job_role_skill_gaps = [
        {
            "job_role": jr,
            "employees": vals["employees"],
            "avg_score": round(vals["avg_score_sum"] / max(1, vals["employees"]), 1),
            "total_critical_gaps": vals["critical_gaps"],
        }
        for jr, vals in sorted(role_gaps.items())
    ]

    most_common_missing_skills = [
        {"skill": name, "officers_with_gap": count}
        for name, count in missing_counter.most_common(10)
    ]

    emerging_skill_requirements = [
        {"skill": name, "officers_needing_upskilling": count}
        for name, count in emerging_gap_counter.most_common(8)
    ]

    # Training recommendations & effectiveness
    recs_rows = (
        db.query(CourseRecommendation, LearningResource)
        .join(LearningResource, CourseRecommendation.resource_id == LearningResource.id)
        .filter(CourseRecommendation.user_id.in_(user_ids) if user_ids else True)
        .all()
    )
    provider_counts = Counter(res.provider for _, res in recs_rows)
    course_demand = Counter(res.title for _, res in recs_rows)

    progress_rows = (
        db.query(LearningProgress)
        .filter(LearningProgress.user_id.in_(user_ids) if user_ids else True)
        .all()
    )
    completed_modules = sum(1 for lp in progress_rows if lp.status == "completed")
    in_progress_modules = sum(1 for lp in progress_rows if lp.status == "in_progress")

    avg_workforce_score = round(
        sum(r.overall_competency_score for r in latest_reports.values()) / max(1, len(latest_reports)),
        1,
    )

    employee_directory = []
    for p in profiles:
        rep = latest_reports.get(p.user_id)
        employee_directory.append(
            {
                "user_id": p.user_id,
                "employee_id": p.employee_id,
                "name": p.name,
                "department_name": p.department_name,
                "designation": p.designation,
                "job_role_title": p.job_role_title,
                "overall_score": rep.overall_competency_score if rep else 0.0,
                "critical_gaps_count": len(rep.critical_skill_gaps or []) if rep else 0,
            }
        )

    return {
        "total_registered_employees": len(profiles),
        "avg_workforce_competency_score": avg_workforce_score,
        "total_active_recommendations": len(recs_rows),
        "training_effectiveness": {
            "completed_modules": completed_modules,
            "in_progress_modules": in_progress_modules,
            "completion_rate_percent": round(
                (completed_modules / max(1, len(progress_rows))) * 100.0, 1
            ) if progress_rows else 0.0,
            "recommendations_by_provider": [
                {"provider": p, "count": c} for p, c in provider_counts.items()
            ],
            "top_demanded_courses": [
                {"title": t, "recommended_count": c} for t, c in course_demand.most_common(6)
            ],
        },
        "department_competency_distribution": department_competency_distribution,
        "job_role_skill_gaps": job_role_skill_gaps,
        "most_common_missing_skills": most_common_missing_skills,
        "emerging_skill_requirements": emerging_skill_requirements,
        "employee_directory": employee_directory,
    }


@router.post("/api/assistant/ask")
def ask_ai_assistant(
    payload: AssistantQuestionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_id = payload.user_id or current_user.id
    target_user = resolve_target_user(db, current_user, target_id)
    return answer_assistant_question(db, target_user, payload.question)

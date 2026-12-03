from collections import defaultdict
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.entities import (
    Competency,
    EmployeeProfile,
    JobRole,
    RoleCompetency,
    SkillGapReport,
    User,
    UserCompetency,
)
from app.services.ai_assessment import LEVEL_LABELS, run_ai_profile_assessment


def compute_skill_gap_report(db: Session, user: User) -> SkillGapReport:
    profile: Optional[EmployeeProfile] = (
        db.query(EmployeeProfile).filter(EmployeeProfile.user_id == user.id).first()
    )
    if not profile:
        raise ValueError("Employee profile is required before running skill gap analysis.")

    # Resolve JobRole
    job_role: Optional[JobRole] = None
    if profile.job_role_id:
        job_role = db.query(JobRole).filter(JobRole.id == profile.job_role_id).first()
    if not job_role:
        job_role = db.query(JobRole).filter(JobRole.title == profile.job_role_title).first()
    if not job_role:
        job_role = db.query(JobRole).first()
    if not job_role:
        raise ValueError("No Job Role requirements configured in the database.")

    # Ensure user has competency records; if none exist yet, run AI profile assessment first
    user_comps = db.query(UserCompetency).filter(UserCompetency.user_id == user.id).all()
    if not user_comps:
        run_ai_profile_assessment(db, user)
        user_comps = db.query(UserCompetency).filter(UserCompetency.user_id == user.id).all()

    user_comp_map: Dict[int, UserCompetency] = {uc.competency_id: uc for uc in user_comps}
    role_reqs: List[RoleCompetency] = (
        db.query(RoleCompetency).filter(RoleCompetency.job_role_id == job_role.id).all()
    )
    comp_map: Dict[int, Competency] = {c.id: c for c in db.query(Competency).all()}

    weighted_attained = 0.0
    weighted_required = 0.0

    domain_accum = defaultdict(lambda: {"current_sum": 0, "required_sum": 0, "count": 0, "gap_count": 0})
    missing_skills = []
    weak_competencies = []
    critical_skill_gaps = []
    achieved_competencies = []
    priority_counts = {"Critical": 0, "High": 0, "Medium": 0, "Achieved": 0}
    detailed_items = []

    for req in role_reqs:
        comp = comp_map.get(req.competency_id)
        if not comp:
            continue
        uc = user_comp_map.get(comp.id)
        current_level = uc.current_level if uc else 0
        source_type = uc.source_type if uc else "not_assessed"
        required_level = req.required_level
        gap = max(0, required_level - current_level)

        weighted_attained += min(current_level, required_level) * req.priority_weight
        weighted_required += max(1, required_level) * req.priority_weight

        d = domain_accum[comp.category]
        d["current_sum"] += current_level
        d["required_sum"] += required_level
        d["count"] += 1
        if gap > 0:
            d["gap_count"] += 1

        if gap == 0:
            priority = "Achieved"
        elif gap >= 2 or (gap >= 1 and req.priority_weight >= 1.5) or (current_level == 0 and required_level >= 2):
            priority = "Critical"
        elif gap == 1 and required_level >= 3:
            priority = "High"
        else:
            priority = "Medium"

        priority_counts[priority] += 1

        item = {
            "competency_id": comp.id,
            "competency_name": comp.name,
            "category": comp.category,
            "required_level": required_level,
            "required_label": LEVEL_LABELS.get(required_level, str(required_level)),
            "current_level": current_level,
            "current_label": LEVEL_LABELS.get(current_level, str(current_level)),
            "gap": gap,
            "priority": priority,
            "priority_weight": req.priority_weight,
            "source_type": source_type,
            "is_emerging": comp.is_emerging,
        }
        detailed_items.append(item)

        if required_level > 0 and current_level == 0:
            missing_skills.append(item)
        if gap >= 1 and current_level > 0:
            weak_competencies.append(item)
        if priority == "Critical":
            critical_skill_gaps.append(item)
        if gap == 0:
            achieved_competencies.append(item)

    overall_score = round((weighted_attained / max(1.0, weighted_required)) * 100.0, 1)

    domain_scores = {}
    for category, vals in domain_accum.items():
        cnt = max(1, vals["count"])
        attainment = round((vals["current_sum"] / max(1, vals["required_sum"])) * 100.0, 1)
        domain_scores[category] = {
            "current_avg": round(vals["current_sum"] / cnt, 2),
            "required_avg": round(vals["required_sum"] / cnt, 2),
            "attainment_percent": min(100.0, attainment),
            "gap_count": vals["gap_count"],
            "total_competencies": vals["count"],
        }

    # Sort detailed items by gap descending then priority weight
    detailed_items.sort(key=lambda x: (-x["gap"], -x["priority_weight"], x["competency_name"]))
    critical_skill_gaps.sort(key=lambda x: (-x["gap"], -x["priority_weight"]))

    top_crit_names = [x["competency_name"] for x in critical_skill_gaps[:4]]
    best_domain = max(domain_scores.items(), key=lambda kv: kv[1]["attainment_percent"])[0] if domain_scores else "N/A"
    weakest_domain = min(domain_scores.items(), key=lambda kv: kv[1]["attainment_percent"])[0] if domain_scores else "N/A"

    narrative = (
        f"For the target role '{job_role.title}', your weighted competency attainment is {overall_score}%. "
        f"Out of {len(detailed_items)} role competencies, {len(achieved_competencies)} meet or exceed requirements, "
        f"{len(missing_skills)} are missing (Level 0), and {len(critical_skill_gaps)} are Critical gaps. "
        f"Your strongest domain is {best_domain}, while {weakest_domain} requires immediate upskilling. "
        + (
            f"Priority focus areas: {', '.join(top_crit_names)}."
            if top_crit_names
            else "All critical competency thresholds are currently satisfied."
        )
    )

    report = SkillGapReport(
        user_id=user.id,
        job_role_title=job_role.title,
        overall_competency_score=overall_score,
        domain_scores=domain_scores,
        missing_skills=missing_skills,
        weak_competencies=weak_competencies,
        critical_skill_gaps=critical_skill_gaps,
        achieved_competencies=achieved_competencies,
        priority_breakdown=priority_counts,
        detailed_items=detailed_items,
        narrative_summary=narrative,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report

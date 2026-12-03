from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import resolve_target_user
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    CourseRecommendation,
    LearningPathway,
    LearningProgress,
    LearningResource,
    User,
)
from app.schemas.schemas import (
    CourseRecommendationOut,
    LearningProgressUpdate,
    RecommendationGenerateRequest,
)
from app.services.integrations.igot_adapter import IGOTKarmayogiAdapter
from app.services.integrations.nssta_adapter import NSSTATPACAdapter
from app.services.recommender import generate_recommendations_and_pathways

router = APIRouter(tags=["Recommendations & Learning Pathways"])


def _serialize_recommendations(db: Session, user_id: int) -> List[CourseRecommendationOut]:
    rows = (
        db.query(CourseRecommendation, LearningResource)
        .join(LearningResource, CourseRecommendation.resource_id == LearningResource.id)
        .filter(CourseRecommendation.user_id == user_id)
        .order_by(CourseRecommendation.gap_addressed.desc(), CourseRecommendation.relevance_score.desc())
        .all()
    )
    prog_map = {
        lp.resource_id: lp
        for lp in db.query(LearningProgress).filter(LearningProgress.user_id == user_id).all()
    }
    output = []
    for rec, res in rows:
        prog = prog_map.get(res.id)
        output.append(
            CourseRecommendationOut(
                id=rec.id,
                resource_id=res.id,
                code=res.code,
                title=res.title,
                provider=res.provider,
                is_sample_catalogue=res.is_sample_catalogue,
                related_skill=res.related_skill,
                difficulty_level=res.difficulty_level,
                duration_hours=res.duration_hours,
                priority=rec.priority,
                relevance_score=rec.relevance_score,
                semantic_similarity=rec.semantic_similarity,
                gap_addressed=rec.gap_addressed,
                reason=rec.reason,
                expected_outcome=res.expected_outcome,
                course_url=res.course_url,
                score_breakdown=rec.score_breakdown,
                progress_status=prog.status if prog else "pending",
                progress_percent=prog.progress_percent if prog else 0,
            )
        )
    return output


@router.post("/api/recommendations/generate", response_model=List[CourseRecommendationOut])
def generate_recommendations(
    payload: RecommendationGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_id = payload.user_id or current_user.id
    target_user = resolve_target_user(db, current_user, target_id)
    try:
        generate_recommendations_and_pathways(db, target_user)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _serialize_recommendations(db, target_user.id)


@router.get("/api/recommendations/{user_id}", response_model=List[CourseRecommendationOut])
def get_recommendations(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    recs = _serialize_recommendations(db, target_user.id)
    if not recs:
        try:
            generate_recommendations_and_pathways(db, target_user)
            recs = _serialize_recommendations(db, target_user.id)
        except ValueError:
            return []
    return recs


@router.get("/api/learning-path/{user_id}")
def get_learning_pathways(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    pathways = (
        db.query(LearningPathway)
        .filter(LearningPathway.user_id == target_user.id)
        .order_by(LearningPathway.expected_improvement.desc())
        .all()
    )
    if not pathways:
        try:
            generate_recommendations_and_pathways(db, target_user)
            pathways = (
                db.query(LearningPathway)
                .filter(LearningPathway.user_id == target_user.id)
                .order_by(LearningPathway.expected_improvement.desc())
                .all()
            )
        except ValueError:
            return {"pathways": [], "summary": {"total_courses": 0, "completed": 0, "in_progress": 0, "pending": 0, "progress_percent": 0}}

    prog_map = {
        lp.resource_id: lp
        for lp in db.query(LearningProgress).filter(LearningProgress.user_id == target_user.id).all()
    }

    total_steps = 0
    completed_steps = 0
    in_progress_steps = 0
    serialized = []

    for pw in pathways:
        updated_steps = []
        for step in pw.steps or []:
            lp = prog_map.get(step["resource_id"])
            st = lp.status if lp else "pending"
            pct = lp.progress_percent if lp else 0
            total_steps += 1
            if st == "completed":
                completed_steps += 1
            elif st == "in_progress":
                in_progress_steps += 1
            updated_steps.append({**step, "status": st, "progress_percent": pct})

        pw_pct = round(
            (sum(s["progress_percent"] for s in updated_steps) / max(1, len(updated_steps))),
            1,
        )
        serialized.append(
            {
                "id": pw.id,
                "title": pw.title,
                "target_competency": pw.target_competency,
                "current_level": pw.current_level,
                "target_level": pw.target_level,
                "expected_improvement": pw.expected_improvement,
                "pathway_progress_percent": pw_pct,
                "steps": updated_steps,
            }
        )

    overall_pct = round((completed_steps / max(1, total_steps)) * 100.0, 1) if total_steps else 0.0
    return {
        "pathways": serialized,
        "summary": {
            "total_courses": total_steps,
            "completed": completed_steps,
            "in_progress": in_progress_steps,
            "pending": max(0, total_steps - completed_steps - in_progress_steps),
            "progress_percent": overall_pct,
        },
    }


@router.post("/api/learning-progress")
def update_learning_progress(
    payload: LearningProgressUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_id = payload.user_id or current_user.id
    target_user = resolve_target_user(db, current_user, target_id)

    res = db.query(LearningResource).filter(LearningResource.id == payload.resource_id).first()
    if not res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Learning resource not found.")

    pct = payload.progress_percent
    if payload.status == "completed":
        pct = 100
    elif payload.status == "pending":
        pct = 0
    elif payload.status == "in_progress" and pct == 0:
        pct = 50

    lp = (
        db.query(LearningProgress)
        .filter(LearningProgress.user_id == target_user.id, LearningProgress.resource_id == res.id)
        .first()
    )
    if lp:
        lp.status = payload.status
        lp.progress_percent = pct
        lp.notes = payload.notes
        lp.completed_at = datetime.now(timezone.utc) if payload.status == "completed" else None
    else:
        lp = LearningProgress(
            user_id=target_user.id,
            resource_id=res.id,
            status=payload.status,
            progress_percent=pct,
            notes=payload.notes,
            completed_at=datetime.now(timezone.utc) if payload.status == "completed" else None,
        )
        db.add(lp)

    db.commit()
    db.refresh(lp)
    return {
        "message": f"Updated progress for '{res.title}' to {lp.status} ({lp.progress_percent}%).",
        "resource_id": res.id,
        "status": lp.status,
        "progress_percent": lp.progress_percent,
    }


@router.get("/api/resources")
def list_learning_resources(
    provider: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(LearningResource)
    if provider:
        query = query.filter(LearningResource.provider == provider)
    rows = query.order_by(LearningResource.related_skill, LearningResource.sequence_order).all()
    return [
        {
            "id": r.id,
            "code": r.code,
            "title": r.title,
            "provider": r.provider,
            "is_sample_catalogue": r.is_sample_catalogue,
            "related_skill": r.related_skill,
            "difficulty_level": r.difficulty_level,
            "duration_hours": r.duration_hours,
            "description": r.description,
            "expected_outcome": r.expected_outcome,
            "course_url": r.course_url,
        }
        for r in rows
    ]


@router.get("/api/integrations/status")
def integration_status(current_user: User = Depends(get_current_user)):
    return {
        "integrations": [
            IGOTKarmayogiAdapter().status(),
            NSSTATPACAdapter().status(),
        ]
    }

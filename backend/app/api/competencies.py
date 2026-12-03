from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import resolve_target_user
from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.entities import Competency, JobRole, RoleCompetency, User, UserCompetency
from app.schemas.schemas import (
    CompetencyCreate,
    CompetencyOut,
    RoleCompetencyUpdate,
    UserCompetencyOut,
)

router = APIRouter(tags=["Competency Framework"])


@router.get("/api/competencies", response_model=List[CompetencyOut])
def list_competencies(
    category: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Competency)
    if category:
        query = query.filter(Competency.category == category)
    return [CompetencyOut.model_validate(c) for c in query.order_by(Competency.category, Competency.name).all()]


@router.post("/api/competencies", response_model=CompetencyOut, status_code=status.HTTP_201_CREATED)
def create_competency(
    payload: CompetencyCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Administrator", "Trainer")),
):
    existing = db.query(Competency).filter(
        (Competency.code == payload.code.upper()) | (Competency.name == payload.name)
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Competency with this code or name already exists.",
        )

    comp = Competency(
        code=payload.code.upper(),
        name=payload.name.strip(),
        category=payload.category,
        description=payload.description.strip(),
        keywords=payload.keywords,
        is_emerging=payload.is_emerging,
    )
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return CompetencyOut.model_validate(comp)


@router.get("/api/competencies/user/{user_id}", response_model=List[UserCompetencyOut])
def get_user_competencies(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    rows = (
        db.query(UserCompetency, Competency)
        .join(Competency, UserCompetency.competency_id == Competency.id)
        .filter(UserCompetency.user_id == target_user.id)
        .order_by(Competency.category, Competency.name)
        .all()
    )
    return [
        UserCompetencyOut(
            id=uc.id,
            user_id=uc.user_id,
            competency_id=uc.competency_id,
            competency_name=comp.name,
            category=comp.category,
            current_level=uc.current_level,
            self_declared_level=uc.self_declared_level,
            ai_inferred_level=uc.ai_inferred_level,
            verified_level=uc.verified_level,
            source_type=uc.source_type,
            confidence_score=uc.confidence_score,
            explanation=uc.explanation,
            updated_at=uc.updated_at,
        )
        for uc, comp in rows
    ]


@router.get("/api/roles/{role_id}/competencies")
def get_role_competencies(
    role_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    jr = db.query(JobRole).filter(JobRole.id == role_id).first()
    if not jr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job role not found.")
    reqs = (
        db.query(RoleCompetency, Competency)
        .join(Competency, RoleCompetency.competency_id == Competency.id)
        .filter(RoleCompetency.job_role_id == role_id)
        .order_by(Competency.category, Competency.name)
        .all()
    )
    return {
        "job_role": {"id": jr.id, "code": jr.code, "title": jr.title, "grade": jr.grade},
        "requirements": [
            {
                "id": rc.id,
                "competency_id": comp.id,
                "competency_name": comp.name,
                "category": comp.category,
                "required_level": rc.required_level,
                "priority_weight": rc.priority_weight,
            }
            for rc, comp in reqs
        ],
    }


@router.put("/api/roles/{role_id}/competencies")
def update_role_competencies(
    role_id: int,
    payload: RoleCompetencyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("Administrator", "Trainer")),
):
    jr = db.query(JobRole).filter(JobRole.id == role_id).first()
    if not jr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job role not found.")

    existing_map = {
        rc.competency_id: rc
        for rc in db.query(RoleCompetency).filter(RoleCompetency.job_role_id == role_id).all()
    }
    for item in payload.requirements:
        comp = db.query(Competency).filter(Competency.id == item.competency_id).first()
        if not comp:
            continue
        if item.required_level == 0:
            if item.competency_id in existing_map:
                db.delete(existing_map[item.competency_id])
            continue
        if item.competency_id in existing_map:
            rc = existing_map[item.competency_id]
            rc.required_level = item.required_level
            rc.priority_weight = item.priority_weight
        else:
            db.add(
                RoleCompetency(
                    job_role_id=role_id,
                    competency_id=item.competency_id,
                    required_level=item.required_level,
                    priority_weight=item.priority_weight,
                )
            )

    db.commit()
    return {"message": f"Updated competency requirements for {jr.title}."}

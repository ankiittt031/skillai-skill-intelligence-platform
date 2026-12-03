from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import resolve_target_user
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import SkillGapReport, User
from app.schemas.schemas import SkillGapAnalyzeRequest, SkillGapReportOut
from app.services.skill_gap import compute_skill_gap_report

router = APIRouter(tags=["Skill Gap Analysis"])


@router.post("/api/skill-gap/analyze", response_model=SkillGapReportOut)
def analyze_skill_gap(
    payload: SkillGapAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_id = payload.user_id or current_user.id
    target_user = resolve_target_user(db, current_user, target_id)
    try:
        report = compute_skill_gap_report(db, target_user)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return SkillGapReportOut.model_validate(report)


@router.get("/api/skill-gap/{user_id}", response_model=SkillGapReportOut)
def get_latest_skill_gap(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    report = (
        db.query(SkillGapReport)
        .filter(SkillGapReport.user_id == target_user.id)
        .order_by(SkillGapReport.created_at.desc())
        .first()
    )
    if not report:
        try:
            report = compute_skill_gap_report(db, target_user)
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    return SkillGapReportOut.model_validate(report)

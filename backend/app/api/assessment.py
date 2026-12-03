from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import resolve_target_user
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import AssessmentResult, User
from app.schemas.schemas import AssessmentRequest, AssessmentResultOut
from app.services.ai_assessment import (
    run_ai_profile_assessment,
    run_manual_assessment,
    run_questionnaire_assessment,
)
from app.services.questionnaire_bank import QUESTIONNAIRE_BANK

router = APIRouter(tags=["AI Competency Assessment"])


@router.get("/api/assessment/questions")
def get_assessment_questions(current_user: User = Depends(get_current_user)):
    # Strip answer key before sending to client
    return [
        {
            "id": q["id"],
            "competency_code": q["competency_code"],
            "competency_name": q["competency_name"],
            "category": q["category"],
            "question": q["question"],
            "options": q["options"],
        }
        for q in QUESTIONNAIRE_BANK
    ]


@router.post("/api/assessment", response_model=AssessmentResultOut)
def run_assessment(
    payload: AssessmentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_id = payload.user_id or current_user.id
    target_user = resolve_target_user(db, current_user, target_id)

    try:
        if payload.mode == "ai_profile_analysis":
            result = run_ai_profile_assessment(db, target_user)
        elif payload.mode == "manual_assessment":
            result = run_manual_assessment(db, target_user, current_user, payload.manual_skills)
        elif payload.mode == "questionnaire":
            result = run_questionnaire_assessment(db, target_user, payload.questionnaire_answers)
        else:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unsupported assessment mode.")
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return AssessmentResultOut.model_validate(result)


@router.get("/api/assessment/{user_id}", response_model=List[AssessmentResultOut])
def get_assessment_history(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    rows = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == target_user.id)
        .order_by(AssessmentResult.created_at.desc())
        .all()
    )
    return [AssessmentResultOut.model_validate(r) for r in rows]

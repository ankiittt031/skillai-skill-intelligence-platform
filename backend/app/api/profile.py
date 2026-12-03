from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import resolve_target_user
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import Department, EmployeeProfile, JobRole, User
from app.schemas.schemas import ProfileOut, ProfileUpsert

router = APIRouter(tags=["Employee Profile & Reference"])


def _upsert_profile(db: Session, target_user: User, payload: ProfileUpsert) -> EmployeeProfile:
    dept = db.query(Department).filter(Department.name == payload.department_name).first()
    jr = db.query(JobRole).filter(JobRole.title == payload.job_role_title).first()

    # Check employee_id collision with another user
    emp_conflict = (
        db.query(EmployeeProfile)
        .filter(EmployeeProfile.employee_id == payload.employee_id, EmployeeProfile.user_id != target_user.id)
        .first()
    )
    if emp_conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Employee ID '{payload.employee_id}' is already assigned to another profile.",
        )

    profile = db.query(EmployeeProfile).filter(EmployeeProfile.user_id == target_user.id).first()
    if profile:
        profile.employee_id = payload.employee_id
        profile.name = payload.name
        profile.email = payload.email.lower()
        profile.department_id = dept.id if dept else None
        profile.department_name = dept.name if dept else payload.department_name
        profile.designation = payload.designation
        profile.job_role_id = jr.id if jr else None
        profile.job_role_title = jr.title if jr else payload.job_role_title
        profile.current_assignment = payload.current_assignment
        profile.educational_qualification = payload.educational_qualification
        profile.work_experience_years = payload.work_experience_years
        profile.work_experience_summary = payload.work_experience_summary
        profile.previous_training = payload.previous_training
        profile.existing_technical_skills = payload.existing_technical_skills
        profile.statistical_skills = payload.statistical_skills
        profile.behavioural_skills = payload.behavioural_skills
        profile.career_goals = payload.career_goals
    else:
        profile = EmployeeProfile(
            user_id=target_user.id,
            employee_id=payload.employee_id,
            name=payload.name,
            email=payload.email.lower(),
            department_id=dept.id if dept else None,
            department_name=dept.name if dept else payload.department_name,
            designation=payload.designation,
            job_role_id=jr.id if jr else None,
            job_role_title=jr.title if jr else payload.job_role_title,
            current_assignment=payload.current_assignment,
            educational_qualification=payload.educational_qualification,
            work_experience_years=payload.work_experience_years,
            work_experience_summary=payload.work_experience_summary,
            previous_training=payload.previous_training,
            existing_technical_skills=payload.existing_technical_skills,
            statistical_skills=payload.statistical_skills,
            behavioural_skills=payload.behavioural_skills,
            career_goals=payload.career_goals,
        )
        db.add(profile)

    target_user.full_name = payload.name
    db.commit()
    db.refresh(profile)
    return profile


@router.post("/api/profile", response_model=ProfileOut)
def create_or_update_profile(
    payload: ProfileUpsert,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_id = payload.user_id or current_user.id
    target_user = resolve_target_user(db, current_user, target_id)
    profile = _upsert_profile(db, target_user, payload)
    return ProfileOut.model_validate(profile)


@router.get("/api/profile/{user_id}", response_model=ProfileOut)
def get_profile(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    profile = db.query(EmployeeProfile).filter(EmployeeProfile.user_id == target_user.id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee profile not found.")
    return ProfileOut.model_validate(profile)


@router.put("/api/profile/{user_id}", response_model=ProfileOut)
def update_profile(
    user_id: int,
    payload: ProfileUpsert,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    target_user = resolve_target_user(db, current_user, user_id)
    profile = _upsert_profile(db, target_user, payload)
    return ProfileOut.model_validate(profile)


@router.get("/api/departments")
def list_departments(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    depts = db.query(Department).order_by(Department.name).all()
    return [{"id": d.id, "code": d.code, "name": d.name, "description": d.description} for d in depts]


@router.get("/api/roles")
def list_job_roles(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    roles = db.query(JobRole).order_by(JobRole.title).all()
    return [{"id": r.id, "code": r.code, "title": r.title, "grade": r.grade, "description": r.description} for r in roles]

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.entities import User


def resolve_target_user(db: Session, current_user: User, target_user_id: int) -> User:
    if current_user.id != target_user_id and current_user.role not in ("Trainer", "Administrator"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are only permitted to access your own Skill Intelligence records.",
        )
    user = db.query(User).filter(User.id == target_user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return user

from fastapi import APIRouter
from sqlalchemy import select

from ..dependencies import DbSession
from ..models import User
from ..schemas import UserResponse


router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("", response_model=list[UserResponse])
def get_users(db: DbSession):
    """Mengambil daftar user yang dapat diberi tugas."""
    return db.scalars(select(User).order_by(User.name, User.id)).all()

from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from ..dependencies import DbSession
from ..models import User
from ..schemas import LoginRequest, Token, UserCreate, UserResponse
from ..security import create_access_token, get_password_hash, verify_password


router = APIRouter(prefix="/api/auth", tags=["Auth"])


@router.post("/register", response_model=UserResponse)
def register(user_data: UserCreate, db: DbSession):
    if db.scalar(select(User.id).where(User.email == user_data.email)) is not None:
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")

    new_user = User(
        name=user_data.name,
        email=user_data.email,
        password_hash=get_password_hash(user_data.password),
    )
    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Email sudah terdaftar") from None
    db.refresh(new_user)
    return new_user


@router.post("/login", response_model=Token)
def login(login_data: LoginRequest, db: DbSession):
    user = db.scalar(select(User).where(User.email == login_data.email))
    if user is None or not verify_password(login_data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email atau password salah")

    access_token = create_access_token({"sub": user.email, "id": user.id})
    return {"access_token": access_token, "token_type": "bearer", "user": user}

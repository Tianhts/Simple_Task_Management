import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

import auth
import chatbot
import models
import schemas
from database import engine, get_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    models.Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Moonlay Task Management API",
    description="API manajemen tugas, autentikasi, dan asisten tugas.",
    version="1.0.0",
    lifespan=lifespan,
)

origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins.split(",") if origin.strip()],
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/", tags=["Root"])
def root():
    return {"message": "Moonlay Task Management API is running perfectly!"}


@app.post("/api/auth/register", response_model=schemas.UserResponse, tags=["Auth"])
def register(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    if db.query(models.User).filter_by(email=user_data.email).first() is not None:
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")

    new_user = models.User(
        name=user_data.name,
        email=user_data.email,
        password_hash=auth.get_password_hash(user_data.password),
    )
    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="Email sudah terdaftar") from None
    db.refresh(new_user)
    return new_user


@app.post("/api/auth/login", response_model=schemas.Token, tags=["Auth"])
def login(login_data: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter_by(email=login_data.email).first()
    if user is None or not auth.verify_password(login_data.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Email atau password salah")

    access_token = auth.create_access_token({"sub": user.email, "id": user.id})
    return {"access_token": access_token, "token_type": "bearer", "user": user}


@app.get("/api/users", response_model=list[schemas.UserResponse], tags=["Users"])
def get_users(db: Session = Depends(get_db)):
    """Mengambil daftar user yang dapat diberi tugas."""
    return db.query(models.User).order_by(models.User.name, models.User.id).all()


def get_existing_task(db: Session, task_id: int) -> models.Task:
    task = db.get(models.Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task tidak ditemukan")
    return task


def validate_assignee(db: Session, assignee_id: int | None) -> None:
    if assignee_id is not None and db.get(models.User, assignee_id) is None:
        raise HTTPException(status_code=422, detail="Assignee tidak ditemukan")


@app.get("/api/tasks", response_model=list[schemas.TaskResponse], tags=["Tasks"])
def get_tasks(status: schemas.TaskStatus | None = None, db: Session = Depends(get_db)):
    query = db.query(models.Task).options(joinedload(models.Task.assignee))
    if status is not None:
        query = query.filter_by(status=status)
    return query.order_by(models.Task.created_at.desc(), models.Task.id.desc()).all()


@app.post(
    "/api/tasks",
    response_model=schemas.TaskResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(auth.get_current_user)],
    tags=["Tasks"],
)
def create_task(task_in: schemas.TaskCreate, db: Session = Depends(get_db)):
    validate_assignee(db, task_in.assignee_id)
    new_task = models.Task(**task_in.model_dump())
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return new_task


@app.get("/api/tasks/{task_id}", response_model=schemas.TaskResponse, tags=["Tasks"])
def get_task_by_id(task_id: int, db: Session = Depends(get_db)):
    return get_existing_task(db, task_id)


@app.put(
    "/api/tasks/{task_id}",
    response_model=schemas.TaskResponse,
    dependencies=[Depends(auth.get_current_user)],
    tags=["Tasks"],
)
def update_task(task_id: int, task_update: schemas.TaskUpdate, db: Session = Depends(get_db)):
    """Menerapkan field yang dikirim, termasuk perubahan status saja."""
    task = get_existing_task(db, task_id)
    validate_assignee(db, task_update.get("assignee_id"))
    for field, value in task_update.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)
    return task


@app.delete("/api/tasks/{task_id}", dependencies=[Depends(auth.get_current_user)], tags=["Tasks"])
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = get_existing_task(db, task_id)
    db.delete(task)
    db.commit()
    return {"message": f"Task ID {task_id} berhasil dihapus"}


@app.post("/api/chatbot", response_model=schemas.ChatResponse, tags=["AI Chatbot"])
def chat_with_tasks(req: schemas.ChatRequest, db: Session = Depends(get_db)):
    return {"reply": chatbot.answer_task_question(req.message, db)}

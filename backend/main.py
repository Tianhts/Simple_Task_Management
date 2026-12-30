from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional

import models, schemas, auth, chatbot
from database import engine, get_db

# Membuat semua tabel otomatis di PostgreSQL Neon
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Moonlay Task Management API",
    description="Backend API untuk Technical Test Fullstack Developer Intern di Moonlay Technologies",
    version="1.0.0"
)

# Konfigurasi CORS agar frontend Next.js (port 3000) bisa memanggil API dengan leluasa
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/", tags=["Root"])
def root():
    return {"message": "Moonlay Task Management API is running perfectly!"}

# ================= AUTH ENDPOINTS =================
@app.post("/api/auth/register", response_model=schemas.UserResponse, tags=["Auth"])
def register(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    existing = db.query(models.User).filter(models.User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email sudah terdaftar")
    
    hashed_pwd = auth.get_password_hash(user_data.password)
    new_user = models.User(
        name=user_data.name,
        email=user_data.email,
        password_hash=hashed_pwd
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/api/auth/login", response_model=schemas.Token, tags=["Auth"])
def login(login_data: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == login_data.email).first()
    if not user or not auth.verify_password(login_data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah"
        )
    
    access_token = auth.create_access_token(data={"sub": user.email, "id": user.id})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

# ================= USERS ENDPOINT =================
@app.get("/api/users", response_model=List[schemas.UserResponse], tags=["Users"])
def get_users(db: Session = Depends(get_db)):
    """Mengambil daftar seluruh user untuk dropdown assignee pada task"""
    return db.query(models.User).all()

# ================= TASKS CRUD ENDPOINTS =================
@app.get("/api/tasks", response_model=List[schemas.TaskResponse], tags=["Tasks"])
def get_tasks(
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Melihat daftar seluruh task"""
    query = db.query(models.Task)
    if status:
        query = query.filter(models.Task.status == status)
    return query.order_by(models.Task.created_at.desc()).all()

@app.post("/api/tasks", response_model=schemas.TaskResponse, status_code=status.HTTP_201_CREATED, tags=["Tasks"])
def create_task(
    task_in: schemas.TaskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Menambah task baru (Dilindungi JWT)"""
    new_task = models.Task(**task_in.model_dump())
    db.add(new_task)
    db.commit()
    db.refresh(new_task)
    return new_task

@app.get("/api/tasks/{task_id}", response_model=schemas.TaskResponse, tags=["Tasks"])
def get_task_by_id(task_id: int, db: Session = Depends(get_db)):
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task tidak ditemukan")
    return task

@app.put("/api/tasks/{task_id}", response_model=schemas.TaskResponse, tags=["Tasks"])
def update_task(
    task_id: int,
    task_update: schemas.TaskUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Mengedit task dan mengubah status (Dilindungi JWT)"""
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task tidak ditemukan")

    update_data = task_update.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        setattr(task, field, val)

    db.commit()
    db.refresh(task)
    return task

@app.delete("/api/tasks/{task_id}", status_code=status.HTTP_200_OK, tags=["Tasks"])
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Menghapus task (Dilindungi JWT)"""
    task = db.query(models.Task).filter(models.Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task tidak ditemukan")

    db.delete(task)
    db.commit()
    return {"message": f"Task ID {task_id} berhasil dihapus"}

# ================= BONUS: AI CHATBOT =================
@app.post("/api/chatbot", response_model=schemas.ChatResponse, tags=["AI Chatbot"])
def chat_with_tasks(req: schemas.ChatRequest, db: Session = Depends(get_db)):
    """Menjawab pertanyaan seputar task menggunakan AI/LLM"""
    reply = chatbot.answer_task_question(req.message, db)
    return {"reply": reply}
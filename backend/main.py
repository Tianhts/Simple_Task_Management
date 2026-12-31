from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine
from app.models import Base
from app.routers import auth, chatbot, tasks, users


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Moonlay Task Management API",
    description="API manajemen tugas, autentikasi, dan asisten tugas.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/", tags=["Root"])
def root():
    return {"message": "Moonlay Task Management API is running perfectly!"}


app.include_router(auth.router)
app.include_router(users.router)
app.include_router(tasks.router)
app.include_router(chatbot.router)

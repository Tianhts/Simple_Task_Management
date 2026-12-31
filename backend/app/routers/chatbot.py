import json

from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from starlette.background import BackgroundTask

from ..dependencies import DbSession
from ..schemas import ChatRequest, ChatResponse
from ..services.chatbot import answer_task_question, stream_task_question


router = APIRouter(prefix="/api/chatbot", tags=["AI Chatbot"])


@router.post("", response_model=ChatResponse)
def chat_with_tasks(req: ChatRequest, db: DbSession):
    return {"reply": answer_task_question(req.message, db)}


@router.post(
    "/stream",
    response_class=StreamingResponse,
    responses={200: {"description": "Stream NDJSON", "content": {"application/x-ndjson": {}}}},
)
def stream_chat_with_tasks(req: ChatRequest, db: DbSession):
    events = stream_task_question(req.message, db)
    return StreamingResponse(
        (json.dumps(event, ensure_ascii=False) + "\n" for event in events),
        media_type="application/x-ndjson",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        background=BackgroundTask(events.close),
    )

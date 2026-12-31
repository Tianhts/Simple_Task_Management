from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from ..dependencies import DbSession, get_current_user
from ..models import Task, User
from ..schemas import TaskCreate, TaskResponse, TaskStatus, TaskUpdate


router = APIRouter(prefix="/api/tasks", tags=["Tasks"])


def _get_existing_task(db: Session, task_id: int) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=404, detail="Task tidak ditemukan")
    return task


def _validate_assignee(db: Session, assignee_id: int | None) -> None:
    if assignee_id is not None and db.get(User, assignee_id) is None:
        raise HTTPException(status_code=422, detail="Assignee tidak ditemukan")


def _save_task(db: Session, task: Task) -> Task:
    assignee_id = task.assignee_id
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        # The user may have been removed between validation and commit.
        _validate_assignee(db, assignee_id)
        raise
    db.refresh(task)
    return task


@router.get("", response_model=list[TaskResponse])
def get_tasks(db: DbSession, status: TaskStatus | None = None):
    query = select(Task).options(joinedload(Task.assignee))
    if status is not None:
        query = query.where(Task.status == status)
    return db.scalars(query.order_by(Task.created_at.desc(), Task.id.desc())).all()


@router.post(
    "",
    response_model=TaskResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(get_current_user)],
)
def create_task(task_in: TaskCreate, db: DbSession):
    _validate_assignee(db, task_in.assignee_id)
    new_task = Task(**task_in.model_dump())
    db.add(new_task)
    return _save_task(db, new_task)


@router.get("/{task_id}", response_model=TaskResponse)
def get_task_by_id(task_id: int, db: DbSession):
    return _get_existing_task(db, task_id)


@router.put("/{task_id}", response_model=TaskResponse, dependencies=[Depends(get_current_user)])
def update_task(task_id: int, task_update: TaskUpdate, db: DbSession):
    """Menerapkan field yang dikirim, termasuk perubahan status saja."""
    task = _get_existing_task(db, task_id)
    _validate_assignee(db, task_update.get("assignee_id"))
    for field, value in task_update.items():
        setattr(task, field, value)
    return _save_task(db, task)


@router.delete("/{task_id}", dependencies=[Depends(get_current_user)])
def delete_task(task_id: int, db: DbSession):
    task = _get_existing_task(db, task_id)
    db.delete(task)
    db.commit()
    return {"message": f"Task ID {task_id} berhasil dihapus"}

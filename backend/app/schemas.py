from datetime import date, datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints, field_validator
from typing_extensions import TypedDict


TaskStatus = Literal["Todo", "In Progress", "Done"]
TaskTitle = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
AssigneeId = Annotated[int, Field(gt=0, le=2_147_483_647)]


class UserBase(BaseModel):
    name: str
    email: Annotated[EmailStr, Field(max_length=100)]


class UserCreate(UserBase):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    password: Annotated[str, Field(min_length=8)]

    @field_validator("password")
    @classmethod
    def check_password_length(cls, password: str) -> str:
        if len(password.encode()) > 72:
            raise ValueError("Password maksimal 72 byte")
        return password


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime


class TaskCreate(BaseModel):
    title: TaskTitle
    description: str | None = None
    status: TaskStatus = "Todo"
    deadline: date | None = None
    assignee_id: AssigneeId | None = None


class TaskUpdate(TypedDict, total=False):
    title: TaskTitle
    description: str | None
    status: TaskStatus
    deadline: date | None
    assignee_id: AssigneeId | None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    status: str
    deadline: date | None
    assignee_id: int | None
    created_at: datetime
    updated_at: datetime | None
    assignee: UserResponse | None


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class ChatRequest(BaseModel):
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class ChatResponse(BaseModel):
    reply: str

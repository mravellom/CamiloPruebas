from enum import Enum
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ErrorType(str, Enum):
    CONCEPTUAL = "conceptual"
    FACTUAL = "factual"
    INCOMPLETE = "incompleto"
    NONE = "none"


class UserAnswer(BaseModel):
    question_id: int
    answer: str = Field(min_length=1)


class SubmitAnswersRequest(BaseModel):
    test_id: UUID
    answers: List[UserAnswer] = Field(min_length=1)


class QuestionResult(BaseModel):
    question_id: int
    is_correct: bool
    error_type: ErrorType
    feedback: str
    improvement: str


class SubmitAnswersResponse(BaseModel):
    score: int = Field(ge=0, le=100)
    results: List[QuestionResult]
    weak_topics: List[str]


class ErrorResponse(BaseModel):
    detail: str
    error_code: Optional[str] = None

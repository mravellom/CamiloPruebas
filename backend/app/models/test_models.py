from enum import Enum
from typing import List, Literal, Optional, Union
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class Difficulty(str, Enum):
    EASY = "easy"
    MEDIUM = "medium"
    HARD = "hard"


class QuestionType(str, Enum):
    MULTIPLE_CHOICE = "multiple_choice"
    OPEN = "open"


class MultipleChoiceQuestion(BaseModel):
    id: int
    type: Literal[QuestionType.MULTIPLE_CHOICE] = QuestionType.MULTIPLE_CHOICE
    difficulty: Difficulty
    topic: str
    question: str
    options: List[str] = Field(min_length=2, max_length=6)
    correct_answer: str
    explanation: str

    @field_validator("correct_answer")
    @classmethod
    def correct_answer_in_options(cls, v: str, info) -> str:
        options = info.data.get("options", [])
        if options and v not in options:
            raise ValueError(
                f"correct_answer '{v}' must be one of the provided options"
            )
        return v


class OpenQuestion(BaseModel):
    id: int
    type: Literal[QuestionType.OPEN] = QuestionType.OPEN
    difficulty: Difficulty
    topic: str
    question: str
    expected_points: List[str] = Field(min_length=1)


Question = Union[MultipleChoiceQuestion, OpenQuestion]


class GenerateTestRequest(BaseModel):
    content: str = Field(min_length=30, description="Resumen de la materia")
    num_questions: Optional[int] = Field(default=5, ge=5, le=15)


class GenerateTestResponse(BaseModel):
    test_id: UUID
    questions: List[Question]

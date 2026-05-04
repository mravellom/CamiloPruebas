import json
import logging
from uuid import UUID, uuid4

from pydantic import TypeAdapter, ValidationError

from app.models.answer_models import (
    SubmitAnswersRequest,
    SubmitAnswersResponse,
)
from app.models.test_models import (
    GenerateTestRequest,
    GenerateTestResponse,
    Question,
)
from app.services.ai_service import AIServiceError, ai_service
from app.services.storage import TestRecord, storage

logger = logging.getLogger(__name__)


class TestServiceError(Exception):
    def __init__(self, message: str, code: str = "TEST_ERROR"):
        super().__init__(message)
        self.code = code


_questions_adapter = TypeAdapter(list[Question])


class TestService:
    def generate(self, payload: GenerateTestRequest) -> GenerateTestResponse:
        try:
            raw = ai_service.generate_test(payload.content, payload.num_questions or 5)
        except AIServiceError as exc:
            raise TestServiceError(str(exc), code="AI_GENERATION_FAILED") from exc

        questions_raw = raw.get("questions")
        if not questions_raw or not isinstance(questions_raw, list):
            raise TestServiceError(
                "AI response missing 'questions' list",
                code="AI_BAD_SHAPE",
            )

        try:
            questions: list[Question] = _questions_adapter.validate_python(questions_raw)
        except ValidationError as exc:
            logger.error("Question validation failed: %s", exc)
            raise TestServiceError(
                f"AI returned invalid questions: {exc.errors()[:3]}",
                code="AI_VALIDATION_FAILED",
            ) from exc

        if len(questions) < 5:
            raise TestServiceError(
                "AI must produce at least 5 questions",
                code="AI_TOO_FEW_QUESTIONS",
            )

        test_id = uuid4()
        storage.save(TestRecord(test_id=test_id, content=payload.content, questions=questions))
        return GenerateTestResponse(test_id=test_id, questions=questions)

    def submit(self, payload: SubmitAnswersRequest) -> SubmitAnswersResponse:
        record = storage.get(payload.test_id)
        if record is None:
            raise TestServiceError(
                f"Test {payload.test_id} not found",
                code="TEST_NOT_FOUND",
            )

        valid_ids = {q.id for q in record.questions}
        unknown = [a.question_id for a in payload.answers if a.question_id not in valid_ids]
        if unknown:
            raise TestServiceError(
                f"Unknown question_id(s): {unknown}",
                code="UNKNOWN_QUESTION_IDS",
            )

        test_payload = json.dumps(
            {"questions": [q.model_dump(mode="json") for q in record.questions]},
            ensure_ascii=False,
        )
        answers_payload = json.dumps(
            {"answers": [a.model_dump() for a in payload.answers]},
            ensure_ascii=False,
        )

        try:
            raw = ai_service.grade(test_payload, answers_payload)
        except AIServiceError as exc:
            raise TestServiceError(str(exc), code="AI_GRADING_FAILED") from exc

        try:
            return SubmitAnswersResponse.model_validate(raw)
        except ValidationError as exc:
            logger.error("Grading validation failed: %s", exc)
            raise TestServiceError(
                f"AI returned invalid grading payload: {exc.errors()[:3]}",
                code="AI_GRADING_VALIDATION_FAILED",
            ) from exc


test_service = TestService()

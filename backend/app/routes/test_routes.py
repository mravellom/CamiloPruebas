import logging

from fastapi import APIRouter, HTTPException, status

from app.models.answer_models import (
    ErrorResponse,
    SubmitAnswersRequest,
    SubmitAnswersResponse,
)
from app.models.test_models import GenerateTestRequest, GenerateTestResponse
from app.services.test_service import TestServiceError, test_service

logger = logging.getLogger(__name__)
router = APIRouter(tags=["tests"])


_ERROR_STATUS = {
    "TEST_NOT_FOUND": status.HTTP_404_NOT_FOUND,
    "UNKNOWN_QUESTION_IDS": status.HTTP_400_BAD_REQUEST,
    "AI_TOO_FEW_QUESTIONS": status.HTTP_502_BAD_GATEWAY,
    "AI_BAD_SHAPE": status.HTTP_502_BAD_GATEWAY,
    "AI_VALIDATION_FAILED": status.HTTP_502_BAD_GATEWAY,
    "AI_GRADING_VALIDATION_FAILED": status.HTTP_502_BAD_GATEWAY,
    "AI_GENERATION_FAILED": status.HTTP_502_BAD_GATEWAY,
    "AI_GRADING_FAILED": status.HTTP_502_BAD_GATEWAY,
}


def _raise(exc: TestServiceError) -> None:
    code = exc.code or "TEST_ERROR"
    http_status = _ERROR_STATUS.get(code, status.HTTP_500_INTERNAL_SERVER_ERROR)
    raise HTTPException(
        status_code=http_status,
        detail={"detail": str(exc), "error_code": code},
    )


@router.post(
    "/generate-test",
    response_model=GenerateTestResponse,
    responses={
        400: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
        500: {"model": ErrorResponse},
    },
)
def generate_test(payload: GenerateTestRequest) -> GenerateTestResponse:
    try:
        return test_service.generate(payload)
    except TestServiceError as exc:
        _raise(exc)
    except Exception as exc:
        logger.exception("Unexpected error generating test")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"detail": f"Unexpected error: {exc}", "error_code": "INTERNAL"},
        )


@router.post(
    "/submit-answers",
    response_model=SubmitAnswersResponse,
    responses={
        400: {"model": ErrorResponse},
        404: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
        500: {"model": ErrorResponse},
    },
)
def submit_answers(payload: SubmitAnswersRequest) -> SubmitAnswersResponse:
    try:
        return test_service.submit(payload)
    except TestServiceError as exc:
        _raise(exc)
    except Exception as exc:
        logger.exception("Unexpected error grading answers")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"detail": f"Unexpected error: {exc}", "error_code": "INTERNAL"},
        )

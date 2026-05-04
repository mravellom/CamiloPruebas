from threading import RLock
from typing import Dict, Optional
from uuid import UUID

from app.models.test_models import Question


class TestRecord:
    def __init__(self, test_id: UUID, content: str, questions: list[Question]):
        self.test_id = test_id
        self.content = content
        self.questions = questions


class InMemoryTestStorage:
    """Simple thread-safe in-memory store. Replace with a DB for persistence."""

    def __init__(self) -> None:
        self._lock = RLock()
        self._tests: Dict[UUID, TestRecord] = {}

    def save(self, record: TestRecord) -> None:
        with self._lock:
            self._tests[record.test_id] = record

    def get(self, test_id: UUID) -> Optional[TestRecord]:
        with self._lock:
            return self._tests.get(test_id)

    def delete(self, test_id: UUID) -> None:
        with self._lock:
            self._tests.pop(test_id, None)


storage = InMemoryTestStorage()

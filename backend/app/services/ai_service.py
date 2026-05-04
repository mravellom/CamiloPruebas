import json
import logging
import re
from typing import Any, Dict

from app.core.config import settings
from app.services.prompts import (
    GENERATE_TEST_SYSTEM_PROMPT,
    GRADE_SYSTEM_PROMPT,
    build_generate_user_prompt,
    build_grade_user_prompt,
)

logger = logging.getLogger(__name__)


class AIServiceError(Exception):
    pass


class AIService:
    """Wrapper around the Anthropic API. Falls back to a deterministic mock
    when no API key is configured or USE_MOCK_AI=true.
    """

    def __init__(self) -> None:
        self._mock = settings.use_mock_ai or not settings.anthropic_api_key
        self._client = None
        if not self._mock:
            try:
                from anthropic import Anthropic

                self._client = Anthropic(api_key=settings.anthropic_api_key)
            except Exception as exc:
                logger.warning("Anthropic client init failed (%s). Using mock.", exc)
                self._mock = True

    @property
    def is_mock(self) -> bool:
        return self._mock

    def generate_test(self, content: str, num_questions: int) -> Dict[str, Any]:
        if self._mock:
            return self._mock_generate(content, num_questions)
        raw = self._call(
            system=GENERATE_TEST_SYSTEM_PROMPT,
            user=build_generate_user_prompt(content, num_questions),
            max_tokens=4000,
        )
        return self._parse_json(raw)

    def grade(self, test_payload: str, answers_payload: str) -> Dict[str, Any]:
        if self._mock:
            return self._mock_grade(test_payload, answers_payload)
        raw = self._call(
            system=GRADE_SYSTEM_PROMPT,
            user=build_grade_user_prompt(test_payload, answers_payload),
            max_tokens=3000,
        )
        return self._parse_json(raw)

    def _call(self, system: str, user: str, max_tokens: int) -> str:
        try:
            message = self._client.messages.create(
                model=settings.ai_model,
                max_tokens=max_tokens,
                system=system,
                messages=[{"role": "user", "content": user}],
            )
            parts = [b.text for b in message.content if getattr(b, "type", "") == "text"]
            return "".join(parts).strip()
        except Exception as exc:
            logger.exception("Anthropic call failed")
            raise AIServiceError(f"AI provider error: {exc}") from exc

    @staticmethod
    def _parse_json(raw: str) -> Dict[str, Any]:
        text = raw.strip()
        if text.startswith("```"):
            text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.MULTILINE)
        match = re.search(r"\{.*\}", text, flags=re.DOTALL)
        if not match:
            raise AIServiceError("AI response did not contain JSON")
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError as exc:
            raise AIServiceError(f"Invalid JSON from AI: {exc}") from exc

    # ---------- MOCK FALLBACK ----------
    @staticmethod
    def _mock_generate(content: str, num_questions: int) -> Dict[str, Any]:
        snippet = (content[:80] + "...") if len(content) > 80 else content
        topic = "Concepto principal del resumen"
        questions: list[Dict[str, Any]] = []
        for i in range(1, num_questions + 1):
            if i % 2 == 1:
                questions.append(
                    {
                        "id": i,
                        "type": "multiple_choice",
                        "difficulty": ["easy", "medium", "hard"][i % 3],
                        "topic": topic,
                        "question": f"(Mock {i}) Según el resumen, ¿qué afirmación es correcta sobre: {snippet}?",
                        "options": [
                            "Una interpretación coherente con el texto",
                            "Una afirmación que contradice el texto",
                            "Una afirmación irrelevante",
                            "Una sobre-generalización",
                        ],
                        "correct_answer": "Una interpretación coherente con el texto",
                        "explanation": "Es la única opción consistente con lo expuesto en el resumen.",
                    }
                )
            else:
                questions.append(
                    {
                        "id": i,
                        "type": "open",
                        "difficulty": "medium",
                        "topic": topic,
                        "question": f"(Mock {i}) Explica con tus palabras la idea central del resumen y su implicación.",
                        "expected_points": [
                            "Identificar la idea central",
                            "Mencionar al menos una implicación",
                        ],
                    }
                )
        return {"questions": questions}

    @staticmethod
    def _mock_grade(test_payload: str, answers_payload: str) -> Dict[str, Any]:
        try:
            test = json.loads(test_payload)
            answers = json.loads(answers_payload)
        except json.JSONDecodeError:
            test, answers = {"questions": []}, {"answers": []}

        answer_map = {a["question_id"]: a["answer"].strip() for a in answers.get("answers", [])}
        results = []
        weak: list[str] = []
        weighted_total = 0
        weighted_score = 0
        weights = {"easy": 1, "medium": 2, "hard": 3}

        for q in test.get("questions", []):
            qid = q["id"]
            w = weights.get(q.get("difficulty", "medium"), 2)
            weighted_total += w
            ans = answer_map.get(qid, "")
            if q["type"] == "multiple_choice":
                correct = ans.lower() == q["correct_answer"].strip().lower()
                if correct:
                    weighted_score += w
                    results.append(
                        {
                            "question_id": qid,
                            "is_correct": True,
                            "error_type": "none",
                            "feedback": "Respuesta correcta. Buen trabajo.",
                            "improvement": "Mantén la práctica activa.",
                        }
                    )
                else:
                    weak.append(q.get("topic", "general"))
                    results.append(
                        {
                            "question_id": qid,
                            "is_correct": False,
                            "error_type": "conceptual",
                            "feedback": f"La opción correcta era: {q['correct_answer']}.",
                            "improvement": "Repasa la sección del resumen sobre este tema.",
                        }
                    )
            else:
                expected = q.get("expected_points", [])
                hits = sum(1 for p in expected if p.lower().split()[0] in ans.lower())
                if hits == len(expected) and ans:
                    weighted_score += w
                    results.append(
                        {
                            "question_id": qid,
                            "is_correct": True,
                            "error_type": "none",
                            "feedback": "Cubres todos los puntos esperados.",
                            "improvement": "Profundiza con ejemplos propios para consolidar.",
                        }
                    )
                else:
                    weak.append(q.get("topic", "general"))
                    results.append(
                        {
                            "question_id": qid,
                            "is_correct": False,
                            "error_type": "incompleto",
                            "feedback": "Tu respuesta omite algunos puntos clave.",
                            "improvement": f"Asegúrate de mencionar: {', '.join(expected)}.",
                        }
                    )

        score = int(round((weighted_score / weighted_total) * 100)) if weighted_total else 0
        return {"score": score, "results": results, "weak_topics": list(dict.fromkeys(weak))}


ai_service = AIService()

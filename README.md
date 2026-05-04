# Smart Study — MVP

App que recibe un resumen, genera una prueba universitaria con IA, permite responderla y la corrige con feedback pedagógico.

## Estructura

```
CamiloPrueba/
├── backend/              # FastAPI + Pydantic + Anthropic
│   ├── app/
│   │   ├── main.py
│   │   ├── core/         # config / settings
│   │   ├── models/       # Pydantic schemas
│   │   ├── routes/       # endpoints
│   │   └── services/     # IA, storage, lógica
│   ├── requirements.txt
│   └── .env.example
└── frontend/             # Angular 17 standalone components
    ├── package.json
    ├── angular.json
    └── src/app/
        ├── app.component.ts
        ├── components/{content-input,test-view,results-view}/
        ├── services/test.service.ts
        └── models/test.models.ts
```

## Backend — setup

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# edita .env y pon tu ANTHROPIC_API_KEY (o deja USE_MOCK_AI=true)
uvicorn app.main:app --reload
```

API en http://localhost:8000 — docs en http://localhost:8000/docs

### Variables de entorno

| Variable | Default | Descripción |
|---|---|---|
| `ANTHROPIC_API_KEY` | `""` | Clave Anthropic. Si está vacía, usa mock. |
| `AI_MODEL` | `claude-sonnet-4-6` | Modelo a usar. |
| `USE_MOCK_AI` | `false` | Forzar modo mock sin llamadas externas. |
| `CORS_ORIGINS` | `http://localhost:4200` | Orígenes permitidos (separados por coma). |

## Frontend — setup

```bash
cd frontend
npm install
npm start   # http://localhost:4200
```

## Endpoints

### POST `/generate-test`

**Request**
```json
{
  "content": "La Revolución Industrial fue un proceso de transformación económica, social y tecnológica iniciado en Inglaterra a mediados del siglo XVIII. La introducción de la máquina de vapor permitió mecanizar procesos productivos antes manuales..."
}
```

**Response 200**
```json
{
  "test_id": "5b2b4c9e-2e2a-4f0a-8a2c-90c1f0a4a111",
  "questions": [
    {
      "id": 1,
      "type": "multiple_choice",
      "difficulty": "medium",
      "topic": "Causas tecnológicas",
      "question": "¿Qué innovación tecnológica fue central para la Revolución Industrial?",
      "options": [
        "La máquina de vapor",
        "El motor de combustión interna",
        "La electricidad doméstica",
        "El telégrafo"
      ],
      "correct_answer": "La máquina de vapor",
      "explanation": "El resumen identifica la máquina de vapor como el motor del cambio."
    },
    {
      "id": 2,
      "type": "open",
      "difficulty": "hard",
      "topic": "Impacto social",
      "question": "Explica cómo la mecanización afectó a los trabajadores artesanales.",
      "expected_points": [
        "Pérdida de empleos artesanales",
        "Migración a ciudades industriales",
        "Cambios en condiciones laborales"
      ]
    }
  ]
}
```

### POST `/submit-answers`

**Request**
```json
{
  "test_id": "5b2b4c9e-2e2a-4f0a-8a2c-90c1f0a4a111",
  "answers": [
    { "question_id": 1, "answer": "La máquina de vapor" },
    { "question_id": 2, "answer": "Muchos artesanos perdieron su empleo y se mudaron a las ciudades." }
  ]
}
```

**Response 200**
```json
{
  "score": 75,
  "results": [
    {
      "question_id": 1,
      "is_correct": true,
      "error_type": "none",
      "feedback": "Respuesta correcta. La máquina de vapor es la innovación clave del periodo.",
      "improvement": "Profundiza leyendo sobre James Watt y sus mejoras al diseño."
    },
    {
      "question_id": 2,
      "is_correct": false,
      "error_type": "incompleto",
      "feedback": "Cubres dos puntos pero falta abordar el cambio en condiciones laborales.",
      "improvement": "Releé la sección del resumen sobre jornadas laborales y disciplina fabril."
    }
  ],
  "weak_topics": ["Impacto social"]
}
```

### GET `/health`

```json
{ "status": "ok", "ai_mode": "anthropic", "model": "claude-sonnet-4-6" }
```

## Prueba rápida con curl

```bash
# 1. Genera prueba
curl -s -X POST http://localhost:8000/generate-test \
  -H "Content-Type: application/json" \
  -d '{"content":"La fotosíntesis es el proceso por el cual las plantas convierten luz solar, agua y CO2 en glucosa y oxígeno usando la clorofila en los cloroplastos..."}' | jq

# 2. Envía respuestas (reemplaza test_id)
curl -s -X POST http://localhost:8000/submit-answers \
  -H "Content-Type: application/json" \
  -d '{"test_id":"<UUID>","answers":[{"question_id":1,"answer":"clorofila"}]}' | jq
```

## Diseño

- **Capas separadas**: `routes` → `services` → `models`. Las rutas son delgadas y solo traducen errores; la lógica está en servicios.
- **`AIService`** abstrae el proveedor; encapsula el cliente Anthropic y un fallback mock determinista para desarrollo sin API key.
- **`InMemoryTestStorage`** mantiene la prueba entre `/generate-test` y `/submit-answers` (suficiente para MVP; reemplazable por Redis/DB).
- **Validación estricta**: cada respuesta de la IA pasa por Pydantic antes de llegar al cliente; si no es JSON válido o no cumple el esquema, se responde `502` con `error_code` específico.
- **Errores tipados** con `error_code` (`TEST_NOT_FOUND`, `AI_VALIDATION_FAILED`, etc.) para que el frontend pueda actuar.

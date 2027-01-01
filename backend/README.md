# PhantomGrid Backend

AI-powered cybersecurity threat analysis and reporting backend.

## Technology Stack

- Python 3.13
- FastAPI
- SQLAlchemy 2.0
- SQLite
- Ollama
- Qwen 3.5 4B
- Pydantic
- HTTPX
- Pytest

## Installation

Install dependencies:

    python -m pip install -r requirements.txt

Install the Ollama model:

    ollama pull qwen3.5:4b

Start the backend:

    python -m uvicorn main:app --reload

API URL: http://127.0.0.1:8000

Swagger documentation: http://127.0.0.1:8000/docs

## Environment Configuration

Configuration is managed through environment variables.

| Variable | Default |
|---|---|
| DATABASE_URL | Local SQLite database |
| OLLAMA_BASE_URL | http://localhost:11434 |
| OLLAMA_MODEL | qwen3.5:4b |
| OLLAMA_TIMEOUT | 90 |

The `.env.example` file documents these settings. The application does not automatically load `.env` files.

## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /auth/register | Create a pending-access account |
| POST | /auth/login | Authenticate and issue a JWT |
| GET | /auth/me | Return the authenticated account |

Registration requires a name, valid email, and a password of at least 12 characters containing uppercase, lowercase, numeric, and special characters. New accounts are assigned the restricted `none` role; access is granted separately by an administrator.

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Application information |
| GET | /health | Health status |
| GET | /health/ready | Database readiness |

### Reports

| Method | Endpoint | Description |
|---|---|---|
| POST | /reports/generate | Generate and save AI report |
| GET | /reports | List reports |
| GET | /reports/{report_id} | Retrieve report |
| GET | /reports/statistics | Dashboard statistics |

## Generate Report

POST `/reports/generate`

Example request:

    {
      "events": [
        {
          "event_type": "failed_login",
          "description": "Repeated failed login attempts."
        },
        {
          "event_type": "decoy_access",
          "description": "Suspicious interaction with a decoy resource."
        }
      ]
    }

The response contains:

- Threat level
- Attack type
- Observed behaviour
- Potential attacker objective
- Recommended defensive actions
- Confidence
- Evidence summary
- Generation source
- Creation timestamp

## AI Reporting Architecture

1. Security events are received through the API.
2. Pydantic validates the incoming request.
3. Events are converted into a structured prompt.
4. Ollama generates a report using the configured model.
5. The generated report undergoes schema and evidence validation.
6. If AI generation or validation fails, deterministic fallback analysis is used.
7. SQLAlchemy persists the report.
8. The API returns the saved report.

## Fallback Mechanism

The fallback generator analyses:

- Failed login attempts
- Decoy interactions
- Destructive activity indicators
- Threat severity
- Confidence
- Defensive recommendations

It allows reporting to continue when Ollama is unavailable.

Fallback analysis is rule-based and is not a replacement for a complete security detection engine.

## Database

The `SecurityReport` SQLAlchemy model stores:

- Report ID
- Threat level
- Attack type
- Observed behaviour
- Potential attacker objective
- Defensive recommendations
- Confidence
- Evidence summary
- Generation source
- Creation timestamp

SQLite is currently used for local development.

## Testing

Run the pytest suite:

    python -m pytest -q

Run the AI regression scripts:

    python -m app.ai.test_scenarios
    python -m app.ai.test_evidence_validation
    python -m app.ai.test_input_validation
    python -m app.ai.test_size_limits
    python -m app.ai.test_prompt_injection
    python -m app.ai.test_ai_consistency
    python -m app.ai.test_fallback_integration
    python -m app.ai.test_timeout

Previously verified results:

- Pytest: 10/10 passed.
- AI regression scripts: 36/36 checks passed.
- Total: 46 successful checks.

These AI scripts are separate from pytest discovery.

## Implemented Features

- Ollama integration
- AI-powered security report generation
- Structured prompt engineering
- Evidence validation
- Input validation and size restrictions
- Deterministic fallback reporting
- Database persistence
- Report retrieval and filtering
- Pagination
- Dashboard statistics
- Environment-based configuration
- Automated reporting tests

## Pending Integration

- Full security detection engine
- Deception and fake-admin implementation
- Session diversion
- Blocking and alert services
- Frontend integration
- Production database deployment
- Authentication and authorization
- Production deployment and monitoring

## Production Considerations

Before production deployment:

1. Configure a persistent database.
2. Install the appropriate database driver.
3. Secure environment variables.
4. Implement authentication and authorization.
5. Protect administrative endpoints.
6. Configure application monitoring and logging.
7. Test the complete detection-to-report workflow.

The current implementation is a functional AI reporting subsystem, not yet a fully integrated cybersecurity deception platform.

---

PhantomGrid Backend

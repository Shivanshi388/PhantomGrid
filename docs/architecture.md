# PhantomGrid – System Architecture

## 1. Overview

PhantomGrid is a FastAPI-based cybersecurity monitoring and deception platform. It records suspicious security events, identifies known threat categories, monitors decoy activity, generates security reports, and supports defensive IP blocking.

The current implementation primarily consists of a Python backend. The frontend directory contains a planned React/Vite structure, but its source files are currently empty.

## 2. Technology Stack

| Component | Technology |
|---|---|
| Backend framework | FastAPI |
| Programming language | Python |
| Database ORM | SQLAlchemy |
| Database | SQLite (default configuration) |
| Data validation | Pydantic |
| API documentation | Swagger UI / OpenAPI |
| Testing | Pytest |
| HTTP testing | HTTPX |
| AI report integration | Ollama (optional) |
| Frontend structure | Planned React/Vite |

## 3. Project Structure

```text
PhantomGrid/
├── backend/
│   ├── app/
│   │   ├── ai/
│   │   ├── core/
│   │   ├── deception/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── utils/
│   ├── database/
│   ├── fake_site/
│   ├── tests/
│   ├── main.py
│   └── requirements.txt
├── demo/
│   ├── demo_scenarios.md
│   ├── judge_panel.md
│   └── sample_attack_events.json
├── docs/
├── frontend/
├── .env.example
├── docker-compose.yml
└── README.md
```

## 4. Backend Architecture

### Core Layer

The `core` directory contains application configuration, database connection management, and WebSocket management.

- `config.py`: Application settings and environment configuration.
- `database.py`: SQLAlchemy engine, database sessions, and declarative base.
- `websocket_manager.py`: WebSocket connection and alert management.

### Models Layer

The models represent database entities.

- `security_event.py`: Recorded security events.
- `threat.py`: Detected threats and their severity.
- `ip_block.py`: IP blocking records.
- `decoy_key.py`: Decoy key records.
- `session.py`: Attacker session records.
- `report.py`: Generated security reports.

### Services Layer

The services contain application and business logic.

- `detection_service.py`: Security event recording and threat classification.
- `request_detection_service.py`: Inspection of incoming requests.
- `blocking_service.py`: IP blocking and unblocking operations.
- `decoy_service.py`: Decoy access and key management.
- `diversion_service.py`: Decoy session diversion.
- `dashboard_service.py`: Dashboard statistics and session information.
- `report_service.py`: Security report generation.
- `alert_service.py`: Alert-related functionality.

### Routers Layer

The routers expose backend functionality through HTTP and WebSocket endpoints.

- `detection.py`: Security events and threat information.
- `decoy.py`: Decoy access, keys, and activity.
- `dashboard.py`: Dashboard statistics and sessions.
- `blocking.py`: IP blocking operations.
- `reports.py`: Security report operations.
- `websocket.py`: Live alert communication.

### Schemas Layer

Pydantic schemas validate API input and structure API responses.

Current implemented schemas include threat, report, and statistics schemas.

## 5. Request Processing Flow

1. A request reaches the FastAPI application.
2. Middleware checks whether IP-block enforcement is enabled.
3. If enabled, active IP blocks are checked for applicable requests.
4. Suspicious request inspection runs for applicable non-API paths.
5. Matching suspicious activity is recorded through the detection service.
6. Recognized events can generate threat records.
7. Critical decoy-key events trigger automatic IP blocking.
8. Threat alerts are broadcast through the WebSocket manager.
9. API responses are returned to the client.

## 6. Detection and Response

PhantomGrid uses event-based detection rules.

| Event Type | Severity | Automatic Blocking |
|---|---|---|
| HONEYPOT_ACCESS | HIGH | No |
| DECOY_KEY_ACCESS | CRITICAL | Yes |
| SQL_INJECTION_ATTEMPT | HIGH | No |
| BRUTE_FORCE | HIGH | No |
| SUSPICIOUS_LOGIN | MEDIUM | No |
| UNAUTHORIZED_ACCESS | HIGH | No |

The system also identifies repeated suspicious activity when at least five qualifying events originate from the same IP address within 60 seconds. This generates a HIGH severity threat but does not automatically block the IP.

## 7. Database Architecture

SQLAlchemy manages database interactions.

The default database configuration is:

`sqlite:///./database/phantomgrid.db`

Database tables are initialized during application startup through SQLAlchemy metadata creation.

The current database entities include security events, threats, IP blocks, decoy keys, attacker sessions, and security reports.

## 8. API and Monitoring

The backend exposes:

- `/health` – Application health.
- `/health/ready` – Database readiness.
- `/docs` – Interactive API documentation.
- `/api/detection/` – Detection operations.
- `/api/decoy/` – Decoy operations.
- `/api/dashboard/` – Dashboard information.
- `/api/blocking/` – IP blocking operations.
- `/reports` – Security report operations.
- `/ws/alerts` – WebSocket alert channel.

Administrative endpoints use API-key authentication where configured.

## 9. Frontend Status

The frontend directory contains planned React/Vite files and component structures. However, these files are currently empty.

Therefore, the frontend is not considered an operational part of the current implementation.

## 10. Testing

Backend tests are maintained in `backend/tests/`.

The verified test command is:

```powershell
python -m pytest backend/tests -q
```

Latest verified result: 67 passed, 1 warning.

## 11. Security and Demo Considerations

- Demonstrations use synthetic security events.
- Reserved documentation IP addresses are used in sample datasets.
- Administrative API keys should be kept outside source control.
- IP-block enforcement is disabled by default and must be explicitly configured.
- Demo testing should use an isolated local environment.

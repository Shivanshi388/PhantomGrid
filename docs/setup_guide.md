# PhantomGrid – Setup Guide

## 1. Introduction

This guide explains how to set up and run the PhantomGrid backend locally on Windows.

The current frontend directory is an incomplete scaffold. The instructions below cover the implemented backend only.

## 2. Prerequisites

Install the following:

- Python 3.11 or a compatible Python version supported by the project dependencies.
- Git.
- Visual Studio Code (recommended).
- PowerShell.

## 3. Clone the Repository

```powershell
git clone https://github.com/Shivanshi388/PhantomGrid.git
cd PhantomGrid
```

If you are already working with a local repository, skip this step.

## 4. Create a Virtual Environment

From the project root:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

## 5. Install Backend Dependencies

```powershell
python -m pip install -r backend/requirements.txt
```

## 6. Configure Environment Variables

The application reads configuration through environment variables and an optional `.env` file.

Important settings:

| Variable | Purpose |
|---|---|
| APP_NAME | Application name |
| APP_VERSION | Application version |
| DEBUG | Debug configuration |
| DATABASE_URL | Database connection URL |
| ADMIN_API_KEY | Administrative API authentication |
| IP_BLOCK_ENFORCEMENT_ENABLED | Enables IP-block enforcement |
| OLLAMA_BASE_URL | Ollama service URL |
| OLLAMA_MODEL | Configured AI model |
| OLLAMA_TIMEOUT | AI request timeout |

For local PowerShell testing, an administrative key can be set temporarily:

```powershell
$env:ADMIN_API_KEY = "replace-with-a-local-demo-key"
```

Do not commit real secrets or API keys.

## 7. Start the Backend

Navigate into the backend directory:

```powershell
cd backend
```

Start the application:

```powershell
python -m uvicorn main:app --reload
```

The default local server address is:

`http://127.0.0.1:8000`

## 8. Verify the Application

Open these addresses in a browser:

- `http://127.0.0.1:8000/`
- `http://127.0.0.1:8000/health`
- `http://127.0.0.1:8000/health/ready`
- `http://127.0.0.1:8000/docs`

The health endpoint checks application status. The readiness endpoint checks database connectivity.

## 9. Run Backend Tests

Open another PowerShell terminal at the project root and activate the virtual environment.

Run:

```powershell
python -m pytest backend/tests -q
```

The previously verified test result was 67 passed and 1 warning.

## 10. Database

The default SQLite database URL is:

`sqlite:///./database/phantomgrid.db`

The database tables are initialized when the application starts.

Keep generated database files out of Git unless the project explicitly requires a database fixture.

## 11. Troubleshooting

### ModuleNotFoundError

Make sure the virtual environment is activated and dependencies are installed.

### Database connection or missing table errors

Start the application through its FastAPI lifespan so database initialization runs.

### Missing ADMIN_API_KEY

Set the environment variable in the current PowerShell session before running protected API tests.

### Port already in use

Stop the existing server process or configure a different available port.

## 12. Frontend Status

The frontend directory currently contains empty React/Vite scaffold files. It is not ready to run and requires implementation before frontend startup instructions can be provided.

## 13. Demo Safety

Use synthetic events and reserved documentation IP addresses for demonstrations. Do not test against external systems or use real credentials.


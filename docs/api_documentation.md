# PhantomGrid – API Documentation

## 1. Overview

PhantomGrid provides REST APIs and WebSocket communication through its FastAPI backend.

**Base URL:** `http://127.0.0.1:8000`

**Interactive API documentation:** `/docs`

## 2. Authentication

### POST `/auth/register`

Creates an account using `name`, `email`, and `password`. Email addresses are normalized to lowercase and must be unique. Passwords must be at least 12 characters and include an uppercase letter, lowercase letter, number, and special character. Registration does not accept a role; new accounts receive the restricted `none` role and remain pending access assignment.

Successful registration returns the account's `id`, `name`, `email`, and `role` without password data. Duplicate email addresses return `409 Conflict`; invalid input returns `422 Unprocessable Entity`.

### POST `/auth/login`

Accepts `email` and `password`. A successful response contains a bearer JWT and account information including the backend-assigned role. Invalid credentials return `401 Unauthorized`.

### GET `/auth/me`

Returns the current authenticated account. Send the JWT as `Authorization: Bearer <token>`.

The backend enforces role permissions for protected API operations. Registration and login do not grant administrative access. The following endpoint groups contain role-restricted operations:

- Detection
- Blocking
- Dashboard
- Decoy key management
- Fake admin dashboard
- Manual session diversion
- WebSocket token generation

Decoy access and fake-site activity use their own token/session validation.

The report endpoints currently do not declare an administrative dependency.

## 3. Health Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Application welcome and status |
| GET | `/health` | Application health check |
| GET | `/health/ready` | Database readiness check |

## 4. Threat Detection APIs

Base path: `/api/detection`

### POST /api/detection/events

Records a security event and evaluates detection rules.

Authentication: Admin required.

Example request:

```json
{
  "source_ip": "192.0.2.10",
  "event_type": "HONEYPOT_ACCESS",
  "path": "/admin",
  "method": "GET",
  "description": "Synthetic honeypot access event",
  "event_data": {
    "scenario": "honeypot_demo",
    "source": "simulated"
  }
}
```

### GET /api/detection/events

Retrieves recorded security events.

Authentication: Admin required.

Query parameter:

- `limit`: Number of records, default 50, maximum 200.

### GET /api/detection/threats

Retrieves detected threats.

Authentication: Admin required.

Query parameter:

- `limit`: Number of records, default 50, maximum 200.

## 5. IP Blocking APIs

Base path: `/api/blocking`

All endpoints require administrative authentication.

### POST /api/blocking/block

Creates an IP block.

Example request:

```json
{
  "ip_address": "192.0.2.10",
  "reason": "Synthetic demonstration block"
}
```

### GET /api/blocking/blocked

Retrieves IP block records.

Query parameters:

- `active_only`: Boolean, default true.
- `limit`: Default 100, maximum 200.

### POST /api/blocking/unblock/{block_id}

Deactivates an existing active IP block.

Path parameter:

- `block_id`: ID of the IP block.

Returns HTTP 404 if no active block is found.

## 6. Dashboard APIs

Base path: `/api/dashboard`

All endpoints require administrative authentication.

### GET /api/dashboard/stats

Retrieves dashboard statistics.

### GET /api/dashboard/sessions

Retrieves monitored sessions.

Query parameters:

- `status`: Optional ACTIVE or DIVERTED.
- `limit`: Default 100, maximum 200.

### POST /api/dashboard/sessions/{session_id}/activity

Updates the activity information for a session.

Returns HTTP 404 if the session does not exist.

## 7. Decoy System APIs

Base path: `/api/decoy`

### POST /api/decoy/keys

Creates a decoy key.

Authentication: Admin required.

Example request:

```json
{
  "label": "Synthetic demo key"
}
```

### GET /api/decoy/keys

Lists decoy key metadata.

Authentication: Admin required.

### POST /api/decoy/keys/{key_id}/deactivate

Deactivates a decoy key.

Authentication: Admin required.

### POST /api/decoy/access

Records access to a recognized decoy token.

Authentication: No admin API key required.

Example request:

```json
{
  "token": "replace-with-a-valid-demo-decoy-token"
}
```

The endpoint:

1. Records decoy access.
2. Creates or updates a session.
3. Diverts the session.
4. Sets an HTTP-only session cookie.
5. Broadcasts a decoy access alert.

An unrecognized token returns HTTP 404.

### POST /api/decoy/activity

Records simulated activity in the fake site.

Requires a valid `phantomgrid_session` cookie.

Allowed event types:

- HOMEPAGE_VIEW
- LOGIN_PAGE_VIEW
- ADMIN_PAGE_VIEW

### GET /api/decoy/admin

Retrieves the simulated decoy administration dashboard.

Authentication: Admin required.

### GET /api/decoy/divert/{session_id}

Manually diverts a session into the simulated decoy environment.

Authentication: Admin required.

Returns HTTP 404 if the session does not exist.

## 8. Security Report APIs

Base path: `/reports`

These endpoints currently have no administrative dependency declared in their router.

### POST /reports/generate

Generates and saves a security report.

Example request:

```json
{
  "events": [
    {
      "event_type": "HONEYPOT_ACCESS",
      "description": "Synthetic honeypot access event"
    },
    {
      "event_type": "SUSPICIOUS_LOGIN",
      "description": "Synthetic suspicious login event"
    }
  ]
}
```

The request accepts between 1 and 100 events.

The report contains:

- Threat level
- Attack type
- Observed behaviour
- Potential attacker objectives
- Recommended defensive actions
- Confidence
- Evidence summary
- Report generation source

The source field identifies whether the report used Ollama or fallback generation.

### GET /reports

Retrieves security reports.

Query parameters:

- `threat_level`: Optional LOW, MEDIUM, HIGH or CRITICAL.
- `skip`: Default 0.
- `limit`: Default 50, maximum 100.

### GET /reports/statistics

Retrieves report statistics, including threat distribution and generation source counts.

### GET /reports/{report_id}

Retrieves a report by its ID.

Returns HTTP 404 if the report does not exist.

## 9. WebSocket Live Alerts

### POST /ws/token

Generates a short-lived WebSocket authentication token.

Authentication: Admin required.

The response includes:

- Token
- Expiration duration

### WebSocket /ws/alerts

Establishes an authenticated WebSocket connection.

The authentication token is supplied using a WebSocket subprotocol beginning with:

`pg-auth.`

After successful authentication, the server uses the `phantomgrid` subprotocol.

The connection receives live alerts generated by the backend.

Example alert categories include:

- THREAT_DETECTED
- DECOY_ACCESS_DETECTED
- SESSION_DIVERTED

Invalid authentication results in connection closure.

## 10. Static Decoy Site

The backend mounts the fake site at:

`/decoy-site`

It serves static files from the backend fake-site directory.

## 11. Common HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Successful request |
| 401 | Authentication or session validation failed |
| 403 | Access denied, including blocked IP access |
| 404 | Resource or decoy token not found |
| 422 | Request validation failed |
| 500 | Internal server error |
| 503 | Service temporarily unavailable |

## 12. Demo and Testing

Use synthetic events and reserved documentation IP addresses when testing.

The API can be explored through FastAPI Swagger UI:

`http://127.0.0.1:8000/docs`

Do not expose administrative keys, session tokens, or real credentials in demonstrations.


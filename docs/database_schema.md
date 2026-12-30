# PhantomGrid – Database Schema

## 1. Overview

PhantomGrid uses SQLAlchemy ORM to manage its database entities.

The default database is SQLite:

`sqlite:///./database/phantomgrid.db`

The application initializes database tables during FastAPI startup using SQLAlchemy metadata.

## 2. Database Tables

The current database contains six tables:

1. `security_events`
2. `threats`
3. `ip_blocks`
4. `decoy_keys`
5. `attacker_sessions`
6. `security_reports`

## 3. Table Definitions

### 3.1 security_events

Stores recorded security events.

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary Key |
| threat_id | Integer | Nullable, Foreign Key |
| source_ip | String(45) | Not Null |
| event_type | String(100) | Not Null |
| path | String(500) | Nullable |
| method | String(10) | Nullable |
| description | Text | Nullable |
| event_data | JSON | Nullable |
| created_at | DateTime | Timestamp |

Foreign key:

`threat_id → threats.id`

### 3.2 threats

Stores detected security threats and their classifications.

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary Key |
| source_ip | String(45) | Not Null |
| threat_type | String(100) | Not Null |
| severity | String(20) | Not Null, Default MEDIUM |
| description | Text | Nullable |
| status | String(30) | Not Null, Default DETECTED |
| details | JSON | Nullable |
| detected_at | DateTime | Timestamp |

Additional index:

`ix_threats_status_severity`

### 3.3 ip_blocks

Stores IP blocking records.

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary Key |
| ip_address | String(45) | Not Null |
| reason | String(500) | Nullable |
| threat_id | Integer | Nullable, Foreign Key |
| is_active | Boolean | Not Null, Default True |
| created_at | DateTime | Timestamp |
| unblocked_at | DateTime | Nullable |

Foreign key:

`threat_id → threats.id`

### 3.4 decoy_keys

Stores decoy key metadata.

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary Key |
| token_hash | String(128) | Unique, Not Null |
| decoy_type | String(50) | Not Null |
| label | String(100) | Nullable |
| is_active | Boolean | Not Null, Default True |
| created_at | DateTime | Timestamp |

The database stores the token hash rather than the original token.

### 3.5 attacker_sessions

Stores simulated decoy activity sessions.

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary Key |
| session_token | String(128) | Unique, Not Null |
| source_ip | String(45) | Not Null |
| user_agent | String(500) | Nullable |
| status | String(30) | Not Null, Default ACTIVE |
| activity_count | Integer | Not Null, Default 0 |
| session_data | JSON | Nullable |
| started_at | DateTime | Timestamp |
| last_activity | DateTime | Timestamp |

### 3.6 security_reports

Stores generated security analysis reports.

| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary Key |
| threat_level | String(20) | Not Null |
| attack_type | String(255) | Not Null |
| observed_behaviour | JSON | Not Null |
| potential_attacker_objective | JSON | Not Null |
| recommended_defensive_actions | JSON | Not Null |
| confidence | String(20) | Not Null |
| evidence_summary | Text | Not Null |
| source | String(20) | Not Null |
| created_at | DateTime | Not Null |

## 4. Entity Relationships

The current explicit foreign-key relationships are:

- `security_events.threat_id` references `threats.id`.
- `ip_blocks.threat_id` references `threats.id`.

Other tables do not declare foreign-key relationships in their current model definitions.

## 5. Database Initialization

The application creates tables during startup through:

```python
Base.metadata.create_all(bind=engine)
```

This initializes missing tables based on the registered SQLAlchemy models.

## 6. Indexing and Uniqueness

Important indexed and unique fields include:

- Threat ID and source IP fields.
- Decoy token hash (unique).
- Session token (unique).
- Threat status and severity composite index.
- Report threat level and creation timestamp.

## 7. Data Management Notes

- Security event and threat records support detection and investigation.
- IP block records support blocking and unblocking operations.
- Decoy key records store token hashes.
- Session records support decoy activity monitoring.
- Security reports store structured analysis results.
- Generated SQLite database files should not be committed as application source files.

## 8. Database Verification

To inspect database tables after application startup:

```python
from sqlalchemy import inspect
from app.core.database import engine

inspector = inspect(engine)
print(inspector.get_table_names())
```

Expected tables:

```text
attacker_sessions
decoy_keys
ip_blocks
security_events
security_reports
threats
```

# PhantomGrid - Demo Scenarios

## Purpose
Demonstrate PhantomGrid's defensive threat detection, alerting, session monitoring, and IP blocking workflow using synthetic security events.

All IP addresses and event descriptions in this demo are fictional.

## Scenario 1: Honeypot Access Detection

**Source IP:** 192.0.2.10

**Event:** HONEYPOT_ACCESS

**Expected result:**
- Security event is recorded.
- A HIGH severity threat is generated.
- Dashboard threat data can be inspected.
- A live alert is broadcast when a threat is detected.

## Scenario 2: Repeated Suspicious Activity

**Source IP:** 192.0.2.10

**Events:** The first five events in sample_attack_events.json.

**Detection rule:**
- At least 5 suspicious events.
- Within a 60-second window.
- Events must originate from the same IP.

**Expected result:**
- A REPEATED_SUSPICIOUS_ACTIVITY threat is generated.
- Severity is HIGH.
- The system records the event count and time window.
- This rule does not automatically block the IP.

## Scenario 3: Critical Decoy Key Event

**Source IP:** 192.0.2.20

**Event:** DECOY_KEY_ACCESS

**Expected result:**
- A CRITICAL threat is generated.
- The IP is automatically added to active IP blocks.
- A threat alert is broadcast.
- The block can be inspected through the blocking API.

## Scenario 4: Dashboard Verification

Inspect the following endpoints:

- GET /api/dashboard/stats
- GET /api/dashboard/sessions
- GET /api/detection/events
- GET /api/detection/threats
- GET /api/blocking/blocked

**Expected result:** Recorded events, threats, sessions, and active blocks can be inspected.

## Demo Safety

- Use only the supplied synthetic dataset.
- Do not send requests to external systems.
- Do not use real credentials or personal information.
- Reset or clear demo data only through an approved test database procedure.

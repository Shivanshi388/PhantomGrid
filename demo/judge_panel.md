# PhantomGrid - Judge Demonstration Guide

## Project Overview

PhantomGrid is a defensive security monitoring and deception platform. It records suspicious events, identifies known threat categories, monitors simulated sessions, and supports IP blocking.

## Problem Statement

Traditional security monitoring can identify suspicious activity but may require manual investigation and response. PhantomGrid demonstrates how event-based detection, decoy monitoring, alerts, and defensive blocking can work together.

## Key Features

1. Security event recording and threat classification.
2. Severity-based threat detection.
3. Repeated suspicious activity detection.
4. Decoy key monitoring.
5. Automatic blocking for CRITICAL decoy-key events.
6. Dashboard and session monitoring.
7. Live WebSocket alerts.
8. Security report generation.

## Judge Demo Sequence

### 1. Backend Health
- Start the backend.
- Open the API documentation at /docs.
- Show that the health endpoint responds successfully.

### 2. Event Detection
- Submit a synthetic HONEYPOT_ACCESS event.
- Show the recorded event.
- Show its HIGH severity threat.

### 3. Repeated Activity
- Submit five synthetic suspicious events from the same example IP.
- Keep submissions within 60 seconds.
- Show the REPEATED_SUSPICIOUS_ACTIVITY threat.

### 4. Critical Event and Blocking
- Submit a synthetic DECOY_KEY_ACCESS event.
- Show the CRITICAL threat.
- Inspect the active IP block.

### 5. Dashboard and Live Alerts
- Show dashboard statistics and sessions.
- Show recorded threats and events.
- Demonstrate live alerts if the frontend WebSocket connection is available.

### 6. Security Reports
- Demonstrate report generation using the report API.
- Show the generated report and its threat assessment.

## Expected Outcomes

- Events are stored in the database.
- Recognized event types generate threats.
- Repeated suspicious activity is identified.
- Critical decoy-key events trigger automatic IP blocking.
- Dashboard APIs expose monitoring information.
- Reports provide a structured security summary.

## Important Notes for Judges

- All demonstration events are synthetic.
- The project demonstrates defensive monitoring in a controlled environment.
- Automatic blocking is triggered by CRITICAL detection rules, not every suspicious event.
- AI report generation may use the configured Ollama service or the application's fallback mechanism.

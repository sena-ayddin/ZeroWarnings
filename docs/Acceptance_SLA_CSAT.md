[Acceptance_SLA_CSAT.md](https://github.com/user-attachments/files/36043544/Acceptance_SLA_CSAT.md)



**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Document owner:** Gülçin Hacıimam – Quality Assurance & Process Specialist  
**Version:** 1.1
**Execution status:** NOT RUN – complete the result and evidence fields during the final integrated UI/API test.

## 1. Purpose

This document defines the end-to-end acceptance checks for SLA warning/escalation behavior and Customer Satisfaction (CSAT). It is a test record template. A test must not be marked PASS until it has actually been executed against the integrated project.

## 2. Test environment record

| Field | Value to record |
|---|---|
| Test date/time | [Enter actual date and time] |
| Git commit / version | [Enter commit hash] |
| Backend URL | `http://localhost:3000` (or actual configured URL) |
| Frontend URL | [Enter actual URL] |
| Database | `helpdesk_db` / [record test database] |
| Browser | [Chrome / Edge / Firefox and version] |
| Tester | [Enter tester] |
| Test data | [Ticket numbers and account roles used] |

## 3. SLA acceptance tests

The repository's SLA worker uses the `SLA_Policies` row linked to each ticket through `Tickets.sla_policy_id` to read `resolution_time_minutes`, `warning_threshold_percent`, and `escalation_threshold_percent`. Defaults in the schema/seed are expected to be 75% warning and 100% escalation; Level 3 is calculated as the escalation threshold plus 50 percentage points (150% when the configured escalation threshold is 100%). The worker checks open tickets periodically; its default interval is 60 seconds and its minimum is 15 seconds.

| Test ID | Scenario | Procedure | Expected result | Actual result / evidence | Status |
|---|---|---|---|---|---|
| SLA-01 | Below warning threshold | Prepare an open ticket whose consumed business SLA time is below the configured warning threshold. Wait for a worker check. | `sla_warning_sent` remains false; no 75% warning audit event is added. | [Record result, ticket number, screenshot/log] | NOT RUN |
| SLA-02 | 75% warning | Prepare an open ticket at or above the configured warning threshold but below the escalation threshold. Wait for a worker check. | `sla_warning_sent` becomes true and `SLA_WARNING_75_PERCENT` is recorded once. | [Record result, ticket number, screenshot/log] | NOT RUN |
| SLA-03 | 100% escalation | Prepare an open ticket at or above the configured escalation threshold but below Level 3. | `is_escalated` becomes true; `escalation_level` advances to at least 2; `SLA_ESCALATED_LEVEL_2` is recorded. | [Record result, ticket number, screenshot/log] | NOT RUN |
| SLA-04 | 150% / Level 3 escalation | Prepare an open ticket at or above escalation threshold + 50 percentage points. | `escalation_level` advances to 3 and `SLA_ESCALATED_LEVEL_3` is recorded. | [Record result, ticket number, screenshot/log] | NOT RUN |
| SLA-05 | Resolved ticket is not escalated by worker | Resolve a test ticket before a later worker scan. | Worker does not process the resolved ticket as an open unresolved ticket. | [Record result, ticket number, screenshot/log] | NOT RUN |
| SLA-06 | SLA alerts access | Call `GET /api/sla/alerts` with Technician, Administrator, and Employee tokens. | Technician and Administrator can access; Employee is denied. Returned alert list contains only WARNING/ESCALATED tickets. | [Record HTTP status and response] | NOT RUN |
| SLA-07 | Database policy refresh | Change one active priority policy in a test database, wait for refresh or restart the API, then create/read a ticket of that priority. | Ticket deadline and API SLA status reflect the refreshed duration and thresholds. Record the policy row and API response. | [Record policy values, ticket number, response, timestamp] | NOT RUN |
| SLA-08 | Policy update for existing ticket | Create a ticket, then change its linked policy values and compare API SLA status with the next worker scan. | Any difference caused by service latest-priority values versus the ticket-linked policy row is identified and documented; do not assume both paths use the same policy snapshot. | [Record before/after policy values, API status, worker audit event] | NOT RUN |
| SLA-09 | Missing/invalid linked policy | In a disposable test database, test an open ticket whose linked policy is missing or has a non-positive resolution duration. | Worker skips the ticket when resolution duration is invalid; no warning/escalation event is claimed. Restore test data afterward. | [Record ticket/policy state and worker log] | NOT RUN |

**Important implementation note:** `slaService.js` starts with the default durations in `backend/src/config/slaPolicies.js`. `app.js` calls `refreshPolicies(pool)` after the database connection check and every five minutes, updating the in-memory durations and warning/escalation thresholds from active `SLA_Policies` rows. The ticket deadline/status calculations use these refreshed in-memory values. Separately, `slaWorker.js` reads the policy row linked to each ticket through `Tickets.sla_policy_id`; it skips a ticket if that row has no valid positive resolution duration. Missing/zero warning and escalation thresholds fall back to 75% and 100%, and Level 3 is the escalation threshold plus 50 percentage points.

**Policy-update test required:** if a policy is changed after a ticket is created, the service may use the latest policy for that priority while the worker uses the policy row linked to the existing ticket. Test and record this case before claiming that the two paths are fully aligned. Keep the execution status as NOT RUN until the tests have actually been performed.

## 4. CSAT acceptance tests

The implemented feedback route is `POST /api/tickets/:id/feedback`. The request body uses `satisfaction_rating` (integer 1–5) and optional `comments` (maximum 5,000 characters). The ticket owner can submit once, only after the ticket is `Resolved` or `Closed`. The Administrator can view results using `GET /api/feedback`; the KPI endpoint also returns `total_feedback` and `average_csat`.

| Test ID | Scenario | Procedure | Expected result | Actual result / evidence | Status |
|---|---|---|---|---|---|
| CSAT-01 | Valid rating and comment | As ticket owner, submit rating 5 and a short comment for a Resolved ticket. | HTTP 201; feedback record returned; audit event recorded. | [Record ticket number, response, screenshot] | NOT RUN |
| CSAT-02 | Rating below range | Submit `satisfaction_rating: 0`. | HTTP 400 validation error; no feedback row created. | [Record response] | NOT RUN |
| CSAT-03 | Rating above range | Submit `satisfaction_rating: 6`. | HTTP 400 validation error; no feedback row created. | [Record response] | NOT RUN |
| CSAT-04 | Non-integer rating | Submit a decimal or text rating. | HTTP 400 validation error. | [Record response] | NOT RUN |
| CSAT-05 | Ticket not resolved | Submit feedback for an Open or In Progress ticket. | HTTP 409; feedback is not saved. | [Record response] | NOT RUN |
| CSAT-06 | User is not ticket owner | Submit feedback for another user's ticket. | HTTP 403; feedback is not saved. | [Record response] | NOT RUN |
| CSAT-07 | Duplicate feedback | Submit feedback again for a ticket that already has feedback. | HTTP 409; only one feedback record remains for the ticket. | [Record response and DB check] | NOT RUN |
| CSAT-08 | Administrator feedback results | Call `GET /api/feedback` as Administrator and as Employee. | Administrator receives feedback rows; Employee is denied. | [Record HTTP status and response] | NOT RUN |
| CSAT-09 | KPI CSAT summary | Call `GET /api/kpi` as Administrator after adding known feedback ratings. | `total_feedback` and `average_csat` match the stored ratings. | [Record ratings, calculated average, API response] | NOT RUN |

## 5. Suggested request examples

### Submit valid feedback

```http
POST /api/tickets/INC-1024/feedback
Authorization: Bearer <ticket-owner-token>
Content-Type: application/json
```

```json
{
  "satisfaction_rating": 5,
  "comments": "The problem was solved quickly."
}
```

### Read feedback results

```http
GET /api/feedback
Authorization: Bearer <administrator-token>
```

### Read KPI summary

```http
GET /api/kpi
Authorization: Bearer <administrator-token>
```

Use a real ticket number from the test database instead of assuming `INC-1024` exists in the current database.

## 6. Evidence storage

Save dated screenshots, Postman exports, API response captures, and relevant database query results under:

`docs/evidence/WP-21/`

Suggested evidence names:

- `SLA-01_Below_Warning_[date].png`
- `SLA-02_Warning_75_[date].png`
- `SLA-03_Escalation_100_[date].png`
- `SLA-04_Escalation_150_[date].png`
- `CSAT-01_Valid_Feedback_[date].png`
- `CSAT-06_Non_Owner_Rejected_[date].png`
- `CSAT-07_Duplicate_Rejected_[date].png`
- `CSAT-09_KPI_Summary_[date].png`

Do not include JWT tokens, passwords, database credentials, or other secrets in screenshots or committed evidence.

## 7. Defect reporting

For every failed test, record:

- Test ID and execution date
- Git commit/version
- User role and test data (ticket number; do not include passwords/tokens)
- Expected result and actual result
- Reproduction steps
- Screenshot or sanitized API response
- Responsible developer and date reported
- Retest result after the fix

## 8. Final acceptance summary

| Area | Total tests | Passed | Failed | Not run | Notes |
|---|---:|---:|---:|---:|---|
| SLA | 9 | 0 | 0 | 9 | Update after execution |
| CSAT | 9 | 0 | 0 | 9 | Update after execution |

**Acceptance decision:** NOT YET DETERMINED. Complete the tests on the final integrated build and replace the summary counts with actual results.

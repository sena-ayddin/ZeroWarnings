**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Version:** 1.2  
**Execution date:** 2026-12-12 (Europe/Istanbul)  
**Execution status:** Executed against the integrated backend and `helpdesk_test_db`; see `docs/evidence/WP-21/WP-21_Test_Report.md`.  
**Important limitation:** The recorded tests cover HTTP API, SQL/database state, audit records and the background worker. The web UI was not tested.

## 1. Purpose

This document defines the end-to-end acceptance checks for SLA warning/escalation behavior and Customer Satisfaction (CSAT). It is a test record template. A test must not be marked PASS until it has actually been executed against the integrated project.

## 2. Test environment record

| Field | Value to record |
|---|---|
| Test date/time | 2026-12-12; detailed per-test timestamps in `docs/evidence/WP-21/WP-21_Test_Report.md` |
| Git commit / version | Testler 12.12.2026'da çalıştırıldı; kod tabanı GitHub deposundaki (`sena-ayddin/ZeroWarnings`) `main` dalıdır. B2 düzeltmesi sonradan 967e35f ile eklendi (13.12.2026). |
| Backend URL | `http://localhost:3000` (or actual configured URL) |
| Frontend URL | NOT RUN – frontend was not part of WP-21 API acceptance execution. |
| Database | `helpdesk_test_db` (test veritabanı; `helpdesk_db` etkilenmedi) |
| Browser | NOT RUN – browser/UI acceptance was not executed. |
| Tester | Gülçin Hacıimam (execution record supplied with WP-21 evidence) |
| Test data | Ticket IDs 5–23; role accounts Employee, Technician and Administrator. Full identifiers are in `docs/evidence/WP-21/`. |

## 3. SLA acceptance tests

The repository's SLA worker uses the `SLA_Policies` row linked to each ticket through `Tickets.sla_policy_id` to read `resolution_time_minutes`, `warning_threshold_percent`, and `escalation_threshold_percent`. Defaults in the schema/seed are expected to be 75% warning and 100% escalation; Level 3 is calculated as the escalation threshold plus 50 percentage points (150% when the configured escalation threshold is 100%). The worker checks open tickets periodically; its default interval is 60 seconds and its minimum is 15 seconds.

| Test ID | Scenario | Procedure | Expected result | Actual result / evidence | Status |
|---|---|---|---|---|---|
| SLA-01 | Below warning threshold | Prepare an open ticket whose consumed business SLA time is below the configured warning threshold. Wait for a worker check. | `sla_warning_sent` remains false; no 75% warning audit event is added. | warning_sent=0, is_escalated=0, level=1; no SLA audit event; API returned ON_TRACK. | PASS |
| SLA-02 | 75% warning | Prepare an open ticket at or above the configured warning threshold but below the escalation threshold. Wait for a worker check. | `sla_warning_sent` becomes true and `SLA_WARNING_75_PERCENT` is recorded once. | warning_sent=1; one SLA_WARNING_75_PERCENT audit event; no escalation. API returned ON_TRACK (API/worker inconsistency B1). | PASS |
| SLA-03 | 100% escalation | Prepare an open ticket at or above the configured escalation threshold but below Level 3. | `is_escalated` becomes true; `escalation_level` advances to at least 2; `SLA_ESCALATED_LEVEL_2` is recorded. | warning_sent=1, is_escalated=1, level=2; WARNING_75_PERCENT and ESCALATED_LEVEL_2 audit events. API returned ON_TRACK (B1). | PASS |
| SLA-04 | 150% / Level 3 escalation | Prepare an open ticket at or above escalation threshold + 50 percentage points. | `escalation_level` advances to 3 and `SLA_ESCALATED_LEVEL_3` is recorded. | warning_sent=1, is_escalated=1, level=3; WARNING_75_PERCENT and ESCALATED_LEVEL_3 audit events. API returned WARNING (B1). | PASS |
| SLA-05 | Resolved ticket is not escalated by worker | Resolve a test ticket before a later worker scan. | Worker does not process the resolved ticket as an open unresolved ticket. | Ticket resolved before subsequent worker scan; remained at Level 2 and no Level 3 event was added. | PASS |
| SLA-06 | SLA alerts access | Call `GET /api/sla/alerts` with Technician, Administrator, and Employee tokens. | Technician and Administrator can access; Employee is denied. Returned alert list contains only WARNING/ESCALATED tickets. | Technician HTTP 200; Administrator HTTP 200; Employee HTTP 403; no-token HTTP 401. Returned alert records were WARNING/ESCALATED. | PASS |
| SLA-07 | Database policy refresh | Change one active priority policy in a test database, wait for refresh or restart the API, then create/read a ticket of that priority. | Ticket deadline and API SLA status reflect the refreshed duration and thresholds. Record the policy row and API response. | Active Medium policy changed from 480 to 60 minutes; newly created ticket reflected 60 minutes; API status changed through WARNING and ESCALATED at the tested elapsed percentages. | PASS |
| SLA-08 | Policy update for existing ticket | Create a ticket, then change its linked policy values and compare API SLA status with the next worker scan. | Any difference caused by service latest-priority values versus the ticket-linked policy row is identified and documented; do not assume both paths use the same policy snapshot. | Existing ticket worker warning was written using its linked policy; API remained ON_TRACK until policy refresh/restart and then returned WARNING. Difference documented as B1. | PASS |
| SLA-09 | Missing/invalid linked policy | In a disposable test database, test an open ticket whose linked policy is missing or has a non-positive resolution duration. | Worker skips the ticket when resolution duration is invalid; no warning/escalation event is claimed. Restore test data afterward. | Worker left zero-duration, negative-duration and missing-policy tickets unchanged with no SLA audit; valid control ticket escalated. API nevertheless listed invalid-policy tickets as ESCALATED (B3); this is documented as an API defect outside the worker-specific expected result. | PASS |

**Important implementation note:** `slaService.js` starts with the default durations in `backend/src/config/slaPolicies.js`. `app.js` calls `refreshPolicies(pool)` after the database connection check and every five minutes, updating the in-memory durations and warning/escalation thresholds from active `SLA_Policies` rows. The ticket deadline/status calculations use these refreshed in-memory values. Separately, `slaWorker.js` reads the policy row linked to each ticket through `Tickets.sla_policy_id`; it skips a ticket if that row has no valid positive resolution duration. Missing/zero warning and escalation thresholds fall back to 75% and 100%, and Level 3 is the escalation threshold plus 50 percentage points.

**Policy-update test required:** if a policy is changed after a ticket is created, the service may use the latest policy for that priority while the worker uses the policy row linked to the existing ticket. Test and record this case before claiming that the two paths are fully aligned. Bu durum SLA-08 testinde çalıştırılmış ve B1 olarak kayda geçirilmiştir (bkz. Bölüm 3).

## 4. CSAT acceptance tests

The implemented feedback route is `POST /api/tickets/:id/feedback`. The request body uses `satisfaction_rating` (integer 1–5) and optional `comments` (maximum 5,000 characters). The ticket owner can submit once, only after the ticket is `Resolved` or `Closed`. The Administrator can view results using `GET /api/feedback`; the KPI endpoint also returns `total_feedback` and `average_csat`.

| Test ID | Scenario | Procedure | Expected result | Actual result / evidence | Status |
|---|---|---|---|---|---|
| CSAT-01 | Valid rating and comment | As ticket owner, submit rating 5 and a short comment for a Resolved ticket. | HTTP 201; feedback record returned; audit event recorded. | HTTP 201; one feedback row and audit event created. | PASS |
| CSAT-02 | Rating below range | Submit `satisfaction_rating: 0`. | HTTP 400 validation error; no feedback row created. | Rating 0 returned HTTP 400; no feedback row created. | PASS |
| CSAT-03 | Rating above range | Submit `satisfaction_rating: 6`. | HTTP 400 validation error; no feedback row created. | Rating 6 returned HTTP 400; no feedback row created. | PASS |
| CSAT-04 | Non-integer rating | Submit a decimal or text rating. | HTTP 400 validation error. | Decimal and text ratings returned HTTP 400; no feedback row created. | PASS |
| CSAT-05 | Ticket not resolved | Submit feedback for an Open or In Progress ticket. | HTTP 409; feedback is not saved. | Open ticket returned HTTP 409; no feedback row created. | PASS |
| CSAT-06 | User is not ticket owner | Submit feedback for another user's ticket. | HTTP 403; feedback is not saved. | Non-owner returned HTTP 403; no feedback row created. | PASS |
| CSAT-07 | Duplicate feedback | Submit feedback again for a ticket that already has feedback. | HTTP 409; only one feedback record remains for the ticket. | Duplicate feedback returned HTTP 409; only one feedback row remained. | PASS |
| CSAT-08 | Administrator feedback results | Call `GET /api/feedback` as Administrator and as Employee. | Administrator receives feedback rows; Employee is denied. | Administrator HTTP 200 and returned feedback rows; Employee HTTP 403; Technician HTTP 403; no-token HTTP 401. | PASS |
| CSAT-09 | KPI CSAT summary | Call `GET /api/kpi` as Administrator after adding known feedback ratings. | `total_feedback` and `average_csat` match the stored ratings. | API total_feedback=3 and average_csat=3.67; SQL COUNT=3 and ROUND(AVG)=3.67 for ratings 5, 4, 2. | PASS |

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

## 9. Execution record and evidence index (2026-12-12)

**Recorded result:** 18/18 acceptance checks PASS in the supplied execution report (SLA 9/9; CSAT 9/9). Two database-independent unit scripts also passed; they are separate from the acceptance checks. The full run report, sanitized HTTP outputs, SQL snapshots, audit records, worker startup logs and screenshots are stored in `docs/evidence/WP-21/`.

| Test group | Evidence location | Result basis |
|---|---|---|
| SLA-01–09 | `docs/evidence/WP-21/api/`, `sql/`, `audit/`, `logs/`, and `SLA-*.png` | HTTP responses, ticket/policy state, audit events and worker logs |
| CSAT-01–09 | `docs/evidence/WP-21/api/`, `sql/`, `audit/`, and `CSAT-*.png` | HTTP status, persisted feedback, audit rows, role access and KPI/SQL comparison |
| Environment and setup | `docs/evidence/WP-21/general/`, `backend-health.png` | MySQL test database, npm install, password seeding and `/api/health` |
| Unit checks | `docs/evidence/WP-21/unit/`, `unit-test-results.png` | `npm run test:sla` and `npm run test:csat-validation` |

### Known implementation findings (do not interpret PASS as defect-free)

- **B1 – API/worker policy mismatch (high):** the API calculates status from the in-memory active policy by priority; the worker uses the policy row linked to the ticket. Existing-ticket results can disagree until policy refresh/restart.
- **B2 – SLA alerts omission (high):** `/api/sla/alerts` filters using API-calculated status and may omit tickets whose worker warning/escalation fields and audit events show an alert.
- **B3 – Invalid policy status mismatch (medium):** the worker correctly skips tickets with missing/non-positive linked resolution duration, but API alert/status calculations showed those tickets as ESCALATED.

SLA-08 is PASS for the acceptance criterion because the difference was reproduced and documented. SLA-09 is PASS for the worker-specific acceptance criterion because invalid-policy tickets were skipped by the worker; the independent API inconsistency remains an open defect. See `docs/evidence/WP-21/WP-21_Test_Report.md`, sections 9–10, for the detailed evidence and limitations.

### Execution limitations

- Thresholds were simulated by moving `created_at` backwards; elapsed business time was not observed in real time.
- The execution was performed on Saturday; live business-minute progression was not verified.
- SLA-07 refresh was triggered by restarting the API; the five-minute periodic refresh was not observed waiting in real time.
- Frontend/browser workflows were not tested.
- The supplied ZIP has no Git metadata, so the tested commit hash could not be recorded.
- `helpdesk_db` did not exist on the tested MySQL server; the isolated `helpdesk_test_db` was used.

### Evidence and integrity

The original evidence package records cleanup of 19 test tickets, 8 test policies, 3 feedback rows and 36 audit rows; the test database's policy rows and remaining ticket SLA state were checked against the starting state. The cleanup output is `docs/evidence/WP-21/general/cleanup.txt`. The evidence package notes that `seed:passwords` updated the three sample users' password hashes as expected. No real `.env`, JWT or database password is included in the copied evidence.
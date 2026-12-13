
# IEEE 1012 – Verification and Validation Test Cases

**Project Name:** ISO 9001 Compliant IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Project Group:** Zero Warnings  
**Prepared by:** Buse Baydilli  
**Work Package:** WP-08, WP-24 (final acceptance and regression run)  
**Reference Standard:** IEEE 1012 – Verification and Validation (V&V)

---

## 1. Purpose

This document defines the verification and validation test scenarios for the SDS-07 IT Service Desk and Process Tracking System.

The purpose of these test cases is to verify whether the system functions according to the defined requirements, including ticket management, SLA calculation, business-hour rules, user authorization and audit logging.

Each test case includes its objective, related requirement, preconditions, test inputs, test steps and expected results.

**Test execution status:** All 15 test cases (TC-01 to TC-15) have been executed. Results are recorded in Sections 3, 5 and 6. Supplementary database verification is documented separately in Section 6.2.

**Final regression status (WP-24, 8 December 2026):** TC-01 to TC-15 were re-executed against the latest code and all passed again (Section 7). Ten new test cases (TC-16 to TC-25) were added for the remaining requirements, the technician *Uygulandı / Başarısız* buttons and the database-driven SLA policy change (Section 8). The browser checklist for Chrome, Edge and Firefox is in Section 8.11. Open defects are listed in Section 8.12 and in [Test_Summary_Report.md](Test_Summary_Report.md).

---

## 2. Test Environment

- Application: SDS-07 IT Service Desk System
- Backend: Express.js REST API
- API endpoints: `/api/tickets` and related endpoints
- User roles: Employee, Technician, Administrator
- SLA business hours: 09:00–18:00
- Testing tools used: PowerShell, Node.js scripts, direct MySQL queries and MySQL Workbench
- Test execution status: Executed; see individual test results

---

## 3. Test Case Matrix

### TC-01 – SLA Resolution Deadline Calculation

**Objective:** Verify that the system calculates the correct SLA resolution deadline when a ticket is created.

**Related Requirement:** FR-05

**Preconditions:**
- The application is running.
- An employee account exists and is logged in.
- SLA policies for ticket priorities are configured.

**Test Inputs:**
- Priority: Medium
- Ticket subject: Cannot connect to Wi-Fi
- Ticket description: The employee cannot connect to the office Wi-Fi network.

**Test Steps:**
1. Log in as an Employee.
2. Open the ticket creation page.
3. Enter the ticket information.
4. Select Medium priority.
5. Submit the ticket.
6. Check the calculated `resolution_due_at` value.
7. Compare the deadline with the configured SLA policy.

**Expected Result:**
- The ticket should be created successfully.
- The system should assign an SLA resolution deadline.
- The `resolution_due_at` value should match the configured SLA policy and business-hour rules.

**Actual Result:** A Medium priority test ticket (INC-1029) was successfully created.
The API returned resolution_due_at as 2026-11-23 14:00:00 UTC.
The same value was independently verified in the MySQL Tickets table.
The configured Medium SLA duration of 480 business minutes was confirmed.
**Status:** PASS

---

### TC-02 – SLA Duration According to Ticket Priority

**Objective:** Verify that the system applies the appropriate SLA policy according to the selected ticket priority.

**Related Requirement:** FR-05

**Preconditions:**
- The application is running.
- SLA policies for Low, Medium, High and Critical priorities are configured.
- An employee account exists and is logged in.

**Test Inputs:**
- Ticket priorities: Low, Medium, High, Critical

**Test Steps:**
1. Log in as an Employee.
2. Create a ticket with Low priority.
3. Record its assigned SLA deadline.
4. Repeat the process for Medium, High and Critical priorities.
5. Compare the assigned SLA deadlines with the configured SLA policies.

**Expected Result:**
- Each ticket should receive an SLA deadline according to its selected priority.
- The assigned deadlines should match the configured SLA policy values.

**Actual Result:** The SLA service returned the configured durations for all priorities: Low 960, Medium 480, High 240 and Critical 120 business minutes. Calculated deadlines were checked.
**Status:** PASS

---

### TC-03 – SLA Countdown During Non-Business Hours

**Objective:** Verify that the SLA countdown stops outside the defined business hours.

**Related Requirement:** FR-05

**Preconditions:**
- The application is running.
- A ticket with an active SLA exists.
- The business-hour configuration is set to 09:00–18:00.

**Test Inputs:**
- Business hours: 09:00–18:00
- Test period: Outside business hours, for example 19:00–20:00

**Test Steps:**
1. Create or select a ticket with an active SLA.
2. Record the remaining SLA time.
3. Check the remaining time outside business hours.
4. Wait for a period outside business hours.
5. Check the remaining SLA time again.

**Expected Result:**
- The SLA countdown should not decrease outside business hours.
- The remaining SLA time should stay unchanged during the non-business period.

**Actual Result:** The SLA service was tested with fixed timestamps. A 60-minute interval outside business hours (19:00–20:00 Istanbul time) resulted in 0 elapsed business minutes. The remaining SLA time stayed at 480 minutes. All assertions passed.

**Status:** PASS

---

### TC-04 – SLA Countdown During Business Hours

**Objective:** Verify that the SLA countdown continues during the defined business hours.

**Related Requirement:** FR-05

**Preconditions:**
- The application is running.
- A ticket with an active SLA exists.
- The business-hour configuration is set to 09:00–18:00.

**Test Inputs:**
- Business hours: 09:00–18:00
- Test period: Within business hours

**Test Steps:**
1. Create or select a ticket with an active SLA.
2. Record the remaining SLA time.
3. Check the remaining time during business hours.
4. Wait for a short period.
5. Check the remaining SLA time again.

**Expected Result:**
- The SLA countdown should continue during business hours.
- The remaining SLA time should decrease according to the elapsed business time.

**Actual Result:** The SLA service was tested with fixed timestamps covering the full business-hour interval (09:00–18:00 Istanbul time). The service calculated 540 business minutes correctly. All assertions passed.
**Status:** PASS

---

### TC-05 – SLA Warning at the Defined Threshold

**Objective:** Verify that the system displays an SLA warning when the configured warning threshold is reached.

**Related Requirement:** FR-06

**Preconditions:**
- The application is running.
- A ticket with an active SLA exists.
- The SLA warning threshold is configured as 75%.

**Test Inputs:**
- Ticket with an active SLA
- SLA warning threshold: 75%

**Test Steps:**
1. Create or select a ticket with an active SLA.
2. Allow the SLA timer to reach the configured 75% warning threshold.
3. Check the ticket status and warning indicator.

**Expected Result:**
- The system should display the configured warning indicator when the 75% threshold is reached.
- The ticket should show the appropriate warning status, such as `WARNING`.

**Actual Result:** The SLA status calculation returned WARNING at exactly 75% elapsed time. The real SLA worker also set the warning flag and created an SLA_WARNING_75_PERCENT audit record.
**Status:** PASS

---

### TC-06 – SLA Escalation After Deadline

**Objective:** Verify that the system marks a ticket as escalated when its SLA resolution deadline is exceeded.

**Related Requirement:** FR-07

**Preconditions:**
- The application is running.
- A ticket with an active SLA exists.
- The ticket has reached or passed its SLA resolution deadline.

**Test Inputs:**
- Ticket with an expired SLA deadline

**Test Steps:**
1. Create or select a ticket with an active SLA.
2. Allow the ticket to reach its SLA resolution deadline.
3. Check the ticket status after the deadline is exceeded.

**Expected Result:**
- The system should identify the SLA deadline violation.
- The ticket should receive the `ESCALATED` status or flag.

**Actual Result:** The real SLA worker processed test ticket INC-1028. It set is_escalated to 1 and escalation_level to 3 at 225% elapsed time, and created an SLA_ESCALATED_LEVEL_3 audit record.
**Status:** PASS

---

### TC-07 – Employee Role Authorization

**Objective:** Verify that an Employee can access only the functions permitted for the Employee role.

**Related Requirement:** NFR-03

**Preconditions:**
- The application is running.
- An Employee account exists.
- The Employee is logged in.

**Test Inputs:**
- User role: Employee
- Requested operation: Access to an administrator-only function

**Test Steps:**
1. Log in using an Employee account.
2. Access the functions available to the Employee.
3. Attempt to access an administrator-only function.
4. Check the system response.

**Expected Result:**
- The Employee should be able to access permitted functions.
- Access to administrator-only functions should be denied.

**Actual Result:** Employee ticket listing returned 200. Employee status update and KPI access returned 403 as expected.
**Status:** PASS

---

### TC-08 – Technician Ticket Management Authorization

**Objective:** Verify that a Technician can view and update assigned tickets according to the user's role permissions.

**Related Requirements:** FR-03, NFR-03

**Preconditions:**
- The application is running.
- A Technician account exists.
- At least one ticket is assigned to the Technician.

**Test Inputs:**
- User role: Technician
- Ticket: An assigned support ticket

**Test Steps:**
1. Log in using a Technician account.
2. Open the technician dashboard.
3. View an assigned ticket.
4. Update the ticket status.
5. Check whether the update is saved.

**Expected Result:**
- The Technician should be able to view assigned tickets.
- The Technician should be able to update ticket status according to the permitted operations.

**Actual Result:** Technician ticket listing and status update succeeded. Ticket assignment matched the technician ID, and first_response_at was populated.
**Status:** PASS

---

### TC-09 – Administrator Access and Monitoring

**Objective:** Verify that an Administrator can access the administrative functions used to monitor the service process.

**Related Requirement:** FR-12, NFR-03

**Preconditions:**
- The application is running.
- An Administrator account exists.

**Test Inputs:**
- User role: Administrator
- Requested operation: Access to administrative monitoring functions

**Test Steps:**
1. Log in using an Administrator account.
2. Open the administrative functions or monitoring area.
3. Check whether the administrator can access the available monitoring information.

**Expected Result:**
- The Administrator should be able to access the functions permitted for the Administrator role.
- The system should display the available service monitoring information.

**Actual Result:** Administrator accessed the KPI endpoint successfully (200), and KPI information was returned.
**Status:** PASS
---

### TC-10 – Audit Log Recording

**Objective:** Verify that important user activities and ticket status changes are recorded in the audit log.

**Related Requirements:** FR-11, NFR-08

**Preconditions:**
- The application is running.
- A user account exists and is logged in.
- Audit logging is enabled.

**Test Inputs:**
- User activity: Ticket creation or ticket status update

**Test Steps:**
1. Log in to the system.
2. Create a ticket or update an existing ticket's status.
3. Open or query the audit log records.
4. Check whether the performed activity has been recorded.

**Expected Result:**
- The system should create an audit log record for the performed activity.
- The record should contain the available information needed to identify the activity, such as the user, action and timestamp.

**Actual Result:** Audit records were verified for ticket creation, assignment, status changes, SLA warning and SLA escalation. The records included the corresponding actions and ticket information.
**Status:** PASS

---

## 4. Test Execution Summary

TC-01 to TC-15 statuses below were confirmed again in the final regression run of 8 December 2026 (Section 7).

| Test ID | Test Description | Execution Status |
|---|---|---|
| TC-01 | SLA resolution deadline calculation | PASS |
| TC-02 | SLA duration according to priority | PASS |
| TC-03 | SLA countdown during non-business hours | PASS |
| TC-04 | SLA countdown during business hours | PASS |
| TC-05 | SLA warning at the defined threshold | PASS |
| TC-06 | SLA escalation after deadline | PASS |
| TC-07 | Employee role authorization | PASS |
| TC-08 | Technician ticket management authorization | PASS |
| TC-09 | Administrator access and monitoring | PASS |
| TC-10 | Audit log recording | PASS |
| TC-11 | Successful CSAT feedback submission | PASS |
| TC-12 | Invalid CSAT rating validation | PASS |
| TC-13 | Average CSAT calculation through KPI API | PASS |
| TC-14 | Administrator KPI report API | PASS |
| TC-15 | Technician ticket status update | PASS |
| TC-16 | Employee views own tickets and status (WP-24) | PASS |
| TC-17 | Change request submission and review (WP-24) | PASS (retest 11.12.2026) |
| TC-18 | Prevention of unauthorized changes (WP-24) | PASS |
| TC-19 | Application-level response time (WP-24) | PASS |
| TC-20 | Browser compatibility and usability checklist (WP-24) | PASS – Chrome, Edge (retest 11.12.2026), Firefox (12.12.2026) |
| TC-21 | Technician "Uygulandı" button (WP-24) | PASS (retest 11.12.2026) |
| TC-22 | Technician "Başarısız" button (WP-24) | PASS (retest 11.12.2026) |
| TC-23 | SLA policy change from SLA_Policies (WP-24) | PASS |
| TC-24 | SLA policy fallback (WP-24) | PASS |
| TC-25 | Modular structure inspection (WP-24) | PASS |


---

## 5. CSAT and KPI Test Execution
**Execution Date:** 21 November 2026

**Test Environment:**
- Backend: Express.js REST API
- Database: MySQL (helpdesk_db)
- Test Method: HTTP requests and direct model verification

### TC-11 - Successful CSAT Feedback Submission

**Test Input:** Employee account, resolved ticket INC-1026, satisfaction_rating = 5.

**Expected Result:** The system should accept valid feedback and return HTTP 201.

**Actual Result:** The API returned HTTP 201. Feedback ID 1 was created with a satisfaction rating of 5.

**Status:** PASS

### TC-12 - Invalid CSAT Rating Validation

**Test Input:** Employee account, resolved ticket INC-1025, satisfaction_rating = 6.

**Expected Result:** The system should reject ratings outside the 1-5 range and return HTTP 400.

**Actual Result:** The API returned HTTP 400 with the validation message indicating that satisfaction_rating must be an integer between 1 and 5.

**Status:** PASS

### TC-13 - Average CSAT Calculation

**Test Input:** Administrator account accessing GET /api/kpi.

**Expected Result:** The API should return the total feedback count and average customer satisfaction rating.

**Actual Result:** The API returned HTTP 200 successfully. The response included total_feedback = 1 and average_csat = 5. This confirmed that the average CSAT value was calculated and returned through the KPI API endpoint. The response was generated on 30 November 2026 at 18:26:02 UTC.

**Evidence:** [Postman CSAT/KPI screenshot](evidence/WP-08/Postman_CSAT_KPI_2026-12-01_001610.png)

**Status:** PASS

### TC-14 - Administrator KPI Report API

**Test Input:** Administrator account accessing GET /api/kpi.

**Expected Result:** The administrator should receive the KPI report successfully, including ticket statistics, SLA compliance, MTTR, FCR and CSAT metrics.

 **Actual Result:** The administrator KPI API returned HTTP 200 successfully. The latest Postman test returned total_tickets = 210, open_tickets = 65, resolved_tickets = 145, resolved_this_month = 32, sla_compliance_percent = 69.05, mttr_minutes = 25.51, mttr_hours = 0.43, fcr_percent = 80, total_feedback = 0 and average_csat = null. The observed API response time was 36 ms, which is below the 3-second performance target. Average CSAT was null because no feedback records were available in this test dataset.

**Evidence:** [Postman KPI API screenshot](evidence/WP-08/Postman_KPI_API_2026-12-01_113317.png)

**Status:** PASS

### TC-15 - Technician Ticket Status Update

**Test Input:** Technician account updating ticket INC-1027 to In Progress.

**Expected Result:** The technician should be able to update the ticket status successfully.

**Actual Result:** The API returned HTTP 200. The ticket status changed to In Progress, assigned_to matched the technician ID, and first_response_at was populated.

**Status:** PASS

### CSAT and KPI Test Summary

- TC-11: PASS
- TC-12: PASS
- TC-13: PASS (KPI API verification, average_csat = 5, HTTP 200)
- TC-14: PASS
- TC-15: PASS


## 6. Supplementary Backend Smoke Test Execution

**Execution Date:** 18 November 2026

**Test Environment:**
- Backend: Express.js REST API
- Database: MySQL (`helpdesk_db`)
- Test Script: `backend/scripts/smoke-test.js`
- Execution Command: `npm.cmd --prefix .\backend run test:smoke`

### Test Results

| No. | Test Description | Expected | Actual | Status |
|---|---|---:|---:|---|
| 1 | Employee Login | 200 | 200 | PASS |
| 2 | Technician Login | 200 | 200 | PASS |
| 3 | Administrator Login | 200 | 200 | PASS |
| 4 | Wrong Password | 401 | 401 | PASS |
| 5 | Ticket Listing Without Token | 401 | 401 | PASS |
| 6 | Invalid Ticket Data | 400 | 400 | PASS |
| 7 | Ticket Creation | 201 | 201 | PASS |
| 8 | Employee Lists Own Tickets | 200 | 200 | PASS |
| 9 | Technician Lists Tickets | At least 1 ticket | True | PASS |
| 10 | Ticket Details | 200 | 200 | PASS |
| 11 | Non-existent Ticket | 404 | 404 | PASS |
| 12 | Other Employee Cannot View Ticket | 403 | 403 | PASS |
| 13 | Employee Cannot Update Ticket Status | 403 | 403 | PASS |
| 14 | Invalid Ticket Status | 400 | 400 | PASS |
| 15 | Empty Status Update Body | 400 | 400 | PASS |
| 16 | Technician Updates Ticket Status | 200 | 200 | PASS |
| 17 | Ticket Assigned to Technician | Technician ID 2 | Technician ID 2 | PASS |
| 18 | First Response Timestamp | Not Null | True | PASS |
| 19 | Ticket Resolved | 200 | 200 | PASS |
| 20 | Resolution Timestamp | Not Null | True | PASS |
| 21 | Ticket Closed | 200 | 200 | PASS |
| 22 | Closed Ticket Cannot Be Updated | 409 | 409 | PASS |
| 23 | Administrator Accesses KPI Report | 200 | 200 | PASS |
| 24 | Resolved Ticket Count | At Least 1 | 2 | PASS |
| 25 | Employee Cannot Access KPI | 403 | 403 | PASS |
| 26 | Technician Cannot Access KPI | 403 | 403 | PASS |

### Execution Summary

- Total checks: 26
- Passed: 26
- Failed: 0

All 26 supplementary backend smoke test checks passed.

### 6.1 Supplementary SLA Worker Verification

**Execution Date:** 21 November 2026

**Test Ticket:** INC-1028 (ticket_id: 5)  
**Priority:** High

The test ticket creation time was adjusted to a business-hour timestamp in the test database. The SLA worker's checkOpenTickets() function was then executed.

| Check | Expected / Observed Result | Status |
|---|---|---|
| SLA warning flag | sla_warning_sent = 1 | PASS |
| Escalation flag | is_escalated = 1 | PASS |
| Escalation level | escalation_level = 3 | PASS |
| Warning audit record | SLA_WARNING_75_PERCENT | PASS |
| Escalation audit record | SLA_ESCALATED_LEVEL_3 | PASS |

The worker calculated 225% elapsed SLA time for the test ticket. It recorded both the warning and escalation actions in Audit_Logs.

**Result:** The SLA warning and escalation worker behavior was successfully verified using a test ticket.


**Note:** These results provide supplementary backend verification evidence and do not replace individual test cases. TC-01, TC-03, and TC-04 passed their targeted SLA verification checks using API, database, and service-level tests.
---

### 6.2 Supplementary Database Verification (Sprint 4)

**Execution Date:** 5 December 2026

**Environment:** MySQL Workbench, MySQL / InnoDB; `helpdesk_test_db` for performance and consistency tests, `helpdesk_db` for backup and cleanup.

These supplementary checks are separate from TC-01 to TC-15 and the 26 backend smoke checks.

#### DB-TC-01 – Initial Database Setup

**Objective:** Verify the initial schema and seed record counts.

**Steps:** Execute the schema and initial seed in the test database; inspect tables and count initial records.

**Expected / Actual Result:** 6 tables, 3 users, 4 SLA policies, 4 tickets and 3 change requests.

**Status:** PASS

#### DB-TC-02 – Synthetic Performance Data

**Objective:** Verify successful execution of the corrected `seed_perf.sql` in `helpdesk_test_db`.

**Steps:** Execute the script in the test database and count all tickets and tickets with the `PERF-%` prefix.

**Expected / Actual Result:** 210 synthetic tickets, 214 total tickets; insertion reported zero duplicates and zero warnings.

**Status:** PASS

#### DB-TC-03 – Index Usage

**Related Requirement:** NFR-02 (supporting evidence only).

**Steps:** Run EXPLAIN on the five representative queries in `helpdesk_test_db` and inspect the selected key and access type.

| Query | Expected and observed index | Access type |
|---|---|---|
| Tickets by user ID | idx_tickets_user_id | ref |
| Tickets by assigned technician | idx_tickets_assigned_to | ref |
| Tickets created within the last hour | idx_tickets_created_at | range |
| Audit records by entity type and ID | idx_audit_logs_entity | ref |
| Date-based CSAT aggregation | idx_feedback_submitted_rating | index |

**Status:** PASS (index usage only)


#### DB-TC-04 – SQL Execution Time Measurement

**Related Requirement:** NFR-02 (supporting evidence only).

**Steps:** Execute EXPLAIN ANALYZE for the representative queries with 214 tickets after correcting the performance seed script. Record the reported iterator timings and actual output row counts.

| Query | Actual Time (ms) | Actual Output Rows | Execution Method |
|---|---:|---:|---|
| User ticket retrieval | 0.071 - 0.312 | 143 | Index lookup |
| Assigned ticket retrieval | 0.0258 - 0.174 | 108 | Index lookup |
| Date-based ticket filtering | 0.024 - 0.024 | 0 | Index range scan |
| Audit record retrieval | 0.244 - 0.244 | 0 | Index lookup |
| CSAT aggregation | 0.212 - 0.212 | 1 | Aggregate with covering index scan |

**Actual Result:** All five queries were executed successfully. The measured query plan execution times were below one millisecond under the tested database conditions.

**Status:** Measurement completed; no application-level performance pass is claimed.

**Evidence:** [Database Test Evidence](evidence/Database_Tests/README.md)

Measurements were repeated after the final SLA seed correction.

The date-based query returned no matching tickets within the selected time interval. Audit and feedback tables were empty. The CSAT aggregate returned one result row despite having no matching feedback records.

The complete EXPLAIN ANALYZE output was inspected for all five queries.

No controlled indexed versus non-indexed timing comparison, concurrent user test or application-level load test was performed.

#### DB-TC-05 – SLA Data Consistency

**Related Requirements:** FR-05 and NFR-04 (database-level supporting evidence only).

**Steps:** After running the corrected seed, join synthetic tickets to SLA_Policies and count missing policies, priority mismatches, missing deadlines and mismatches between stored deadline intervals and policy durations.

**Expected Result:** Zero mismatched records.

**Actual Result:** Zero mismatched records among 210 synthetic tickets.

**Status:** PASS (calendar-minute consistency only; business-hour behavior is covered separately by the SLA service tests).

#### DB-TC-06 – Environment Separation

**Steps:** Verify that the corrected performance seed targets `helpdesk_test_db`; check ticket counts in both databases after cleanup and reseeding.

**Expected / Actual Result:** Test database: 214 tickets including 210 synthetic tickets. Main database: 4 normal tickets and zero synthetic tickets.

**Status:** PASS

#### DB-TC-07 – Backup and Cleanup

**Steps:** Export the main database before cleanup; check related records; delete only tickets matching `PERF-%` within a transaction; verify remaining counts; export the cleaned database.

**Expected / Actual Result:** Backup exports completed, 210 synthetic tickets removed, 4 normal tickets retained and zero synthetic tickets remaining.

**Status:** PASS (export and cleanup checks; backup restoration was not tested).


#### Supplementary Database Verification Summary

The seven supplementary database verification scenarios
(DB-TC-01 to DB-TC-07) were completed within their defined scope.

- Six verification scenarios passed.
- One SQL execution time measurement scenario was completed.
- NFR-02 and NFR-04 remain Partially Verified, as recorded in RTM_Updated.md.
- NFR-07 is not fully verified by these checks.

### Database Test Evidence Summary

| Test Category | Executed | Passed | Failed |
|---|---:|---:|---:|
| Reference SQL Queries | 7 | 7 | 0 |
| EXPLAIN Index Verification | 5 | 5 | 0 |
| EXPLAIN ANALYZE Measurements | 5 | 5 | 0 |
| Total | 17 | 17 | 0 |

All 17 documented database checks were completed successfully
within their defined test scope.

The 17 checks provide supporting evidence for the supplementary
database verification scenarios and are not additional
TC-01 to TC-15 test cases.

Full application-level performance and reliability verification
remains outstanding.

**Supporting Documentation and Evidence:**

- [Database Test Evidence](evidence/Database_Tests/README.md)
- [Database Performance Notes](DB_Performance_Notes.md)
- [Database Setup Guide](DB_Setup_Guide.md)
- [Database Design](database_design.md)
- [Requirements Traceability Matrix](RTM_Updated.md)

---


## 7. Final Regression Run of TC-01 to TC-15 (WP-24)

**Execution Date:** 8 December 2026  
**Code Version:** `main` branch, commit `9aa834c` (includes Esma's frontend update and Sena's SLA policy loading change). Application code was not modified for testing.

**Test Environment:**
- Backend: Node.js v22.23.5, Express REST API, `npm start`
- Database: fresh `helpdesk_db` created from `schema.sql` + `seed.sql`, then `npm run seed:passwords`. Engine: MariaDB 10.11 (MySQL-compatible; the team reference is MySQL 8 – recorded as an environment variance).
- API tests: [Postman_Collection.json](Postman_Collection.json) executed with Newman (43 requests, 80 assertions)
- Service and database checks: [regression-db-checks.js](evidence/WP-24/scripts/regression-db-checks.js) (26 checks, uses the real `slaService` and `slaWorker`)
- Development team scripts: `npm run test:smoke` and `npm run test:sla`

### 7.1 Regression Results

| Test ID | Re-execution method | Key observation (8 Dec 2026) | Previous | Final |
|---|---|---|---|---|
| TC-01 | Postman TC-01 + DB check | Medium ticket created (HTTP 201), `sla.totalMinutes = 480`; stored `resolution_due_at` equals `addBusinessMinutes(created_at, 480)` exactly | PASS | **PASS** |
| TC-02 | Postman TC-02 + service check | Low 960, Medium 480, High 240, Critical 120 business minutes returned by the API for new tickets | PASS | **PASS** |
| TC-03 | Service check | 19:00–20:00 Istanbul → 0 business minutes; Saturday 10:00–14:00 → 0 | PASS | **PASS** |
| TC-04 | Service check | 09:00–18:00 → 540 business minutes; Friday 17:00 + 120 min → Monday 10:00 | PASS | **PASS** |
| TC-05 | Real SLA worker | Medium ticket at 80 % elapsed: `sla_warning_sent = 1`, level stays 1, audit `SLA_WARNING_75_PERCENT` | PASS | **PASS** |
| TC-06 | Real SLA worker | High ticket at 110 % → level 2 + `SLA_ESCALATED_LEVEL_2`; at 160 % → level 3 + `SLA_ESCALATED_LEVEL_3`; second worker run writes no duplicate records | PASS | **PASS** |
| TC-07 | Postman TC-07 | Employee: list 200, status update 403, KPI 403 | PASS | **PASS** |
| TC-08 | Postman TC-08 | Technician list 200; status update 200, `assigned_to` = technician, `first_response_at` filled | PASS | **PASS** |
| TC-09 | Postman TC-09 | Administrator KPI 200, SLA alerts 200 | PASS | **PASS** |
| TC-10 | DB check | Audit_Logs contains TICKET_CREATED, TICKET_ASSIGNED, STATUS_CHANGED, CUSTOMER_FEEDBACK_SUBMITTED, CHANGE_REQUEST_CREATED, CHANGE_REQUEST_STATUS_CHANGED; user actions have `user_id` and timestamp | PASS | **PASS** |
| TC-11 | Postman TC-11 | Rating 5 for a resolved ticket → 201; second feedback → 409 | PASS | **PASS** |
| TC-12 | Postman TC-12 | Rating 6 → 400 | PASS | **PASS** |
| TC-13 | Postman TC-13 | KPI `average_csat` not null, `total_feedback ≥ 1` | PASS | **PASS** |
| TC-14 | Postman TC-14 | KPI contains total/open/resolved tickets, SLA compliance, MTTR, FCR; response < 3 s | PASS | **PASS** |
| TC-15 | Postman TC-08/15 | Technician sets ticket to In Progress → 200 | PASS | **PASS** |

**Result:** 15 / 15 PASS. No regression was found at API and service level.

**Note:** TC-01 to TC-15 verify the API and service layer. Regressions in the browser user interface were detected by the new UI scenarios (TC-17, TC-20, TC-21, TC-22) and are listed in Section 8.12.

### 7.2 Supplementary Script Results

| Script | Checks | Result | Evidence |
|---|---:|---|---|
| Newman – Postman collection | 43 requests / 80 assertions | 80 PASS, 0 FAIL | [newman-run.txt](evidence/WP-24/api/newman-run.txt), [newman-summary.json](evidence/WP-24/api/newman-summary.json) |
| `regression-db-checks.js` | 26 | 26 PASS, 0 FAIL | [regression-db-checks.txt](evidence/WP-24/api/regression-db-checks.txt) |
| `npm run test:smoke` (extended by the dev team from 26 to 57 checks) | 57 | 57 PASS, 0 FAIL | [smoke-test.txt](evidence/WP-24/api/smoke-test.txt) |
| `npm run test:sla` | 1 script (8 assertions) | PASS | [test-sla-policies.txt](evidence/WP-24/api/test-sla-policies.txt) |

---

## 8. New Acceptance and Regression Test Cases (WP-24)

### TC-16 – Employee Views Own Tickets and Status

**Related Requirement:** FR-02  
**Preconditions:** Employee is logged in and has at least one ticket.  
**Test Steps:** 1) `GET /api/tickets/{ticket_number}` for the employee's ticket. 2) `GET /api/tickets` as Employee. 3) Open *My Tickets* (dashboard) in the browser.  
**Expected Result:** Ticket detail returns status and SLA status; the list contains only the employee's own tickets; the dashboard lists them.  
**Actual Result:** Detail returned HTTP 200 with `status` and `sla.slaStatus`. Every ticket in the list had the employee's `user_id`. In Chrome and Edge the new ticket appeared in *Support Tickets* with SLA remaining time (B-02).  
**Status:** PASS

### TC-17 – Change Request Submission and Administrator Review

**Related Requirement:** FR-04, NFR-04  
**Preconditions:** Employee and Administrator accounts.  
**Test Steps:** 1) Employee sends `POST /api/change-requests` with title, description, reason, impact_level, risk_level. 2) Administrator lists requests. 3) Administrator approves. 4) Repeat step 1 through the *Create Ticket → Change Request* form in the browser. 5) Check the list page shows title, impact and risk.  
**Expected Result:** 201 with status Pending and a CHG number; the request appears in the admin list; approval sets status Approved and the linked ticket to In Progress; the UI form creates the request; the list page shows the request fields.  
**Actual Result:** API: all steps passed (201 Pending, CHG number, listed, Approved, linked ticket In Progress). UI: the form stays on the page with *"Doğrulama hatası"* (HTTP 400) because it sends `justification / impact / risk` instead of `reason / impact_level / risk_level` (DEF-02). The list page shows "-" for title, impact and risk (DEF-03).  
**Status (8 December 2026):** FAIL (API PASS, UI FAIL – DEF-02, DEF-03)  
**Retest (11 December 2026):** After the frontend fix (commit `21925ef`) the form creates the request in Chrome and Edge (B-03 PASS, new CHG-2004 listed) and the list shows title, justification, impact and risk (B-04 PASS). Postman TC-17 requests passed again. Evidence: [evidence/WP-24/retest-2026-12-11/browser/chrome/](evidence/WP-24/retest-2026-12-11/browser/chrome/).  
**Status:** PASS

### TC-18 – Prevention of Unauthorized Changes

**Related Requirement:** NFR-07, NFR-03  
**Test Steps:** 1) Call `GET /api/tickets` without a token. 2) Call it with a tampered token. 3) Employee tries `PATCH /api/change-requests/{id}/status`. 4) Technician tries to approve a change request. 5) Try to update a Closed ticket.  
**Expected Result:** 401, 401, 403, 403, 409. No record is changed.  
**Actual Result:** 401, 401, 403, 403 and 409 returned as expected. Smoke test also confirmed that another employee cannot view or rate someone else's ticket (403) and that implemented requests cannot be changed again (409).  
**Status:** PASS

### TC-19 – Application-Level Response Time

**Related Requirement:** NFR-02  
**Preconditions:** `seed_perf.sql` loaded (214 tickets).  
**Test Steps:** Measure ticket list, KPI, SLA alerts and change request endpoints with 100 sequential requests and 200 requests from 10 parallel clients.  
**Expected Result:** Every request < 3000 ms, HTTP 200.  
**Actual Result:** Slowest request 53.1 ms (10 clients). Even with 50 parallel clients all requests stayed below 3 s. Details: [Performance_Test_Report.md](Performance_Test_Report.md).  
**Status:** PASS

### TC-20 – Browser Compatibility and Usability Checklist

**Related Requirement:** NFR-01, NFR-06  
**Test Steps:** Run checklist items B-01 to B-11 (Section 8.11) in Chrome, Edge and Firefox at 1366×768.  
**Expected Result:** All items pass in all three browsers.  
**Actual Result:** Chrome 158 and Edge 158 gave identical results: 6 / 11 PASS. Firefox (manual) gave the same results for the checked items (5 / 10 PASS, B-11 not checked). The failures are application defects (DEF-01 to DEF-04), not browser differences; no browser-specific issue was found.  
**Status (8 December 2026):** FAIL (application defects DEF-01 to DEF-04; browser compatibility itself confirmed in Chrome, Edge and Firefox)  
**Retest (11 December 2026):** Chrome 158 and Edge 158: 11 / 11 PASS. The Employee dashboard no longer shows administrator widgets (DEF-05 closed). Firefox 162.0 (12 December 2026, Selenium + geckodriver): 11 / 11 PASS (see Section 8.14).  
**Status:** PASS (Chrome, Edge, Firefox)

### TC-21 – Technician "Uygulandı" Button (Approved → Implemented)

**Related Requirement:** FR-04, FR-11 (Esma's technician implementation buttons)  
**Preconditions:** An Approved change request (seed CHG-2002) and a Technician account.  
**Test Steps:** 1) API: Technician sends `{"status":"Implemented"}`. 2) Send `Failed` to the same request. 3) UI: log in as Technician, open *Change Requests*, check the buttons on CHG-2002, click **Uygulandı**.  
**Expected Result:** API 200, request Implemented, linked ticket Resolved, `completed_at` filled; second change 409. UI shows *Uygulandı* and *Başarısız* only on Approved rows and clicking updates CHG-2002 to Implemented.  
**Actual Result:** API: all expectations met (200 → Implemented, ticket Resolved, completed_at filled, then 409). UI: both buttons are shown only on the Approved row (PASS), but clicking **Uygulandı** shows *"Pending durumundaki talep Implemented durumuna geçirilemez"* and CHG-2002 does not change. The page sends the linked `ticket_id` (3) instead of `change_id` (2), so a different request is targeted (DEF-01). Evidence: [Chrome screenshot](evidence/WP-24/browser/chrome/08-technician-click-implemented.png).  
**Status (8 December 2026):** FAIL (API PASS, UI FAIL – DEF-01)  
**Retest (11 December 2026):** Clicking **Uygulandı** on CHG-2002 changed CHG-2002 to Implemented and its ticket to Resolved; no other request changed (B-06 PASS, U-04 PASS) in Chrome and Edge. Evidence: [evidence/WP-24/retest-2026-12-11/browser/chrome/15-technician-click-implemented-final.png](evidence/WP-24/retest-2026-12-11/browser/chrome/15-technician-click-implemented-final.png).  
**Status:** PASS

### TC-22 – Technician "Başarısız" Button (Approved → Failed)

**Related Requirement:** FR-04, FR-11  
**Test Steps:** 1) API: new request; Technician tries `Failed` before approval; Technician tries to approve; Administrator approves; Technician sends `Failed`. 2) UI: same button flow as TC-21.  
**Expected Result:** 409, 403, 200, then 200 with status Failed and linked ticket Closed.  
**Actual Result:** API: 409, 403, 200, 200 – status Failed, linked ticket Closed. UI: not clicked separately; the *Başarısız* button uses the same handler and the same wrong identifier as *Uygulandı*, so it is blocked by DEF-01.  
**Status (8 December 2026):** FAIL (API PASS, UI blocked by DEF-01)  
**Retest (11 December 2026):** UI clicked separately: Administrator approved CHG-2003, then the Technician clicked **Başarısız**; CHG-2003 became Failed and its ticket Closed, while CHG-2002 stayed Approved (U-02, U-03 PASS) in Chrome and Edge. Evidence: [evidence/WP-24/retest-2026-12-11/browser/chrome/14-technician-click-failed.png](evidence/WP-24/retest-2026-12-11/browser/chrome/14-technician-click-failed.png).  
**Status:** PASS

### TC-23 – SLA Policy Change in SLA_Policies (Sena's change)

**Related Requirement:** FR-05, FR-06  
**Preconditions:** Server reads durations and thresholds from `SLA_Policies` at start-up and every 5 minutes (`slaService.refreshPolicies`).  
**Test Steps:** 1) Change the High policy in the database from 240 to 120 minutes and the warning threshold from 75 % to 50 %. 2) Reload the policies (service check) and restart the server (API check). 3) Create a High ticket. 4) Check status at 60 / 120 minutes and run the SLA worker on a ticket at 60 % elapsed. 5) Restore the original values.  
**Expected Result:** New High deadline uses 120 minutes; status becomes WARNING at 50 %; the worker warns at the new threshold; after restoring, 240 minutes is used again.  
**Actual Result:** `refreshPolicies` loaded 4 policies; High = 120; Monday 09:00 + 120 → 11:00; WARNING at 60 / 120 min; worker set `sla_warning_sent = 1` at 60 %. API: High ticket before the change 240 min (due 2026-12-09 10:00 UTC), after the change 120 min (due 08:00 UTC), after restore 240 min again ([tc23-sla-policy-api.txt](evidence/WP-24/api/tc23-sla-policy-api.txt)).  
**Status:** PASS

### TC-24 – SLA Policy Fallback

**Related Requirement:** FR-05, NFR-04  
**Test Steps:** Run `npm run test:sla`: invalid rows, duplicate rows, empty table and database error.  
**Expected Result:** Only the first valid active row per priority is used; invalid or missing values fall back to defaults (Low 16 h, Medium 8 h, High 4 h, Critical 2 h); on a database error the last loaded values are kept.  
**Actual Result:** All assertions passed (*"TÜM SLA POLİTİKA TESTLERİ GEÇTİ"*).  
**Status:** PASS

### TC-25 – Modular Structure Inspection

**Related Requirement:** NFR-05  
**Method:** Inspection (IEEE 1012 static V&V activity).  
**Checks:** 1) Layering `routes → controllers → models → config/db.js` is used for all six modules (auth, tickets, change requests, feedback, KPI, SLA). 2) No SQL query in routes or controllers (search for `pool.query` / `conn.query` returned no result). 3) SLA logic is isolated in `services/slaService.js` and reused by controllers and the worker. 4) SLA durations are configurable through `SLA_Policies` without code change (TC-23).  
**Actual Result:** All four checks met.  
**Status:** PASS

### 8.11 Browser Checklist (NFR-01, NFR-06)

Automated with Playwright ([browser-check.js](evidence/WP-24/scripts/browser-check.js)) on a fresh seed database, viewport 1366×768. Screenshots: [Chrome](evidence/WP-24/browser/chrome/), [Edge](evidence/WP-24/browser/msedge/).

| ID | Check | Chrome 158.0.8127.88 | Edge 158.0.4370.61 | Firefox (Windows, manual) |
|---|---|---|---|---|
| B-01 | Login page opens; Employee logs in and is redirected to Home | PASS | PASS | PASS |
| B-02 | Create Incident form submits; ticket appears in My Tickets | PASS | PASS | PASS |
| B-03 | Create Change Request form submits | FAIL (DEF-02) | FAIL (DEF-02) | FAIL (DEF-02) |
| B-04 | Change request list shows title, impact and risk | FAIL (DEF-03) | FAIL (DEF-03) | FAIL (DEF-03) |
| B-05 | Technician sees *Uygulandı* and *Başarısız* only on Approved requests | PASS | PASS | PASS |
| B-06 | Clicking *Uygulandı* sets the selected request to Implemented | FAIL (DEF-01) | FAIL (DEF-01) | FAIL (DEF-01) |
| B-07 | Administrator clicking *Onayla* sets the selected request to Approved | FAIL (DEF-01) | FAIL (DEF-01) | FAIL (DEF-01)* |
| B-08 | Administrator dashboard loads KPI cards and SLA table | PASS | PASS | PASS |
| B-09 | CSAT results page (Administrator) loads | FAIL (DEF-04) | FAIL (DEF-04) | FAIL (DEF-04) |
| B-10 | CSAT survey page opens with the form | PASS | PASS | PASS |
| B-11 | No uncaught JavaScript exception | PASS | PASS | Not checked |
| | **Total** | **6 / 11** | **6 / 11** | **5 / 10** (B-11 not checked) |

**Firefox (manual run by Buse Baydilli, 8 December 2026):** Executed manually on Windows against the tester's local `helpdesk_db`; screenshots in [browser/firefox/](evidence/WP-24/browser/firefox/). Results match Chrome and Edge: the same items pass and the same application defects fail. \*B-07: the local database had no Pending change request, so the Administrator clicked *Uygulandı* on an Approved request instead of *Onayla*; the same handler and identifier defect (DEF-01) was observed. B-11 (browser console) was not checked in the manual run.

**Usability observation (NFR-01):** For an Employee, the dashboard shows empty KPI cards ("-") and the message *"Bu işlem için yetkiniz yok"* in the SLA alerts table, because the page calls administrator/technician endpoints for every role (DEF-05, [screenshot](evidence/WP-24/browser/chrome/04-dashboard-after-incident.png)).

### 8.12 Defects Found in WP-24

| ID | Severity | Summary | Found by | Location | Status (11.12.2026) |
|---|---|---|---|---|---|
| DEF-01 | High | Change request action buttons (Onayla, Reddet, Uygulandı, Başarısız) send `ticket_id` instead of `change_id`, so the wrong request is updated or 404/409 is returned | TC-21, TC-22, B-06, B-07 | `frontend/change-requests.html` – `item.cr_id ?? item.id ?? item.ticket_id` | Closed – fixed in `21925ef`, verified by retest |
| DEF-02 | High | Change request form sends `justification`, `impact`, `risk`; API requires `reason`, `impact_level`, `risk_level` → HTTP 400, request cannot be created from the UI | TC-17, B-03 | `frontend/create-ticket.html` – `crPayload` | Closed – fixed in `21925ef`, verified by retest |
| DEF-03 | Medium | Change request list shows "-" for title, impact and risk (reads `title`, `impact`, `risk`, `justification` instead of `change_title`, `impact_level`, `risk_level`, `reason`) | TC-17, B-04 | `frontend/change-requests.html` | Closed – fixed in `21925ef`, verified by retest |
| DEF-04 | Medium | CSAT results page shows *"getFeedbackResultsAPI is not defined"*; the function was removed from `api.js` | B-09 | `frontend/js/api.js` (commit `7b979f0`) | Closed – fixed in `6b9437d`, verified by retest |
| DEF-05 | Low | Employee dashboard shows empty KPI cards and an authorization message in the SLA table | TC-20 observation | `frontend/dashboard.html` | Closed – fixed in `6b9437d`, verified by retest |

DEF-01 to DEF-04 were introduced by the frontend update of 8 December 2026 (commits `08d5d52`, `7b979f0`); the earlier version used `change_id`, `change_title`, `impact_level` and `risk_level`. They are reported to the frontend owner; no application code was changed as part of this test work.

### 8.13 New Test Case Summary

| Test ID | Description | Requirement(s) | Status |
|---|---|---|---|
| TC-16 | Employee views own tickets and status | FR-02 | PASS |
| TC-17 | Change request submission and review | FR-04, NFR-04 | PASS (retest 11.12.2026) |
| TC-18 | Prevention of unauthorized changes | NFR-07, NFR-03 | PASS |
| TC-19 | Application-level response time | NFR-02 | PASS |
| TC-20 | Browser compatibility and usability checklist | NFR-01, NFR-06 | PASS – Chrome, Edge, Firefox (retest) |
| TC-21 | Technician "Uygulandı" button | FR-04, FR-11 | PASS (retest 11.12.2026) |
| TC-22 | Technician "Başarısız" button | FR-04, FR-11 | PASS (retest 11.12.2026) |
| TC-23 | SLA policy change from SLA_Policies | FR-05, FR-06 | PASS |
| TC-24 | SLA policy fallback | FR-05, NFR-04 | PASS |
| TC-25 | Modular structure inspection | NFR-05 | PASS |

---

### 8.14 Retest After Defect Fixes (11 December 2026)

**Code version:** `main`, commit `a525757` (includes Senanur Aydın's frontend fixes `21925ef` and `6b9437d`).  
**Environment:** same as Section 7 (fresh `helpdesk_db` from `schema.sql` + `seed.sql`, MariaDB 10.11, Node.js v22). Chrome 158.0.8127.88 and Edge 158.0.4370.61 via Playwright. Firefox 162.0 via Selenium + geckodriver (12 December 2026).

| Check | Executed | Result | Evidence |
|---|---|---|---|
| Newman – Postman collection | 43 requests / 80 assertions | 80 PASS, 0 FAIL | [newman-run.txt](evidence/WP-24/retest-2026-12-11/api/newman-run.txt) |
| `regression-db-checks.js` | 26 | 26 PASS, 0 FAIL | [regression-db-checks.txt](evidence/WP-24/retest-2026-12-11/api/regression-db-checks.txt) |
| `npm run test:smoke` | 57 | 57 PASS, 0 FAIL | [smoke-test.txt](evidence/WP-24/retest-2026-12-11/api/smoke-test.txt) |
| `npm run test:sla` | 1 script | PASS | [test-sla-policies.txt](evidence/WP-24/retest-2026-12-11/api/test-sla-policies.txt) |
| `npm run test:csat-validation` (new, added by the team) | 1 script | PASS | [test-csat-validation.txt](evidence/WP-24/retest-2026-12-11/api/test-csat-validation.txt) |
| `browser-check.js` – Chrome | B-01 to B-11 | 11 / 11 PASS | [chrome/results.json](evidence/WP-24/retest-2026-12-11/browser/chrome/results.json) |
| `browser-check.js` – Edge | B-01 to B-11 | 11 / 11 PASS | [msedge/results.json](evidence/WP-24/retest-2026-12-11/browser/msedge/results.json) |
| `ui-cr-actions-check.js` – Chrome (Reddet, Onayla, Başarısız, Uygulandı with database check) | 5 | 5 PASS | [chrome/ui-cr-actions-results.json](evidence/WP-24/retest-2026-12-11/browser/chrome/ui-cr-actions-results.json) |
| `ui-cr-actions-check.js` – Edge | 5 | 5 PASS | [msedge/ui-cr-actions-results.json](evidence/WP-24/retest-2026-12-11/browser/msedge/ui-cr-actions-results.json) |
| `browser-check-firefox.py checklist` – Firefox 162.0 (12.12.2026) | B-01 to B-11 | 11 / 11 PASS | [firefox/results.json](evidence/WP-24/retest-2026-12-11/browser/firefox/results.json) |
| `browser-check-firefox.py actions` – Firefox 162.0 (12.12.2026) | 5 | 5 PASS | [firefox/ui-cr-actions-results.json](evidence/WP-24/retest-2026-12-11/browser/firefox/ui-cr-actions-results.json) |

Retested items:

| Item | Chrome | Edge | Firefox |
|---|---|---|---|
| B-03 Change request form submits | PASS | PASS | PASS |
| B-04 List shows title, impact, risk | PASS | PASS | PASS |
| B-06 *Uygulandı* updates the selected request | PASS | PASS | PASS |
| B-07 *Onayla* updates the selected request | PASS | PASS | PASS |
| B-09 CSAT results page loads | PASS | PASS | PASS |
| TC-17 / TC-21 / TC-22 (UI and API) | PASS | PASS | PASS |

**Firefox note:** Playwright needs its own patched Firefox build, which could not be downloaded in the test environment. The Firefox run therefore used Mozilla Firefox 162.0 (Linux, headless, 1366×768) driven by Selenium 4.55 + geckodriver 0.37.1 with the script `scripts/browser-check-firefox.py`. It performs the same steps and pass rules as `browser-check.js` and `ui-cr-actions-check.js`, on a freshly seeded database for each of the two runs. JavaScript errors were captured through WebDriver BiDi (0 errors).

**Result:** DEF-01 to DEF-05 are closed in Chrome, Edge and Firefox. No new defect was found.

---

## 9. Conclusion

The IEEE 1012 test activities for WP-08 have been completed and documented. TC-01 to TC-15 passed their recorded verification activities. TC-13 was initially verified at model level and was subsequently confirmed through the administrator KPI API, which returned average_csat = 5 with HTTP 200. TC-14 was also successfully verified through the KPI API, returning the latest ticket statistics, SLA compliance, MTTR, FCR and CSAT metrics. TC-01 was verified through API and database checks, while TC-03 and TC-04 were verified through automated SLA service-level tests. The supplementary backend smoke tests passed all 26 checks. The SLA warning and escalation verification also passed.

Supplementary database verification was completed within the scope described in Section 6.2. Index usage, seed record counts, SLA data consistency, environment separation and backup exports were checked. SQL execution times were recorded, but full application-level performance and reliability verification remain outstanding. NFR-02 and NFR-04 were therefore recorded as Partially Verified at that stage; their final status is given below and in RTM_Updated.md. The original 15 test case results and 26 smoke test results remain unchanged.

**Final status (WP-24, 8 December 2026):** TC-01 to TC-15 were re-executed on the latest code and all 15 passed again. Of the ten new test cases, six passed (TC-16, TC-18, TC-19, TC-23, TC-24, TC-25) and four failed only because of user interface defects (TC-17, TC-20, TC-21, TC-22); the related API behaviour passed in all four. In total 21 of 25 test cases passed. The open defects DEF-01 to DEF-05 are tracked in [Test_Summary_Report.md](Test_Summary_Report.md).

**Retest status (11 December 2026):** After the frontend fixes, TC-17, TC-20, TC-21 and TC-22 passed in Chrome and Edge. All 25 test cases now pass; DEF-01 to DEF-05 are closed. Firefox 162.0 was checked on 12 December 2026: 11 / 11 and 5 / 5 PASS (Section 8.14).

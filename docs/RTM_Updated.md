
# Requirements Traceability Matrix (RTM) - Updated

**Project Name:** ISO 9001 Compliant IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Project Group:** Zero Warnings  
**Prepared by:** Buse Baydilli  
**Work Package:** WP-08, WP-24 (final RTM)  
**Reference Standards:** IEEE 29148, IEEE 1012

---

## 1. Purpose

This document establishes the relationship between the functional and non-functional requirements defined in the Software Requirements Specification (SRS) and the verification test cases prepared for the SDS-07 project.

The matrix helps ensure that the requirements are linked to appropriate test cases and that test coverage can be tracked throughout the verification and validation process.

The test execution results are recorded in this matrix. Completed, partially verified and not-run test cases are identified separately.

---

## 2. Requirement Traceability Matrix

**Final status: 11 December 2026 (WP-24 retest after frontend fixes `21925ef`, `6b9437d`; code `main` `a525757`).** Not Covered requirements: **0 of 20** (previously 6).

| Requirement ID | Requirement Description | Test Case ID | Verification Method | Test Status |
|---|---|---|---|---|
| FR-01 | Employees can create IT support tickets. | TC-01, TC-16 | Ticket creation through API and browser form (B-02), SLA assignment check | PASS |
| FR-02 | Employees can view submitted tickets and their current status. | TC-16 | Own-ticket detail and list through API; *My Tickets* page in Chrome and Edge | PASS |
| FR-03 | Technicians can view assigned tickets and update their status. | TC-08, TC-15 | Technician authorization and ticket status update check | PASS |
| FR-04 | Users can submit IT change requests for administrative review. | TC-17, TC-21, TC-22 | API flow Pending → Approved/Rejected → Implemented/Failed passed; retest 11.12.2026: browser form (B-03), list (B-04) and Onayla / Reddet / Uygulandı / Başarısız buttons (B-06, B-07, U-01..U-04) passed in Chrome and Edge (11.12) and Firefox 162 (12.12) | PASS – DEF-01, DEF-02, DEF-03 closed |
| FR-05 | The system assigns SLA deadlines according to ticket priority. | TC-01, TC-02, TC-03, TC-04, TC-23, TC-24 | SLA deadline and business-hour calculation; deadlines follow SLA_Policies changes; fallback to defaults | PASS |
| FR-06 | The system displays a warning when the defined SLA threshold is reached. | TC-05, TC-23 | Real SLA worker at 75 % and at a changed 50 % threshold | PASS |
| FR-07 | The system escalates overdue tickets. | TC-06 | Real SLA worker: level 2 at 100 %, level 3 at 150 % | PASS |
| FR-08 | Employees can submit satisfaction ratings after ticket resolution. | TC-11, TC-12 | Valid feedback submission and invalid rating validation | PASS |
| FR-09 | The system calculates and displays customer satisfaction (CSAT). | TC-13 | Administrator KPI API verification of average CSAT; CSAT results page (B-09) in Chrome and Edge | PASS (DEF-04 closed in retest 11.12.2026) |
| FR-10 | The system provides KPI reports and service performance information. | TC-14, TC-19 | KPI API content and response time; dashboard KPI cards (B-08) | PASS |
| FR-11 | Important user activities and ticket status changes are recorded in the audit log. | TC-10, TC-21, TC-22 | Audit_Logs check for ticket, feedback and change request actions | PASS |
| FR-12 | Administrators can monitor ticket management and service performance. | TC-09 | Administrator access and monitoring check | PASS |
| NFR-01 | The system provides a simple and understandable user interface. | TC-20 | Browser checklist B-01 to B-11 with screenshots (Chrome, Edge, Firefox); retest 11.12.2026: 11 / 11 PASS in Chrome and Edge, Employee dashboard no longer shows administrator widgets | PASS – DEF-05 closed |
| NFR-02 | Normal operations should respond within 3 seconds under expected usage. | TC-19, TC-14 | Application-level measurement with seed_perf.sql (214 tickets): slowest request 53 ms with 10 parallel clients ([Performance_Test_Report.md](Performance_Test_Report.md)) | PASS |
| NFR-03 | Access to system functions is restricted according to user roles. | TC-07, TC-08, TC-09, TC-18 | Role-based access control verification | PASS |
| NFR-04 | Ticket and change request records should be accurate and reliable. | TC-17, TC-21, TC-22, TC-24, DB-TC-05 | Change request and linked ticket statuses updated together in one transaction; SLA data consistency (0 mismatches); policy fallback | PASS |
| NFR-05 | The system should have a modular and maintainable structure. | TC-25 | Inspection of layered architecture and configuration | PASS |
| NFR-06 | The system should be compatible with modern web browsers. | TC-20 | Same checklist in Chrome 158, Edge 158 (automated) and Firefox (manual 8.12; Firefox 162 automated 12.12) gave the same results; no browser-specific failure | PASS |
| NFR-07 | Unauthorized changes to stored records should be prevented. | TC-18 | Missing/tampered token, wrong role, closed-record update attempts | PASS |
| NFR-08 | Important activities should be recorded for monitoring and auditing. | TC-10 | Audit log verification | PASS |

**Status count (11 December 2026):** PASS 20 · FAIL 0 · Partially Verified 0 · Not Covered 0. Open defects: 0 (DEF-01 to DEF-05 closed).  
Source: this table; retest evidence in [evidence/WP-24/retest-2026-12-11/](evidence/WP-24/retest-2026-12-11/).

*Previous count (8 December 2026): PASS 18 · FAIL 1 (FR-04, UI only) · Partially Verified 1 (NFR-01).*

### Remaining items and justification

| Requirement | Status on 8 December 2026 | Result of retest on 11 December 2026 |
|---|---|---|
| FR-04 | FAIL (UI): change request could not be created in the browser (DEF-02), action buttons targeted the wrong record (DEF-01), list fields empty (DEF-03). | Fixed in `21925ef`. TC-17, TC-21, TC-22 and B-03, B-04, B-06, B-07 passed in Chrome and Edge → **PASS**. |
| NFR-01 | Partially Verified: Employees saw empty KPI cards and an authorization message (DEF-05). | Fixed in `6b9437d`. B-01 to B-11 passed in Chrome and Edge → **PASS**. |
| NFR-06 | PASS (8.12, Firefox manual run). | Firefox 162.0 re-check on 12.12.2026: B-01..B-11 11 / 11 and U-00..U-04 5 / 5 PASS → **PASS** confirmed. |

---

## 3. Test Case to Requirement Mapping

| Test Case ID | Test Case Description | Related Requirement(s) | Execution Status |
|---|---|---|---|
| TC-01 | SLA resolution deadline calculation during ticket creation | FR-01, FR-05 | PASS |
| TC-02 | SLA duration according to ticket priority | FR-05 | PASS |
| TC-03 | SLA countdown during non-business hours | FR-05 | PASS |
| TC-04 | SLA countdown during business hours | FR-05 | PASS |
| TC-05 | SLA warning at the defined threshold | FR-06 | PASS |
| TC-06 | SLA escalation after deadline | FR-07 | PASS |
| TC-07 | Employee role authorization | NFR-03 | PASS |
| TC-08 | Technician ticket management authorization | FR-03, NFR-03 | PASS |
| TC-09 | Administrator access and monitoring | FR-12, NFR-03 | PASS |
| TC-10 | Audit log recording | FR-11, NFR-08 | PASS |
| TC-11 | Successful CSAT feedback submission | FR-08 | PASS |
| TC-12 | Invalid CSAT rating validation | FR-08 | PASS |
| TC-13 | Average CSAT calculation through KPI API | FR-09 | PASS |
| TC-14 | Administrator KPI report API | FR-10 | PASS |
| TC-15 | Technician ticket status update | FR-03, NFR-03 | PASS |
| TC-16 | Employee views own tickets and status | FR-01, FR-02 | PASS |
| TC-17 | Change request submission and review | FR-04, NFR-04 | PASS (retest 11.12.2026) |
| TC-18 | Prevention of unauthorized changes | NFR-03, NFR-07 | PASS |
| TC-19 | Application-level response time | NFR-02, FR-10 | PASS |
| TC-20 | Browser compatibility and usability checklist | NFR-01, NFR-06 | PASS – Chrome, Edge (retest 11.12.2026), Firefox (12.12.2026) |
| TC-21 | Technician "Uygulandı" button | FR-04, FR-11, NFR-04 | PASS (retest 11.12.2026) |
| TC-22 | Technician "Başarısız" button | FR-04, FR-11, NFR-04 | PASS (retest 11.12.2026) |
| TC-23 | SLA policy change from SLA_Policies | FR-05, FR-06 | PASS |
| TC-24 | SLA policy fallback | FR-05, NFR-04 | PASS |
| TC-25 | Modular structure inspection | NFR-05 | PASS |
---

## 4. SLA Verification References

The following names are based on the SLA service information shared by the development team. They are included to maintain consistency between the test documentation and the backend implementation.

### 4.1 SLA Configuration

- `SLA_POLICIES`
- `BUSINESS_HOURS`
- `WARNING_THRESHOLD`
- `ESCALATION_THRESHOLD`

### 4.2 SLA Functions

- `validateDate()`
- `isWorkingDay()`
- `moveToBusinessHours()`
- `calculateBusinessMinutes()`
- `addBusinessMinutes()`
- `calculateSlaDeadline()`
- `getSlaStatus()`

### 4.3 Ticket Data Fields

- `id`
- `priority`
- `createdAt`
- `resolvedAt`

### 4.4 SLA Result Fields

- `ticketId`
- `priority`
- `timeZone`
- `slaDeadline`
- `totalMinutes`
- `elapsedMinutes`
- `remainingMinutes`
- `percentageElapsed`
- `slaStatus`
- `warning`
- `escalated`

### 4.5 SLA Status Values

- `ON_TRACK`
- `WARNING`
- `ESCALATED`

**Related implementation files:**
- `backend/src/services/slaService.js`
- `backend/src/config/slaPolicies.js`

**Integration verification:** The SLA service and policy configuration were inspected and exercised. Priority-based deadline calculations, warning and escalation thresholds, and the SLA worker were verified using test scripts and a dedicated test ticket.

---

## 5. Coverage Summary

**Retest summary (11 December 2026):** After the frontend fixes, TC-17, TC-20, TC-21 and TC-22 passed in Chrome and Edge. Total: **25 PASS, 0 FAIL** (TC-01 to TC-25). Firefox 162.0 re-check (12.12.2026): 11 / 11 and 5 / 5 PASS. Source: [Test_Cases_IEEE1012.md, Section 8.14](Test_Cases_IEEE1012.md).

**Summary of 8 December 2026 (WP-24):** 25 test cases (TC-01 to TC-25). TC-01 to TC-15 were re-executed on the latest code: 15 PASS. New TC-16 to TC-25: 6 PASS, 4 FAIL (user interface defects only). Total: **21 PASS, 4 FAIL**. Every requirement is now linked to at least one executed test case (Not Covered = 0). Details: [Test_Summary_Report.md](Test_Summary_Report.md).

*The text below is the WP-08 summary and is kept for history.*

The current test set contains 15 test cases (TC-01 to TC-15).

The test cases cover the following requirement areas:

- Ticket creation and SLA deadline assignment
- SLA policies based on ticket priority
- Business-hour-aware SLA countdown
- SLA warning and escalation behavior
- Role-based access control
- Technician ticket management
- Administrator monitoring and KPI reporting
- Customer satisfaction feedback submission and average CSAT calculation
- Audit log recording

**Execution Summary:**
- Total test cases: 15
- Passed: 15
- Failed: 0
- Partially verified: 0

All 15 test cases passed their recorded verification activities. TC-13 was initially verified at model level and subsequently confirmed through the administrator KPI API. FR-09 is therefore marked as PASS.

Requirements marked as "Not Covered" remain outside the completed test scope and require additional test scenarios.
## 6. Supplementary Backend Smoke Test Execution

**Execution Date:** 18 November 2026  
**Test Environment:** Express.js REST API and MySQL  
**Execution Command:** `npm.cmd --prefix .\backend run test:smoke`  
**Test Script:** `backend/scripts/smoke-test.js`

The supplementary backend smoke test was executed successfully.

### 6.1 Supplementary SLA Worker Verification

**Execution Date:** 21 November 2026  
**Test Ticket:** INC-1028 (ticket_id: 5)  
**Priority:** High

The test ticket creation time was adjusted to a business-hour timestamp in the test database. The SLA worker function `checkOpenTickets()` was executed.

| Verification | Actual Result | Status |
|---|---|---|
| SLA warning flag | sla_warning_sent = 1 | PASS |
| Escalation flag | is_escalated = 1 | PASS |
| Escalation level | escalation_level = 3 | PASS |
| Warning audit record | SLA_WARNING_75_PERCENT | PASS |
| Escalation audit record | SLA_ESCALATED_LEVEL_3 | PASS |

The worker recorded 225% elapsed SLA time for the test ticket. Both warning and escalation actions were written to the Audit_Logs table.

**Result:** Real SLA warning and escalation worker behavior was successfully verified using a dedicated test ticket.


**Execution Summary:**
- Total checks: 26
- Passed: 26
- Failed: 0

**Verified areas:**
- Employee, Technician, and Administrator login
- Invalid password and unauthorized access
- Ticket creation and validation
- Employee and Technician ticket access
- Ticket details and ownership restrictions
- Role-based ticket status updates
- Ticket assignment and response timestamps
- Ticket resolution and closure
- KPI report access and role restrictions

**Result:** All 26 supplementary smoke test checks passed.

**Note:** These smoke tests provide additional implementation-level verification evidence. They do not replace the individual execution of TC-01 to TC-15. Individual test case results are tracked in the mapping above. TC-01, TC-03, and TC-04 passed their targeted verification activities. TC-01 was verified through API and database checks. TC-03 and TC-04 were verified through automated SLA service-level tests.
---

## 6.2 CSAT and KPI API Verification

**Execution Date:** 30 November 2026

**Test Environment:**
- Backend: Express.js REST API
- Database: MySQL (`helpdesk_db`)
- Test Tool: Postman
- Endpoint: `GET /api/kpi`
- User Role: Administrator

The administrator accessed the KPI endpoint successfully. The API returned HTTP 200 and the following results:

| KPI Metric | Actual Result |
|---|---:|
| Total Tickets | 9 |
| Open Tickets | 4 |
| Resolved Tickets | 5 |
| Resolved This Month | 5 |
| SLA Compliance | 55.56% |
| MTTR (Minutes) | 0 |
| MTTR (Hours) | 0 |
| First Contact Resolution (FCR) | 100% |
| Total Feedback | 1 |
| Average CSAT | 5 |

**API Response Timestamp:** 2026-11-30 18:26:02 UTC

**Verification Results:**
- TC-13: PASS – Average CSAT was returned through the KPI API (`average_csat = 5`).
- TC-14: PASS – Administrator KPI report was returned successfully with HTTP 200.
- FR-09: PASS – Average customer satisfaction calculation and API response were verified.
- FR-10: PASS – KPI reporting endpoint and service performance metrics were verified.

**Result:** The administrator KPI endpoint successfully returned ticket statistics, SLA compliance, MTTR, FCR and CSAT information.
### 6.2.1 Latest KPI API Performance Check

**Execution Date:** 1 December 2026

**Test Tool:** Postman

**Endpoint:** `GET /api/kpi`

**User Role:** Administrator

**HTTP Status:** 200 OK

**Response Time:** 36 ms

| KPI Metric | Actual Result |
|---|---:|
| Total Tickets | 210 |
| Open Tickets | 65 |
| Resolved Tickets | 145 |
| Resolved This Month | 32 |
| SLA Compliance | 69.05% |
| MTTR (Minutes) | 25.51 |
| MTTR (Hours) | 0.43 |
| First Contact Resolution (FCR) | 80% |
| Total Feedback | 0 |
| Average CSAT | null |

**API Response Timestamp:** 2026-12-01 08:31:35 UTC

**Result:** The administrator KPI endpoint returned HTTP 200 successfully. The observed response time was 36 ms, below the 3-second response time target. Average CSAT was null because no feedback records were available in this test dataset.


---

### 6.3 Supplementary Database Performance and Consistency Verification

**Execution Date:** 5 December 2026

**Test Environment:**

- Database: MySQL / InnoDB
- Main Database: helpdesk_db
- Test Database: helpdesk_test_db
- Test Tool: MySQL Workbench
- Initial Tickets: 4
- Synthetic Performance Tickets: 210
- Total Test Tickets: 214


#### 6.3.1 Database Performance Verification

Five performance indexes were verified using EXPLAIN.
SQL execution times were measured again using EXPLAIN ANALYZE
after correcting the performance seed script.

| Verification | Index | Execution Time (ms) | Actual Output Rows | Status |
|---|---|---:|---:|---|
| User ticket retrieval | idx_tickets_user_id | 0.312 | 143 | PASS |
| Assigned ticket retrieval | idx_tickets_assigned_to | 0.174 | 108 | PASS |
| Date-based ticket filtering | idx_tickets_created_at | 0.024 | 0 | PASS |
| Audit record retrieval | idx_audit_logs_entity | 0.244 | 0 | PASS |
| CSAT aggregation | idx_feedback_submitted_rating | 0.212 | 1 | PASS |

All five SQL queries were executed successfully.

The CSAT aggregate returned one output row despite having
no matching feedback records.

All measured query plan execution times were below one
millisecond under the tested database conditions.

### Supplementary Database Test Summary

| Test Category | Executed | Passed | Failed |
|---|---:|---:|---:|
| Reference SQL Queries | 7 | 7 | 0 |
| EXPLAIN Index Verification | 5 | 5 | 0 |
| EXPLAIN ANALYZE Measurements | 5 | 5 | 0 |
| Total | 17 | 17 | 0 |

All 17 database checks were completed successfully
within their defined test scope.

Test screenshots and detailed results are available in:

[Database Test Evidence](evidence/Database_Tests/README.md)

These measurements provide supporting evidence for NFR-02.
They do not replace application-level performance testing.


#### 6.3.2 Database Data Consistency Verification

| Verification | Expected Result | Actual Result | Status |
|---|---:|---:|---|
| Database table count | 6 | 6 | PASS |
| Initial user count | 3 | 3 | PASS |
| Initial SLA policy count | 4 | 4 | PASS |
| Initial ticket count | 4 | 4 | PASS |
| Initial change request count | 3 | 3 | PASS |
| Synthetic performance tickets | 210 | 210 | PASS |
| Total test tickets | 214 | 214 | PASS |
| Duplicate performance records | 0 | 0 | PASS |
| SLA priority and deadline mismatches | 0 | 0 | PASS |

The performance seed script was updated to calculate response and resolution deadlines using the corresponding SLA policy values.

The updated script was executed successfully in the separate test database.

SLA consistency verification returned zero mismatched records.

These checks provide supporting evidence for NFR-04 and database-level SLA data consistency.

#### 6.3.3 Database Backup and Environment Separation

| Verification | Actual Result | Status |
|---|---|---|
| Separate test database | helpdesk_test_db created | PASS |
| Backup before cleanup | Export completed successfully | PASS |
| Synthetic records removed from main database | 210 records deleted | PASS |
| Remaining normal tickets | 4 records | PASS |
| Remaining synthetic records in main database | 0 records | PASS |
| Backup after cleanup | Export completed successfully | PASS |

Performance records are maintained separately from the main development and demonstration database.


#### 6.3.4 Verification Limitations

- SQL execution times were measured locally.
- Performance measurements were repeated after the final SLA seed update.
- Audit_Logs and Customer_Feedback were not tested with populated load datasets.
- The date-based ticket query returned no matching records within the selected time interval.
- The CSAT aggregate returned one result row with no matching feedback records.
- No controlled execution-time comparison between indexed and non-indexed queries was performed.
- Performance measurements represent individual query executions.
- Concurrent user and application-level load tests were not performed.
- SLA consistency checks use calendar minutes rather than application-level business-hour calculations.
- SQL execution times do not represent complete API or application response times.
- Parameterized INSERT and UPDATE reference templates were not executed as standalone SQL tests.
- Backup restoration was not tested.
- NFR-02 requires additional application-level load testing.
- NFR-04 requires additional reliability and validation scenarios.
- These supplementary database checks do not change the original TC-01 to TC-15 execution results.

**Related Requirements:**

- NFR-02: Partially Verified
- NFR-04: Partially Verified


**Supporting Documentation:**

- [Database Performance Notes](DB_Performance_Notes.md)
- [Database Setup Guide](DB_Setup_Guide.md)
- [Database Design](database_design.md)
- [Database Test Evidence](evidence/Database_Tests/README.md)


## 7. Conclusion

The supplementary backend smoke test was executed successfully, with 26 passed checks and no failures. The completed test results are recorded in the traceability matrix. TC-01, TC-03, and TC-04 passed their targeted SLA verification activities. FR-09 was successfully verified through the administrator KPI API, which returned the average CSAT value. Requirements marked as Not Covered remain outside the completed test scope.

Supplementary database verification was completed using MySQL Workbench. Five performance indexes were verified, SQL execution times were measured, and 210 synthetic performance records were validated with zero SLA priority or deadline mismatches. NFR-02 and NFR-04 are marked as Partially Verified based on the available database-level evidence. Additional application-level performance and reliability testing is required for full verification.

**Final RTM conclusion (WP-24):** All 20 requirements are traced to executed test cases; the number of Not Covered requirements was reduced from 6 to 0. NFR-02 moved from Partially Verified to PASS based on application-level performance measurement, and NFR-04 moved to PASS based on the change request / ticket consistency checks. NFR-06 is PASS after the Firefox run showed the same results as Chrome and Edge. After the retest of 11 December 2026, FR-04 and NFR-01 are PASS as well (DEF-01 to DEF-05 closed), so all 20 requirements are PASS. The fixed screens were also re-checked in Firefox 162.0 on 12 December 2026 (all PASS).

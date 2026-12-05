
# Database Test Evidence - Sprint 4

## 1. Project Information

- Project: ISO 9001 IT Service Desk and Process Tracking System
- Project Code: SDS-07
- Team: Zero Warnings
- Test Date: 05.12.2026
- Database Management System: MySQL
- Testing Tool: MySQL Workbench
- Test Database: helpdesk_test_db

## 2. Test Environment

- Database tables: 6
- Initial tickets: 4
- Synthetic performance tickets: 210
- Total test tickets: 214

All reference SELECT queries and performance tests were executed in the separate test database.

## 3. Reference SQL Query Test Results

| Test | Actual Result | Status | Evidence |
|---|---|---|---|
| CSAT Average | 0 feedback, NULL average | PASS | [Screenshot](DB_Test_01_CSAT.png) |
| MTTR | 90.00 minutes | PASS | [Screenshot](DB_Test_02_MTTR.png) |
| SLA Compliance | 145/210 - 69.05% | PASS | [Screenshot](DB_Test_03_SLA_Compliance.png) |
| Change Requests | 3 records | PASS | [Screenshot](DB_Test_04_Change_Requests.png) |
| FCR Indicator | 116/145 - 80.00% | PASS | [Screenshot](DB_Test_05_FCR.png) |
| Active SLA Policy | High, 60/240 minutes, 75/100% | PASS | [Screenshot](DB_Test_06_Active_SLA_Policy.png) |
| Assigned SLA Details | High, Incident, correct SLA values | PASS | [Screenshot](DB_Test_07_Assigned_SLA_Details.png) |

## 4. Index Verification - EXPLAIN

Five performance indexes were verified using MySQL EXPLAIN.

| Test | Index Used | Access Type | Estimated Rows | Status | Evidence |
|---|---|---|---|---|---|
| Ticket User ID | idx_tickets_user_id | ref | 143 | PASS | [Screenshot](DB_Test_08_Index_User_ID.png) |
| Ticket Assigned To | idx_tickets_assigned_to | ref | 108 | PASS | [Screenshot](DB_Test_09_Index_Assigned_To.png) |
| Ticket Creation Date | idx_tickets_created_at | range | 1 | PASS | [Screenshot](DB_Test_10_Index_Created_At.png) |
| Audit Log Entity | idx_audit_logs_entity | ref | 1 | PASS | [Screenshot](DB_Test_11_Index_Audit_Logs.png) |
| Customer Feedback | idx_feedback_submitted_rating | index | 1 | PASS | [Screenshot](DB_Test_12_Index_Customer_Feedback.png) |

All five expected indexes were selected by the MySQL query optimizer under the tested conditions.

Estimated rows represent optimizer estimates rather than actual returned records.

## 5. Performance Measurements - EXPLAIN ANALYZE

SQL execution measurements were repeated after correcting the performance seed script.

| Test | Actual Time (ms) | Actual Output Rows | Execution Method | Status | Evidence |
|---|---|---|---|---|---|
| Ticket User ID | 0.071 - 0.312 | 143 | Index lookup | PASS | [Screenshot](DB_Test_13_Analyze_User_ID.png) |
| Ticket Assigned To | 0.0258 - 0.174 | 108 | Index lookup | PASS | [Screenshot](DB_Test_14_Analyze_Assigned_To.png) |
| Ticket Creation Date | 0.024 - 0.024 | 0 | Index range scan | PASS | [Screenshot](DB_Test_15_Analyze_Created_At.png) |
| Audit Log Entity | 0.244 - 0.244 | 0 | Index lookup | PASS | [Screenshot](DB_Test_16_Analyze_Audit_Logs.png) |
| Customer Feedback | 0.212 - 0.212 | 1 | Aggregate with covering index scan | PASS | [Screenshot](DB_Test_17_Analyze_Customer_Feedback.png) |

The Customer Feedback query returned one aggregate result row, although no feedback records matched the filter.

The creation date query returned zero records because no tickets matched the selected one-hour interval at the time of execution.

All measured execution times were below one millisecond under the tested database conditions.

These measurements represent database execution operations and do not represent complete application response times.

## 6. Supplementary Database Verification

- Five performance indexes verified using EXPLAIN.
- SQL execution times measured using EXPLAIN ANALYZE.
- 210 synthetic performance tickets generated successfully.
- Zero SLA priority or deadline mismatches detected in synthetic tickets.
- Main and test databases separated.
- Database backup and cleanup completed.
- Performance seed script updated to use the test database.
- Synthetic SLA deadlines aligned with the corresponding SLA policies.

## 7. Test Summary

| Test Category | Executed | Passed |
|---|---:|---:|
| Reference SQL Queries | 7 | 7 |
| Index Verification | 5 | 5 |
| EXPLAIN ANALYZE Measurements | 5 | 5 |
| Total | 17 | 17 |

All 17 documented database checks were completed successfully within their defined test scope.

## 8. Test Limitations

- CSAT was tested with an empty feedback table.
- Audit log performance was measured with no matching audit records.
- The creation date performance query returned no matching tickets.
- Parameterized INSERT and UPDATE templates were not executed.
- FCR is an approximate indicator based on escalation level.
- MTTR uses calendar minutes rather than business hours.
- Synthetic SLA deadline calculations use calendar minutes.
- SLA compliance results may change depending on the evaluation time.
- No controlled before-and-after execution time comparison was performed.
- Performance measurements represent individual query executions.
- Database query tests do not replace application-level load testing.
- Full verification of NFR-02 requires application-level performance testing under expected usage.
- Backup restoration was not tested.

## 9. Related Documentation

- [Database Performance Notes](../../DB_Performance_Notes.md)
- [Database Setup Guide](../../DB_Setup_Guide.md)
- [Database Design](../../database_design.md)
- [Requirements Traceability Matrix](../../RTM_Updated.md)
- [Test Cases](../../Test_Cases_IEEE1012.md)

## 10. Conclusion

All seven reference SELECT queries executed successfully and
returned the expected results under the tested conditions.

Five performance indexes were verified using EXPLAIN, and
five execution measurements were completed using EXPLAIN ANALYZE.

The supplementary database consistency checks confirmed that
210 synthetic performance tickets were generated successfully
with zero SLA priority or deadline mismatches.

A total of 17 database test screenshots are provided as
supporting evidence.

Database-level verification supports the project requirements,
while full application-level performance and reliability
verification remains separate.

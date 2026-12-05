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

All reference SELECT queries were tested in the separate test database.

## 3. Reference SQL Query Test Results

| Test | Actual Result | Status |
|---|---|---|
| CSAT Average | 0 feedback, NULL average | PASS |
| MTTR | 90.00 minutes | PASS |
| SLA Compliance | 145/210 - 69.05% | PASS |
| Change Requests | 3 records | PASS |
| FCR Indicator | 116/145 - 80.00% | PASS |
| Active SLA Policy | High, 60/240 minutes, 75/100% | PASS |
| Assigned SLA Details | High, Incident, correct SLA values | PASS |

## 4. Supplementary Database Verification

- Five performance indexes verified using EXPLAIN.
- SQL execution times measured using EXPLAIN ANALYZE.
- 210 synthetic performance tickets generated successfully.
- Zero SLA priority or deadline mismatches detected.
- Main and test databases separated.
- Database backup and cleanup completed.

## 5. Test Limitations

- CSAT was tested with an empty feedback table.
- Parameterized INSERT and UPDATE templates were not executed.
- FCR is an approximate indicator based on escalation level.
- MTTR uses calendar minutes rather than business hours.
- Database query tests do not replace application-level load testing.
- Backup restoration was not tested.

## 6. Related Documentation

- [Database Performance Notes](../../DB_Performance_Notes.md)
- [Database Setup Guide](../../DB_Setup_Guide.md)
- [Database Design](../../database_design.md)
- [Requirements Traceability Matrix](../../RTM_Updated.md)
- [Test Cases](../../Test_Cases_IEEE1012.md)

## 7. Conclusion

All seven reference SELECT queries executed successfully and
returned the expected results under the tested conditions.
Database-level verification supports the project requirements,
while full application-level verification remains separate.

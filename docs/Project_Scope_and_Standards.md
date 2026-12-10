
**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Document owner:** Gülçin Hacıimam – Quality Assurance & Process Specialist  
**Version:** 1.0  
**Status:** Prepared from the repository contents; implementation and test claims must be confirmed against the final integrated build.

## 1. Problem statement

The project addresses the need to record and manage IT service requests in a consistent way. The system provides user and role management, ticket creation and tracking, priority-based Service Level Agreement (SLA) calculation, SLA warning and escalation monitoring, Change Request handling, audit records, KPI reporting, and customer satisfaction feedback (CSAT).

## 2. Project objective

The objective is to provide a single application through which employees can submit and follow service tickets, technicians can work on assigned tickets and view SLA alerts, and administrators can manage service information and review operational and customer-satisfaction indicators.

## 3. Scope

The repository includes the following functional areas:

- Authentication and role-based access for Employee, Technician, and Administrator roles.
- Ticket creation, listing, assignment, and status updates.
- SLA policies based on ticket priority, business hours, warning thresholds, and escalation levels.
- Background SLA monitoring and audit logging.
- Change Request submission and status workflow.
- KPI reporting, including SLA and CSAT-related measures.
- Customer feedback for resolved or closed tickets, including rating validation and administrator result listing.
- MySQL persistence through the backend data-access layer.

The project is an academic software implementation. This document does not claim that the product or organization is certified to any listed standard.

## 4. Standards and their project use

| Standard | Project use / relationship | Evidence in repository | Limitation |
|---|---|---|---|
| ISO 9001:2015 | Used as a quality-management reference for documented requirements, controlled Change Request workflow, monitoring, customer satisfaction, and continual-improvement discussion. | `docs/ISO9001_Compliance_Matrix.md`, `docs/ISO_9001_Mapping.md`, ticket/change/feedback/KPI/SLA implementation | This is a project-level mapping, not an ISO 9001 certification or a claim of full organizational conformity. Clause 8.7 is outside the implemented project scope and is not demonstrated. |
| ISO/IEC/IEEE 29148 | Used as the requirements-engineering reference for identifying and documenting functional and non-functional requirements. | `docs/SRS.md` | The repository contains an SRS; this alone does not establish full formal compliance with every standard process. |
| IEEE 1016 | Used as a reference for describing software design and structural decisions. | `docs/database_design.md`, `docs/SLA_Calculation_Logic.md`, architecture and source-code structure | A complete, formally reviewed IEEE 1016 design-description package is not claimed unless separately completed and reviewed. |
| IEEE 1012 | Used as the verification and validation reference for test cases, test summaries, and traceability of verification activities. | `docs/Test_Cases_IEEE1012.md`, `docs/Test_Summary_Report.md`, `docs/RTM_Updated.md`, `docs/Acceptance_SLA_CSAT.md` | Test status must reflect actual execution. A documented test case is not proof that the test passed. |
| ISO/IEC 25010 | Used as a software product quality reference when discussing functional suitability, reliability, performance efficiency, usability, security, maintainability, and compatibility. | `docs/Performance_Test_Report.md` and quality-related test/documentation records | Only quality characteristics supported by documented inspection or executed tests may be reported as verified. |
| ISO/IEC/IEEE 12207 | Used as a lifecycle-process reference for planning, implementation, verification, documentation, and maintenance activities during the project. | Repository work products, source code, test documentation, and project records | The project does not claim implementation of the complete set of formal lifecycle processes or organizational conformity. |

## 5. Explicit exclusions and limitations

- ISO 9001:2015 clause 8.7 (Control of nonconforming outputs) is outside the implemented project scope. Generic ticket statuses are not treated as evidence of a dedicated 8.7 process.
- CI/CD automation is not implemented in the current project repository.
- Docker/container-based deployment is not implemented in the current project repository.
- The project is not presented as certified to ISO 9001 or compliant in full with every listed engineering standard.
- End-to-end SLA and CSAT acceptance results remain unverified until the corresponding tests are executed against the integrated backend and test database and evidence is retained.

## 6. Verification and evidence rules

1. Record PASS only after the test has actually been executed and its expected result observed.
2. Record FAIL when an executed test does not meet its expected result.
3. Record NOT RUN when the test has not been executed.
4. Keep sanitized screenshots, terminal output, API responses, and relevant database query results under `docs/evidence/`.
5. Do not commit passwords, tokens, or the real `.env` file.
6. When a metric or numeric result is reported, identify the file or execution record from which it was obtained.

## 7. Related documents

- `docs/SRS.md`
- `docs/ISO9001_Compliance_Matrix.md`
- `docs/ISO_9001_Mapping.md`
- `docs/database_design.md`
- `docs/SLA_Calculation_Logic.md`
- `docs/Test_Cases_IEEE1012.md`
- `docs/Test_Summary_Report.md`
- `docs/RTM_Updated.md`
- `docs/Acceptance_SLA_CSAT.md`
- `docs/User_Guide.md`

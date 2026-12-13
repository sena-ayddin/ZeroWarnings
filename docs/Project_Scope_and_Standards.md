**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Version:** 1.1  
**Review date:** 2026-12-12  
**Status:** Updated against the supplied integrated project ZIP and WP-21 execution evidence. This is a project-level standards mapping, not certification.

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
| ISO 9001:2015 | Quality-management reference: requirements, controlled changes, monitoring/measurement, customer satisfaction and improvement review. It helps organize evidence and distinguish implemented controls from gaps. | `docs/ISO9001_Compliance_Matrix.md`, `docs/ISO_9001_Mapping.md`, ticket/change/feedback/KPI/SLA implementation and WP-21 test evidence | Project-level mapping only; no certification or full organizational conformity is claimed. Clause 8.7 is excluded/not demonstrated; clause 10.3 is only partially supported. |
| ISO/IEC/IEEE 29148 | Requirements engineering reference. It encourages clear, structured, verifiable functional and non-functional requirements, scope boundaries and traceability. | `docs/SRS.md`, `docs/RTM_Updated.md`, acceptance criteria | An SRS and traceability artefacts exist; full formal lifecycle conformity is not claimed. |
| IEEE 1016 | Software design-description reference. It supports documenting architecture, components, interfaces, data structures and important design decisions so the implementation can be understood and maintained. | `docs/database_design.md`, `docs/SLA_Calculation_Logic.md`, architecture and source-code structure | These documents describe selected design aspects; a complete, formally reviewed IEEE 1016 design-description package is not claimed. |
| IEEE 1012 | Verification and validation reference. It encourages planned test levels, defined expected results, objective evidence, defect recording and traceability between requirements and tests. | `docs/Test_Cases_IEEE1012.md`, `docs/Test_Summary_Report.md`, `docs/RTM_Updated.md`, `docs/Acceptance_SLA_CSAT.md`, `docs/evidence/WP-21/` | Selected verification activities are documented and WP-21 API/database acceptance tests were executed; this does not claim that every IEEE 1012 process activity is implemented. |
| ISO/IEC 25010 | Product-quality reference for evaluating functional suitability, reliability, performance efficiency, usability, security, maintainability and compatibility. It gives the team a vocabulary for discussing quality attributes and trade-offs. | `docs/Performance_Test_Report.md`, security/role checks, API tests and quality-related records | Only the characteristics actually inspected or tested can be reported as verified; WP-21 did not include frontend usability/browser testing. |
| ISO/IEC/IEEE 12207 | Software lifecycle-process reference. It frames project work across planning, requirements, design, implementation, verification, documentation, delivery and maintenance. | Repository work products, source code, test documentation and project records | The team applied selected lifecycle practices appropriate to an academic project; it did not implement the complete set of formal lifecycle processes or claim organizational conformity. |

## 5. Explicit exclusions and limitations

- ISO 9001:2015 clause 8.7 (Control of nonconforming outputs) is outside the implemented project scope. Generic ticket statuses are not treated as evidence of a dedicated 8.7 process.
- CI/CD automation is not implemented in the current project repository.
- Docker/container-based deployment is not implemented in the current project repository.
- The project is not presented as certified to ISO 9001 or compliant in full with every listed engineering standard.
- WP-21 SLA-01–09 and CSAT-01–09 API/database acceptance tests were executed on 2026-12-12 against `helpdesk_test_db`; the supplied report records 18/18 PASS. This does not mean the implementation is defect-free: API/worker policy mismatch, SLA alert omissions, and invalid-policy API status inconsistencies are recorded as B1–B3 in `docs/evidence/WP-21/WP-21_Test_Report.md`.
- The WP-21 run did not test the frontend/browser, real-time business-minute progression, or the five-minute policy refresh by waiting for it. These remain unverified.
- The User Guide's backend setup steps have supporting evidence for `npm install`, sample password seeding, MySQL test database setup and `/api/health`; a full clean-folder, frontend and all-role walkthrough is not evidenced as complete.

## 6. Verification status at the 2026-12-12 review

The supplied WP-21 report documents the integrated API/database/worker execution and supporting screenshots/logs under `docs/evidence/WP-21/`. The 18 acceptance checks (SLA-01–09 and CSAT-01–09) are recorded PASS against their stated acceptance criteria, with the B1–B3 implementation findings recorded (B2 was fixed on 2026-12-13 in commit 967e35f and covered by `npm run test:alerts`; B1 and B3 remain open known limitations). Two isolated unit checks also passed; they are not substitutes for acceptance tests. The WP-21 run itself did not cover the UI; browser validation (Chrome, Firefox, Edge) was executed separately under WP-24 (`docs/evidence/WP-24/`) and the clean-install rehearsal is recorded in `docs/evidence/Clean_Install/`.

## 7. Verification and evidence rules

1. Record PASS only after the test has actually been executed and its expected result observed.
2. Record FAIL when an executed test does not meet its expected result.
3. Record NOT RUN when the test has not been executed.
4. Keep sanitized screenshots, terminal output, API responses, and relevant database query results under `docs/evidence/`.
5. Do not commit passwords, tokens, or the real `.env` file.
6. When a metric or numeric result is reported, identify the file or execution record from which it was obtained.

## 8. Related documents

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

# SDS-07 – ISO 9001:2015 Compliance Matrix

**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Document owner:** Gülçin Hacıimam – Quality Assurance & Process Specialist  
**Version:** 1.3  
**Evidence review date:** 2026-12-12

## 1. Purpose and scope

This matrix maps the ISO 9001:2015 clauses assigned for the SDS-07 project to implemented features, API endpoints, code locations, and evidence that should be collected. It is a project-level mapping; it does not certify that an organization or the software is ISO 9001 certified.

## 2. Compliance matrix

| ISO 9001 clause | Requirement focus | SDS-07 feature / implementation | Related endpoint or code | Evidence to collect | Current assessment |
|---|---|---|---|---|---|
| 8.2 | Requirements for products and services | Ticket creation captures title, description, category, priority, and request type. SLA target/deadline information is calculated for tickets. | `POST /api/tickets`; `backend/src/controllers/ticketController.js`; `backend/src/services/slaService.js`; `backend/src/config/slaPolicies.js` | Successful ticket creation response showing submitted requirements, priority, and calculated `resolution_due_at`; validation-error example | Implemented in code; verify through current API/UI test |
| 8.5.6 | Control of changes | Change Requests are created, reviewed, approved/rejected, and then marked Implemented/Failed according to the workflow and role permissions. Audit records are written for status changes. | `/api/change-requests`; `backend/src/controllers/changeRequestController.js`; `backend/src/models/changeRequestModel.js`; `backend/src/models/auditModel.js` | Change Request before/after status, role/permission test, related ticket status, Audit_Logs record | Implemented in code; verify all transitions in acceptance testing |
| 8.7 | Control of nonconforming outputs | The current repository does not show a dedicated nonconforming-output identification, segregation, disposition, or concession workflow. Ticket status and error handling alone are not sufficient evidence for full clause coverage. | No dedicated 8.7 endpoint or module identified in the current project snapshot | If the team claims coverage, provide a specific implemented workflow and test evidence; otherwise record as not covered | **Not demonstrated by current implementation** |
| 9.1.1 | Monitoring, measurement, analysis, and evaluation | Administrator KPI endpoint reports ticket totals, open/resolved counts, SLA compliance, MTTR, FCR, and feedback summary. SLA alerts and audit events support monitoring. | `GET /api/kpi`; `GET /api/sla/alerts`; `backend/src/controllers/kpiController.js`; `backend/src/services/slaWorker.js`; `backend/scripts/test-sla-policies.js` | SLA acceptance execution report in `docs/evidence/WP-21/WP-21_Test_Report.md` and isolated unit-test output in `docs/evidence/WP-21/unit/test-sla.txt`; `api/SLA-01…09.txt`; `sql/SLA-01…09.txt`; `audit/SLA-01…09.txt`; worker logs and screenshots | WP-21 SLA-01–09 executed and recorded PASS against worker/database criteria; SLA alert role access and policy update cases were exercised. Open defects B1–B3 show that API-calculated SLA status and alert filtering can disagree with worker/database state. Frontend and real-time business-time behavior were not tested; therefore this is partial evidence, not a defect-free assessment. |
| 9.1.2 | Customer satisfaction | Ticket owner can submit a 1–5 rating and optional comment after the ticket is Resolved/Closed; duplicate submissions are rejected. Administrator can list feedback and KPI response includes average CSAT. | `POST /api/tickets/:id/feedback`; `GET /api/feedback`; `GET /api/kpi`; `backend/src/controllers/feedbackController.js`; `backend/src/models/feedbackModel.js`; `backend/scripts/test-csat-validation.js` | CSAT acceptance execution report in `docs/evidence/WP-21/WP-21_Test_Report.md` and isolated validation output in `docs/evidence/WP-21/unit/test-csat-validation.txt`; `api/CSAT-01…09.txt`; `sql/CSAT-01…09.txt`; `audit/CSAT-01…09.txt`; screenshots | WP-21 CSAT-01–09 executed and recorded PASS: valid feedback, validation rejection, ticket state/ownership, duplicate prevention, administrator access and KPI-to-SQL comparison were verified using the test database. Frontend feedback form usability was not tested. |
| 10.3 | Continual improvement | KPI, SLA, and CSAT data can be reviewed to identify improvement opportunities. The current repository provides measurement/reporting functions but does not establish a complete corrective/improvement action register or closed-loop improvement workflow. | `GET /api/kpi`; `GET /api/sla/alerts`; `GET /api/feedback` | KPI/CSAT/SLA review record and a documented improvement action with owner, due date, and follow-up evidence (if maintained by the team) | Partially supported by measurement data; improvement action process not demonstrated in current code |

## 3. Verification notes by clause

### 3.1 Clause 8.2 – Requirements for products and services

The ticket controller validates the required title, description, category, priority, and request type. It reads the first active SLA policy for the selected priority to populate `response_due_at` and stores that policy's ID on the ticket. The SLA service starts with configured default priority durations, then `app.js` refreshes its in-memory durations and warning/escalation thresholds from active `SLA_Policies` rows at startup and every five minutes. The ticket resolution deadline and API SLA status use these refreshed in-memory values. The background worker separately uses the policy row linked to each ticket. Test policy updates and existing-ticket behavior before claiming complete alignment between API status and worker escalation.

### 3.2 Clause 8.5.6 – Control of changes

The Change Request module supports a controlled status flow. The documented workflow in the repository is `Pending` to `Approved` or `Rejected` by an Administrator, followed by `Approved` to `Implemented` or `Failed` by a Technician or Administrator. Capture role-based tests and audit history for each transition.

### 3.3 Clause 8.7 – Control of nonconforming outputs

No dedicated implementation for identifying and controlling nonconforming outputs was found in the reviewed repository snapshot. Do not mark this clause as fully covered based only on generic ticket status handling. If the team adds a specific feature, update this row with its code path, endpoint, and test evidence.

### 3.4 Clause 9.1.1 – Monitoring, measurement, analysis, and evaluation

The Administrator KPI endpoint returns ticket counts, SLA compliance percentage, MTTR in business minutes/hours, FCR percentage, and CSAT summary. The SLA worker checks open tickets and records warning/escalation actions in `Audit_Logs`. It uses the policy row linked to each ticket and skips tickets without a valid positive resolution duration. The WP-21 execution report records SLA-01–09 as executed against the integrated backend and `helpdesk_test_db`; the worker state and audit evidence support the worker acceptance criteria. The separate SLA policy unit script also passed. However, B1–B3 document material discrepancies between worker/database state and API status/alert calculations. The threshold tests simulated elapsed time by adjusting `created_at`; real-time business-minute progression and the periodic five-minute refresh were not observed.

### 3.5 Clause 9.1.2 – Customer satisfaction

Feedback validation is implemented in `feedbackController.js`. The rating must be an integer from 1 to 5. Only the ticket owner may submit feedback, only for a Resolved or Closed ticket, and only once per ticket. The feedback and its audit record are written in a transaction. The WP-21 execution report records CSAT-01–09 as executed against the integrated backend and `helpdesk_test_db`. HTTP responses and SQL/audit records verify rating validation, ticket ownership/status, duplicate prevention, administrator access and KPI aggregation. The separate CSAT validation unit script also passed. The frontend feedback form was not tested.

### 3.6 Clause 10.3 – Continual improvement

The system provides performance and customer-satisfaction information that can inform improvement decisions. The current code snapshot does not demonstrate a complete workflow for assigning, tracking, and verifying continual-improvement actions. Keep the assessment partial unless such evidence exists outside the codebase and is included in the project records.

## 4. Evidence checklist

- [ ] 8.2: ticket creation and input validation evidence
- [ ] 8.5.6: Change Request approval/rejection/implementation evidence and audit history
- [ ] 8.7: explicitly recorded as not demonstrated, unless a dedicated feature is added
- [x] 9.1.1: KPI response and SLA alert/worker evidence retained; B1–B3 remain open defects; UI and real-time timing not verified
- [x] 9.1.2: CSAT success/rejection, role access, persistence and KPI comparison evidence retained
- [ ] 10.3: KPI/CSAT/SLA review and improvement-action evidence, or limitation recorded

## 5. Conclusion

The reviewed repository provides identifiable code support for clauses 8.2, 8.5.6, 9.1.1, and 9.1.2. For clauses 9.1.1 and 9.1.2, the WP-21 API/database acceptance evidence is retained and the corresponding SLA/CSAT tests are recorded PASS in the test report. The SLA findings B1–B3 limit the strength of the 9.1.1 assessment and must be addressed before claiming consistent SLA monitoring. Clause 10.3 is supported by measurement data but a closed-loop improvement action process is not demonstrated in the reviewed code. Clause 8.7 is not demonstrated by a dedicated feature and is recorded as outside the current project scope. This matrix is an evidence-status update, not a declaration of full ISO 9001 conformity or certification. Final PASS/FAIL claims must be based on executed tests and retained evidence, not code inspection alone.

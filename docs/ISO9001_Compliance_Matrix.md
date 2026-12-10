

# SDS-07 – ISO 9001:2015 Compliance Matrix

**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Document owner:** Gülçin Hacıimam – Quality Assurance & Process Specialist  
**Version:** 1.2
**Evidence review date:** 2026-12-10

## 1. Purpose and scope

This matrix maps the ISO 9001:2015 clauses assigned for the SDS-07 project to implemented features, API endpoints, code locations, and evidence that should be collected. It is a project-level mapping; it does not certify that an organization or the software is ISO 9001 certified.

## 2. Compliance matrix

| ISO 9001 clause | Requirement focus | SDS-07 feature / implementation | Related endpoint or code | Evidence to collect | Current assessment |
|---|---|---|---|---|---|
| 8.2 | Requirements for products and services | Ticket creation captures title, description, category, priority, and request type. SLA target/deadline information is calculated for tickets. | `POST /api/tickets`; `backend/src/controllers/ticketController.js`; `backend/src/services/slaService.js`; `backend/src/config/slaPolicies.js` | Successful ticket creation response showing submitted requirements, priority, and calculated `resolution_due_at`; validation-error example | Implemented in code; verify through current API/UI test |
| 8.5.6 | Control of changes | Change Requests are created, reviewed, approved/rejected, and then marked Implemented/Failed according to the workflow and role permissions. Audit records are written for status changes. | `/api/change-requests`; `backend/src/controllers/changeRequestController.js`; `backend/src/models/changeRequestModel.js`; `backend/src/models/auditModel.js` | Change Request before/after status, role/permission test, related ticket status, Audit_Logs record | Implemented in code; verify all transitions in acceptance testing |
| 8.7 | Control of nonconforming outputs | The current repository does not show a dedicated nonconforming-output identification, segregation, disposition, or concession workflow. Ticket status and error handling alone are not sufficient evidence for full clause coverage. | No dedicated 8.7 endpoint or module identified in the current project snapshot | If the team claims coverage, provide a specific implemented workflow and test evidence; otherwise record as not covered | **Not demonstrated by current implementation** |
| 9.1.1 | Monitoring, measurement, analysis, and evaluation | Administrator KPI endpoint reports ticket totals, open/resolved counts, SLA compliance, MTTR, FCR, and feedback summary. SLA alerts and audit events support monitoring. | `GET /api/kpi`; `GET /api/sla/alerts`; `backend/src/controllers/kpiController.js`; `backend/src/services/slaWorker.js`; `backend/scripts/test-sla-policies.js` | Local SLA policy unit-test record in `docs/evidence/WP-21/Local_Code_Checks.md` (PASS); KPI response, SLA alert response, worker/audit evidence, and SLA-01–09 acceptance results are still required | Code and isolated SLA policy behavior reviewed; local policy unit check recorded PASS. Integrated KPI/API/worker verification and SLA-01–09 remain NOT RUN pending backend and test-database execution. |
| 9.1.2 | Customer satisfaction | Ticket owner can submit a 1–5 rating and optional comment after the ticket is Resolved/Closed; duplicate submissions are rejected. Administrator can list feedback and KPI response includes average CSAT. | `POST /api/tickets/:id/feedback`; `GET /api/feedback`; `GET /api/kpi`; `backend/src/controllers/feedbackController.js`; `backend/src/models/feedbackModel.js`; `backend/scripts/test-csat-validation.js` | Local CSAT input-validation unit-check record in `docs/evidence/WP-21/Local_Code_Checks.md` (PASS); successful feedback response, owner/role checks, unresolved-ticket and duplicate-feedback results, administrator feedback list, and CSAT-01–09 acceptance evidence are still required | Code and isolated rating/comment validation reviewed; local input-validation unit checks recorded PASS. Authenticated API, database persistence, authorization, duplicate prevention, KPI summary, and CSAT-01–09 remain NOT RUN pending integrated execution. |
| 10.3 | Continual improvement | KPI, SLA, and CSAT data can be reviewed to identify improvement opportunities. The current repository provides measurement/reporting functions but does not establish a complete corrective/improvement action register or closed-loop improvement workflow. | `GET /api/kpi`; `GET /api/sla/alerts`; `GET /api/feedback` | KPI/CSAT/SLA review record and a documented improvement action with owner, due date, and follow-up evidence (if maintained by the team) | Partially supported by measurement data; improvement action process not demonstrated in current code |

## 3. Verification notes by clause

### 3.1 Clause 8.2 – Requirements for products and services

The ticket controller validates the required title, description, category, priority, and request type. It reads the first active SLA policy for the selected priority to populate `response_due_at` and stores that policy's ID on the ticket. The SLA service starts with configured default priority durations, then `app.js` refreshes its in-memory durations and warning/escalation thresholds from active `SLA_Policies` rows at startup and every five minutes. The ticket resolution deadline and API SLA status use these refreshed in-memory values. The background worker separately uses the policy row linked to each ticket. Test policy updates and existing-ticket behavior before claiming complete alignment between API status and worker escalation.

### 3.2 Clause 8.5.6 – Control of changes

The Change Request module supports a controlled status flow. The documented workflow in the repository is `Pending` to `Approved` or `Rejected` by an Administrator, followed by `Approved` to `Implemented` or `Failed` by a Technician or Administrator. Capture role-based tests and audit history for each transition.

### 3.3 Clause 8.7 – Control of nonconforming outputs

No dedicated implementation for identifying and controlling nonconforming outputs was found in the reviewed repository snapshot. Do not mark this clause as fully covered based only on generic ticket status handling. If the team adds a specific feature, update this row with its code path, endpoint, and test evidence.

### 3.4 Clause 9.1.1 – Monitoring, measurement, analysis, and evaluation

The Administrator KPI endpoint returns ticket counts, SLA compliance percentage, MTTR in business minutes/hours, FCR percentage, and CSAT summary. The SLA worker checks open tickets and records warning/escalation actions in `Audit_Logs`. It uses the policy row linked to each ticket and skips tickets without a valid positive resolution duration. The local check record reports PASS for the database-independent SLA policy unit script (`backend/scripts/test-sla-policies.js`). This isolated result does not verify the KPI endpoint, live SLA alerts, database persistence, worker timing, or audit records. SLA-01–09 and integrated API/worker verification remain NOT RUN until executed against the integrated backend and test database.

### 3.5 Clause 9.1.2 – Customer satisfaction

Feedback validation is implemented in `feedbackController.js`. The rating must be an integer from 1 to 5. Only the ticket owner may submit feedback, only for a Resolved or Closed ticket, and only once per ticket. The feedback and its audit record are written in a transaction. The local check record reports PASS for the database-independent CSAT input-validation script (`backend/scripts/test-csat-validation.js`), including rating and comment validation. This isolated result does not verify authenticated API behavior, ticket ownership, ticket status, duplicate prevention, database persistence, audit records, administrator feedback access, or the KPI summary. CSAT-01–09 remain NOT RUN until executed against the integrated backend and test database.

### 3.6 Clause 10.3 – Continual improvement

The system provides performance and customer-satisfaction information that can inform improvement decisions. The current code snapshot does not demonstrate a complete workflow for assigning, tracking, and verifying continual-improvement actions. Keep the assessment partial unless such evidence exists outside the codebase and is included in the project records.

## 4. Evidence checklist

- [ ] 8.2: ticket creation and input validation evidence
- [ ] 8.5.6: Change Request approval/rejection/implementation evidence and audit history
- [ ] 8.7: explicitly recorded as not demonstrated, unless a dedicated feature is added
- [ ] 9.1.1: KPI response and SLA alert evidence
- [ ] 9.1.2: CSAT success and rejection-case evidence
- [ ] 10.3: KPI/CSAT/SLA review and improvement-action evidence, or limitation recorded

## 5. Conclusion

The reviewed repository provides identifiable code support for clauses 8.2, 8.5.6, 9.1.1, and 9.1.2. For clauses 9.1.1 and 9.1.2, database-independent local unit checks are recorded as PASS in `docs/evidence/WP-21/Local_Code_Checks.md`; the related end-to-end acceptance tests remain NOT RUN. Clause 10.3 is supported by measurement data but a closed-loop improvement action process is not demonstrated in the reviewed code. Clause 8.7 is not demonstrated by a dedicated feature and is recorded as outside the current project scope. This matrix is an evidence-status update, not a declaration of full ISO 9001 conformity or certification. Final PASS/FAIL claims must be based on executed tests and retained evidence, not code inspection alone.

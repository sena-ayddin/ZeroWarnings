# Test Summary Report (IEEE 1012)

**Project Name:** ISO 9001 Compliant IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Project Group:** Zero Warnings  
**Report ID:** SDS-07-TSR-01  
**Prepared by:** Buse Baydilli (Requirements Analyst & QA Test Specialist)  
**Work Package:** WP-24  
**Reference Standard:** IEEE 1012 – Verification and Validation  
**Report Date:** 8 December 2026  
**Delivered to:** Senanur Aydın (Project Lead) – due 12 December 2026

---

## 1. Purpose and Scope

This report summarises the final verification and validation (V&V) results of the SDS-07 IT Service Desk system. It covers:

- the final regression run of the earlier test cases TC-01 to TC-15,
- the new acceptance and regression test cases TC-16 to TC-25 (technician *Uygulandı / Başarısız* buttons, database-driven SLA policies, the requirements that were Not Covered),
- the application-level performance test for NFR-02,
- the Chrome / Edge / Firefox browser checklist for NFR-01 and NFR-06,
- the open defect list.

## 2. Test Item

| Item | Value |
|---|---|
| Code version | `main` branch, commit `9aa834c` (8 December 2026) |
| Components | Express REST API (`backend/`), static HTML/JS frontend (`frontend/`), database scripts (`backend/src/db/`) |
| Changes included since WP-08 | Esma's frontend update with technician *Uygulandı / Başarısız* buttons; Sena's SLA policy loading from `SLA_Policies`; Elif's corrected `seed_perf.sql` and indexes; Gülçin's SLA documentation |
| Application code changed by QA | None |

## 3. References

| Document | Content |
|---|---|
| [SRS.md](SRS.md) | FR-01 to FR-12, NFR-01 to NFR-08 |
| [Test_Cases_IEEE1012.md](Test_Cases_IEEE1012.md) | Test case definitions and results (Sections 7 and 8 for this run) |
| [RTM_Updated.md](RTM_Updated.md) | Final requirements traceability |
| [Performance_Test_Report.md](Performance_Test_Report.md) | NFR-02 measurement |
| [Postman_Collection.json](Postman_Collection.json) | API regression collection (43 requests, 80 assertions) |
| [evidence/WP-24/](evidence/WP-24/README.md) | Raw outputs, scripts and screenshots |

## 4. Test Environment

| Item | Value |
|---|---|
| Runtime | Node.js v22.23.5 |
| Database | MariaDB 10.11 (MySQL-compatible). `helpdesk_db` fresh from `schema.sql` + `seed.sql` for functional tests; `helpdesk_test_db` with `seed_perf.sql` (214 tickets) for performance |
| API tools | Newman (Postman CLI), Node.js test scripts, `npm run test:smoke`, `npm run test:sla` |
| Browsers | Google Chrome 158.0.8127.88 and Microsoft Edge 158.0.4370.61 (Playwright, 1366×768); Mozilla Firefox on Windows – manual run by the tester |

## 5. Summary of Results

### 5.1 Test Cases

| Group | Executed | PASS | FAIL | Not Run |
|---|---:|---:|---:|---:|
| TC-01 to TC-15 (regression) | 15 | 15 | 0 | 0 |
| TC-16 to TC-25 (new) | 10 | 6 | 4 | 0 |
| **Total** | **25** | **21** | **4** | **0** |

**Pass rate:** 84 % (21 / 25). All 4 failures are caused by frontend defects; the API behaviour tested in the same cases passed.

| Test ID | Description | Result |
|---|---|---|
| TC-01 – TC-15 | SLA, roles, audit, CSAT, KPI, technician update | PASS (15 / 15) |
| TC-16 | Employee views own tickets and status | PASS |
| TC-17 | Change request submission and review | FAIL – UI (DEF-02, DEF-03); API PASS |
| TC-18 | Prevention of unauthorized changes | PASS |
| TC-19 | Application-level response time (NFR-02) | PASS |
| TC-20 | Browser compatibility and usability checklist | FAIL – DEF-01..04 (same in all three browsers) |
| TC-21 | Technician "Uygulandı" button | FAIL – UI (DEF-01); API PASS |
| TC-22 | Technician "Başarısız" button | FAIL – UI blocked by DEF-01; API PASS |
| TC-23 | SLA policy change from SLA_Policies | PASS |
| TC-24 | SLA policy fallback | PASS |
| TC-25 | Modular structure inspection | PASS |

### 5.2 Automated Checks

| Suite | Checks | PASS | FAIL |
|---|---:|---:|---:|
| Postman / Newman collection | 80 assertions | 80 | 0 |
| Service and database checks (`regression-db-checks.js`) | 26 | 26 | 0 |
| Smoke test (`npm run test:smoke`) | 57 | 57 | 0 |
| SLA policy unit test (`npm run test:sla`) | 1 script | PASS | – |
| Browser checklist – Chrome | 11 | 6 | 5 |
| Browser checklist – Edge | 11 | 6 | 5 |
| Browser checklist – Firefox (manual) | 10 checked | 5 | 5 |

### 5.3 Performance (NFR-02)

With 214 tickets and 10 parallel clients, the slowest request of 1,800 measured requests took **53.1 ms** (target 3000 ms). With 50 parallel clients the slowest request took 1254 ms. **NFR-02: PASS.**

### 5.4 Requirements Coverage

| Status | Count | Requirements |
|---|---:|---|
| PASS | 18 | FR-01, FR-02, FR-03, FR-05 – FR-12, NFR-02, NFR-03, NFR-04, NFR-05, NFR-06, NFR-07, NFR-08 |
| FAIL | 1 | FR-04 (UI only) |
| Partially Verified | 1 | NFR-01 |
| Not Covered | **0** | – (previously 6: FR-02, FR-04, NFR-01, NFR-05, NFR-06, NFR-07 were Not Covered; NFR-02, NFR-04 were Partially Verified) |

## 6. Open Defect List

| ID | Severity | Status | Summary | Affects | Suggested fix | Owner |
|---|---|---|---|---|---|---|
| DEF-01 | High | Open | Change request buttons (Onayla, Reddet, Uygulandı, Başarısız) send the linked `ticket_id` instead of `change_id`. Example: clicking *Uygulandı* on CHG-2002 (change_id 2, ticket_id 3) targets change_id 3 and returns 409; *Onayla* on CHG-2003 returns 404. | FR-04 – TC-21, TC-22, B-06, B-07 | In `change-requests.html` use `item.change_id` as the identifier | Frontend (Esma) |
| DEF-02 | High | Open | Change request form sends `justification`, `impact`, `risk`; API expects `reason`, `impact_level`, `risk_level` → HTTP 400 *"Doğrulama hatası"*. | FR-04 – TC-17, B-03 | Rename the fields in `crPayload` in `create-ticket.html` | Frontend (Esma) |
| DEF-03 | Medium | Open | Change request list shows "-" for title, impact and risk. | FR-04 – TC-17, B-04 | Read `change_title`, `impact_level`, `risk_level`, `reason` | Frontend (Esma) |
| DEF-04 | Medium | Open | CSAT results page shows *"getFeedbackResultsAPI is not defined"*; the function was removed from `api.js` in commit `7b979f0`. | FR-09 – B-09 | Restore `getFeedbackResultsAPI()` in `api.js` | Frontend (Esma) |
| DEF-05 | Low | Open | Employee dashboard shows empty KPI cards and an authorization message in the SLA alerts table. | NFR-01 – TC-20 | Do not call `/api/kpi` and `/api/sla/alerts` for Employees, or hide those widgets | Frontend (Esma) |

DEF-01 to DEF-04 are regressions: the previous frontend version (commit `2eb6d13`) used the correct field names. They were introduced on 8 December 2026 (commits `08d5d52`, `7b979f0`). Evidence for each defect: [Chrome screenshots](evidence/WP-24/browser/chrome/), [Edge screenshots](evidence/WP-24/browser/msedge/), [results.json](evidence/WP-24/browser/chrome/results.json).

No back-end defect was found.

## 7. Variances from the Test Plan

| Variance | Reason | Impact |
|---|---|---|
| MariaDB 10.11 used instead of MySQL 8 | MySQL 8 was not available on the test machine | Low – schema, seed and application ran without change; timings may differ slightly |
| Firefox checklist executed manually, not automatically; B-11 (console) not checked; local database instead of fresh seed | Firefox could not be installed in the automated test environment | Low – results match Chrome and Edge; NFR-06 PASS |
| TC-22 UI click not executed separately | Same handler and identifier as TC-21; blocked by DEF-01 | Re-test after DEF-01 is fixed |
| Earlier documents mention TC-01 to TC-20; only TC-01 to TC-15 existed | Numbering continued from TC-16 for the new cases | None |

## 8. Comprehensive Assessment

- **Back end (API, SLA, worker, audit, security, performance):** stable. All 15 earlier test cases passed again, all 80 Postman assertions, 26 service/database checks and 57 smoke checks passed. Sena's change works: SLA durations and thresholds follow the `SLA_Policies` table, and the system falls back to defaults safely.
- **Technician *Uygulandı / Başarısız* flow:** correct in the API (status, linked ticket, audit, invalid transitions blocked); not usable from the browser until DEF-01 is fixed.
- **Front end:** four regressions from the latest frontend update block the change request functions in the browser and the CSAT results page. Chrome and Edge behave identically, so these are not browser compatibility problems.
- **Performance:** NFR-02 is met with a very large margin.

## 9. Recommendation

The system is **conditionally accepted**. The back-end functions meet their requirements. Before the final demonstration:

1. Fix DEF-01, DEF-02, DEF-03 and DEF-04 (small field-name changes in three frontend files).
2. Re-run B-03, B-04, B-06, B-07, B-09 and TC-17, TC-21, TC-22 with `browser-check.js` and the Postman collection.
3. Re-check the fixed items once in Firefox.

After these steps FR-04 is expected to become PASS.

## 10. Approval

| Role | Name | Date | Signature |
|---|---|---|---|
| QA Test Specialist | Buse Baydilli | 08.12.2026 | |
| Project Lead | Senanur Aydın | | |

# Test Summary Report (IEEE 1012)

**Project Name:** ISO 9001 Compliant IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Project Group:** Zero Warnings  
**Report ID:** SDS-07-TSR-01  
**Prepared by:** Buse Baydilli (Requirements Analyst & QA Test Specialist)  
**Work Package:** WP-24  
**Reference Standard:** IEEE 1012 – Verification and Validation  
**Report Date:** 8 December 2026 (updated 11–12 December 2026 after retest)  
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
| Code version | `main` branch, commit `9aa834c` (8 December 2026); retest on `main` commit `a525757` (11 December 2026), which includes the frontend fixes `21925ef` and `6b9437d` |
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
| Browsers | Google Chrome 158.0.8127.88 and Microsoft Edge 158.0.4370.61 (Playwright, 1366×768); Mozilla Firefox on Windows – manual run by the tester on 8 December 2026; Mozilla Firefox 162.0 (Linux, headless, Selenium + geckodriver) for the retest on 12 December 2026 |

## 5. Summary of Results

### 5.1 Test Cases

**Final status after retest (11 December 2026):**

| Group | Executed | PASS | FAIL | Not Run |
|---|---:|---:|---:|---:|
| TC-01 to TC-15 (regression) | 15 | 15 | 0 | 0 |
| TC-16 to TC-25 (new) | 10 | 10 | 0 | 0 |
| **Total** | **25** | **25** | **0** | **0** |

**Pass rate:** 100 % (25 / 25). The 4 cases that failed on 8 December 2026 (TC-17, TC-20, TC-21, TC-22) passed after the frontend fixes. TC-20 is PASS in Chrome, Edge and Firefox.  
Source: [Test_Cases_IEEE1012.md, Section 8.14](Test_Cases_IEEE1012.md); [evidence/WP-24/retest-2026-12-11/](evidence/WP-24/retest-2026-12-11/).

*First run (8 December 2026): 21 PASS, 4 FAIL (84 %), all 4 failures caused by frontend defects.*

| Test ID | Description | Result |
|---|---|---|
| TC-01 – TC-15 | SLA, roles, audit, CSAT, KPI, technician update | PASS (15 / 15) |
| TC-16 | Employee views own tickets and status | PASS |
| TC-17 | Change request submission and review | PASS (retest 11.12; was FAIL – DEF-02, DEF-03) |
| TC-18 | Prevention of unauthorized changes | PASS |
| TC-19 | Application-level response time (NFR-02) | PASS |
| TC-20 | Browser compatibility and usability checklist | PASS – Chrome, Edge (11.12), Firefox (12.12); was FAIL – DEF-01..04 |
| TC-21 | Technician "Uygulandı" button | PASS (retest 11.12; was FAIL – DEF-01) |
| TC-22 | Technician "Başarısız" button | PASS (retest 11.12; was blocked by DEF-01) |
| TC-23 | SLA policy change from SLA_Policies | PASS |
| TC-24 | SLA policy fallback | PASS |
| TC-25 | Modular structure inspection | PASS |

### 5.2 Automated Checks

| Suite | Checks | PASS | FAIL |
|---|---:|---:|---:|
| **Retest 11 December 2026** | | | |
| Postman / Newman collection | 80 assertions | 80 | 0 |
| Service and database checks (`regression-db-checks.js`) | 26 | 26 | 0 |
| Smoke test (`npm run test:smoke`) | 57 | 57 | 0 |
| SLA policy unit test (`npm run test:sla`) | 1 script | PASS | – |
| CSAT validation unit test (`npm run test:csat-validation`) | 1 script | PASS | – |
| Browser checklist – Chrome (`browser-check.js`) | 11 | 11 | 0 |
| Browser checklist – Edge (`browser-check.js`) | 11 | 11 | 0 |
| Change request buttons – Chrome (`ui-cr-actions-check.js`) | 5 | 5 | 0 |
| Change request buttons – Edge (`ui-cr-actions-check.js`) | 5 | 5 | 0 |
| Browser checklist – Firefox 162.0, 12.12 (`browser-check-firefox.py`) | 11 | 11 | 0 |
| Change request buttons – Firefox 162.0, 12.12 | 5 | 5 | 0 |
| **First run 8 December 2026** | | | |
| Postman / Newman collection | 80 assertions | 80 | 0 |
| Service and database checks (`regression-db-checks.js`) | 26 | 26 | 0 |
| Smoke test (`npm run test:smoke`) | 57 | 57 | 0 |
| SLA policy unit test (`npm run test:sla`) | 1 script | PASS | – |
| Browser checklist – Chrome | 11 | 6 | 5 |
| Browser checklist – Edge | 11 | 6 | 5 |
| Browser checklist – Firefox (manual) | 10 checked | 5 | 5 |

Source (retest): `docs/evidence/WP-24/retest-2026-12-11/api/` (newman-run.txt, regression-db-checks.txt, smoke-test.txt, test-sla-policies.txt, test-csat-validation.txt) and `browser/chrome|msedge|firefox/` (results.json, ui-cr-actions-results.json). Source (first run): `docs/evidence/WP-24/api/`, `docs/evidence/WP-24/browser/`.

### 5.3 Performance (NFR-02)

With 214 tickets and 10 parallel clients, the slowest request of 1,800 measured requests took **53.1 ms** (target 3000 ms). With 50 parallel clients the slowest request took 1254 ms. **NFR-02: PASS.**

### 5.4 Requirements Coverage

| Status | Count | Requirements |
|---|---:|---|
| PASS | 20 | FR-01 – FR-12, NFR-01 – NFR-08 (FR-04 and NFR-01 moved to PASS after the retest of 11 December 2026) |
| FAIL | 0 | – (8 December: FR-04, UI only) |
| Partially Verified | 0 | – (8 December: NFR-01) |
| Not Covered | **0** | – (previously 6: FR-02, FR-04, NFR-01, NFR-05, NFR-06, NFR-07 were Not Covered; NFR-02, NFR-04 were Partially Verified) |

Source: [RTM_Updated.md, Section 2](RTM_Updated.md).

## 6. Open Defect List

| ID | Severity | Status (11.12.2026) | Summary | Affects | Suggested fix | Owner |
|---|---|---|---|---|---|---|
| DEF-01 | High | Closed – fixed in `21925ef` (Senanur Aydın), verified by retest | Change request buttons (Onayla, Reddet, Uygulandı, Başarısız) send the linked `ticket_id` instead of `change_id`. Example: clicking *Uygulandı* on CHG-2002 (change_id 2, ticket_id 3) targets change_id 3 and returns 409; *Onayla* on CHG-2003 returns 404. | FR-04 – TC-21, TC-22, B-06, B-07 | In `change-requests.html` use `item.change_id` as the identifier | Frontend (Esma) |
| DEF-02 | High | Closed – fixed in `21925ef` (Senanur Aydın), verified by retest | Change request form sends `justification`, `impact`, `risk`; API expects `reason`, `impact_level`, `risk_level` → HTTP 400 *"Doğrulama hatası"*. | FR-04 – TC-17, B-03 | Rename the fields in `crPayload` in `create-ticket.html` | Frontend (Esma) |
| DEF-03 | Medium | Closed – fixed in `21925ef` (Senanur Aydın), verified by retest | Change request list shows "-" for title, impact and risk. | FR-04 – TC-17, B-04 | Read `change_title`, `impact_level`, `risk_level`, `reason` | Frontend (Esma) |
| DEF-04 | Medium | Closed – fixed in `6b9437d` (Senanur Aydın), verified by retest | CSAT results page shows *"getFeedbackResultsAPI is not defined"*; the function was removed from `api.js` in commit `7b979f0`. | FR-09 – B-09 | Restore `getFeedbackResultsAPI()` in `api.js` | Frontend (Esma) |
| DEF-05 | Low | Closed – fixed in `6b9437d` (Senanur Aydın), verified by retest | Employee dashboard shows empty KPI cards and an authorization message in the SLA alerts table. | NFR-01 – TC-20 | Do not call `/api/kpi` and `/api/sla/alerts` for Employees, or hide those widgets | Frontend (Esma) |

DEF-01 to DEF-04 are regressions: the previous frontend version (commit `2eb6d13`) used the correct field names. They were introduced on 8 December 2026 (commits `08d5d52`, `7b979f0`). Evidence for each defect: [Chrome screenshots](evidence/WP-24/browser/chrome/), [Edge screenshots](evidence/WP-24/browser/msedge/), [results.json](evidence/WP-24/browser/chrome/results.json).

After the fixes by Senanur Aydın (`21925ef`, `6b9437d`, 9 December 2026), DEF-01 to DEF-05 were verified as closed in Chrome and Edge on 11 December 2026 and in Firefox on 12 December 2026. **Open defects: 0.** No new defect was found in the retest. No back-end defect was found.

## 7. Variances from the Test Plan

| Variance | Reason | Impact |
|---|---|---|
| MariaDB 10.11 used instead of MySQL 8 | MySQL 8 was not available on the test machine | Low – schema, seed and application ran without change; timings may differ slightly |
| Firefox checklist executed manually, not automatically; B-11 (console) not checked; local database instead of fresh seed | Firefox could not be installed in the automated test environment | Low – results match Chrome and Edge; NFR-06 PASS |
| TC-22 UI click not executed separately on 8 December | Same handler and identifier as TC-21; blocked by DEF-01 | Executed in the retest on 11 December (U-03 PASS) |
| Firefox retest automated with Selenium + geckodriver (Firefox 162.0 on Linux) instead of Playwright or a manual run on Windows | Playwright's Firefox build could not be downloaded in the test environment | Low – same steps and pass rules as the Playwright scripts; screenshots kept as evidence |
| Earlier documents mention TC-01 to TC-20; only TC-01 to TC-15 existed | Numbering continued from TC-16 for the new cases | None |

## 8. Comprehensive Assessment

- **Back end (API, SLA, worker, audit, security, performance):** stable. All 15 earlier test cases passed again, all 80 Postman assertions, 26 service/database checks and 57 smoke checks passed. Sena's change works: SLA durations and thresholds follow the `SLA_Policies` table, and the system falls back to defaults safely.
- **Technician *Uygulandı / Başarısız* flow:** correct in the API (status, linked ticket, audit, invalid transitions blocked); usable from the browser since the DEF-01 fix (TC-21, TC-22 PASS on 11 December).
- **Front end:** the four regressions found on 8 December (DEF-01 to DEF-04) and the usability issue DEF-05 were fixed and verified on 11 December. The change request form, list and all four action buttons, the CSAT results page and the role-aware dashboard work in Chrome, Edge and Firefox.
- **Performance:** NFR-02 is met with a very large margin.

## 9. Recommendation

The system is **accepted**. On 11 December 2026 all 25 test cases passed, all 20 requirements are PASS and no defect is open.

Status of the actions requested on 8 December:

1. Fix DEF-01 to DEF-04 – **done** (`21925ef`, `6b9437d`); DEF-05 fixed as well.
2. Re-run B-03, B-04, B-06, B-07, B-09 and TC-17, TC-21, TC-22 with `browser-check.js` and the Postman collection – **done**, all PASS in Chrome and Edge.
3. Re-check the fixed items once in Firefox – **done** on 12 December 2026, Firefox 162.0: 11 / 11 and 5 / 5 PASS.

## 10. Approval

| Role | Name | Date | Signature |
|---|---|---|---|
| QA Test Specialist | Buse Baydilli | 08.12.2026 | |
| Project Lead | Senanur Aydın | | |

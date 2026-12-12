# WP-24 Test Evidence – Final Acceptance, Regression and Performance

**Prepared by:** Buse Baydilli  
**Execution Date:** 8 December 2026  
**Code Version:** `main`, commit `9aa834c`

This folder contains the raw outputs, scripts and screenshots behind:

- [Performance_Test_Report.md](../../Performance_Test_Report.md)
- [Test_Cases_IEEE1012.md](../../Test_Cases_IEEE1012.md) – Sections 7 and 8
- [RTM_Updated.md](../../RTM_Updated.md)
- [Test_Summary_Report.md](../../Test_Summary_Report.md)
- [Postman_Collection.json](../../Postman_Collection.json)

## Contents

| Path | What it shows | Related |
|---|---|---|
| `perf-results.json`, `perf-console-output.txt` | Response times, 100 sequential + 10 parallel clients | NFR-02, TC-19 |
| `perf-results-stress-c50.json`, `perf-console-output-stress-c50.txt` | Stress run, 50 parallel clients | NFR-02 (informative) |
| `perf-dataset-counts.txt` | 214 tickets / 210 `PERF-` tickets in `helpdesk_test_db` | NFR-02 |
| `api/newman-run.txt`, `api/newman-summary.json` | Postman collection run: 43 requests, 80 assertions, 0 failures | TC-01, 02, 07–09, 11–18, 21, 22 |
| `api/regression-db-checks.txt`, `.json` | 26 service / database checks, 0 failures | TC-01–06, TC-10, TC-23 |
| `api/tc23-sla-policy-api.txt` | High ticket deadline before / after / restored SLA policy change | TC-23 |
| `api/smoke-test.txt` | `npm run test:smoke` – 57 / 57 PASS | Supplementary |
| `api/test-sla-policies.txt` | `npm run test:sla` – PASS | TC-24 |
| `browser/chrome/`, `browser/msedge/` | 12 screenshots each, `results.json`, `console-output.txt` | TC-20, TC-21, B-01–B-11 |
| `browser/firefox/` | Manual Firefox run (Buse Baydilli), same file names | TC-20, NFR-06 |
| `scripts/perf-test.js` | Performance measurement script (no dependencies) | |
| `scripts/regression-db-checks.js` | Service and database checks (uses backend modules) | |
| `scripts/browser-check.js` | Playwright browser checklist | |

### Screenshot index (same names for Chrome and Edge)

| File | Checklist item |
|---|---|
| `01-login.png` | B-01 Login page |
| `02-home-employee.png` | B-01 Home after login |
| `03-create-incident-form.png` | B-02 Incident form |
| `04-dashboard-after-incident.png` | B-02 New ticket in My Tickets; DEF-05 (empty KPI cards for Employee) |
| `05-create-change-request-result.png` | B-03 Change request form error (DEF-02) |
| `06-change-requests-employee.png` | B-04 List shows "-" for title, impact, risk (DEF-03) |
| `07-change-requests-technician.png` | B-05 *Uygulandı / Başarısız* buttons on Approved request |
| `08-technician-click-implemented.png` | B-06 Clicking *Uygulandı* – error, status unchanged (DEF-01) |
| `09-admin-click-approve.png` | B-07 Clicking *Onayla* – "Değişiklik talebi bulunamadı" (DEF-01) |
| `10-dashboard-admin-kpi.png` | B-08 Administrator dashboard |
| `11-feedback-results-admin.png` | B-09 CSAT results page error (DEF-04) |
| `12-feedback-survey-employee.png` | B-10 CSAT survey page |

## How to repeat the run

Requirements: MySQL / MariaDB, Node.js 18+, backend `.env` filled in (see main README).

```bash
# Functional regression (fresh helpdesk_db: schema.sql + seed.sql, then)
cd backend && npm run seed:passwords && npm start
# second terminal, repository root:
npx newman run docs/Postman_Collection.json
node docs/evidence/WP-24/scripts/regression-db-checks.js   # run after the collection, on the same database
cd backend && npm run test:sla

# Smoke test (on a fresh database)
cd backend && npm run test:smoke

# Performance (helpdesk_test_db with seed_perf.sql loaded)
DB_NAME=helpdesk_test_db npm start          # PowerShell: $env:DB_NAME="helpdesk_test_db"; npm start
node docs/evidence/WP-24/scripts/perf-test.js

# Browser checklist (fresh helpdesk_db, frontend served on :5500)
npx http-server frontend -p 5500
npm i playwright
node docs/evidence/WP-24/scripts/browser-check.js chrome    # or msedge / firefox
```

On Windows set `CHROME_PATH` / `EDGE_PATH` to the browser executable, for example  
`$env:EDGE_PATH="C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`.  
For Firefox run `npx playwright install firefox` once.

## Firefox – manual steps (completed 8 December 2026)

1. Reset `helpdesk_db` (schema.sql + seed.sql + `npm run seed:passwords`) and start the backend.
2. Serve the frontend on port 5500 (Live Server or `npx http-server frontend -p 5500`) and open it in Firefox.
3. Go through B-01 to B-11 in [Test_Cases_IEEE1012.md, Section 8.11](../../Test_Cases_IEEE1012.md) and write PASS / FAIL in the Firefox column.
4. Save screenshots with the same file names as above into `browser/firefox/`.
5. If the results match Chrome and Edge, change NFR-06 to PASS in RTM_Updated.md.

Alternatively run `node docs/evidence/WP-24/scripts/browser-check.js firefox`, which fills `browser/firefox/` automatically.

## Retest after frontend fixes (11 December 2026)

Code version: `main`, commit `a525757` (includes `21925ef` and `6b9437d`). Folder: [`retest-2026-12-11/`](retest-2026-12-11/).

| Path | What it shows | Result |
|---|---|---|
| `retest-2026-12-11/api/newman-run.txt` | Postman collection, 43 requests / 80 assertions | 80 PASS, 0 FAIL |
| `retest-2026-12-11/api/regression-db-checks.txt`, `.json` | Service and database checks | 26 PASS, 0 FAIL |
| `retest-2026-12-11/api/smoke-test.txt` | `npm run test:smoke` | 57 PASS, 0 FAIL |
| `retest-2026-12-11/api/test-sla-policies.txt` | `npm run test:sla` | PASS |
| `retest-2026-12-11/api/test-csat-validation.txt` | `npm run test:csat-validation` | PASS |
| `retest-2026-12-11/browser/chrome/`, `msedge/` | `browser-check.js` (B-01..B-11) and `ui-cr-actions-check.js` (U-00..U-04), screenshots 01–15 | 11 / 11 and 5 / 5 PASS in both browsers |
| `retest-2026-12-11/browser/firefox/` | Firefox 162.0, 12.12.2026, `scripts/browser-check-firefox.py` (Selenium + geckodriver): checklist and change request buttons, screenshots 01–15 | 11 / 11 and 5 / 5 PASS |

`scripts/browser-check-firefox.py` repeats both scripts in Firefox with Selenium, because Playwright's Firefox build could not be downloaded (`python browser-check-firefox.py checklist`, reset the database, then `python browser-check-firefox.py actions`).

`scripts/ui-cr-actions-check.js` clicks *Reddet*, *Onayla*, *Başarısız* and *Uygulandı* in the browser and checks the change request and ticket status in the database after each click.

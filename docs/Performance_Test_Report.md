# Performance Test Report – NFR-02

**Project Name:** ISO 9001 Compliant IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Project Group:** Zero Warnings  
**Prepared by:** Buse Baydilli (Requirements Analyst & QA Test Specialist)  
**Work Package:** WP-24  
**Reference Standards:** IEEE 1012 (V&V), ISO/IEC 25010 (Performance Efficiency)  
**Execution Date:** 8 December 2026  
**Related Test Case:** TC-19

---

## 1. Purpose

This report verifies requirement **NFR-02**: *"The system shall respond to normal user operations within 3 seconds under expected usage conditions."*

Earlier evidence for NFR-02 was limited to SQL-level `EXPLAIN ANALYZE` timings and one Postman KPI request (36 ms), so NFR-02 was recorded as *Partially Verified* in the RTM. This report adds the missing **application-level** measurement: real HTTP requests to the running Express API, with authentication, while Elif's `seed_perf.sql` performance data set is loaded.

## 2. Pass / Fail Criterion

| Item | Value |
|---|---|
| Target | Every measured request completes in **< 3000 ms** (NFR-02) |
| Verdict rule | An endpoint is **PASS** if the **maximum** response time of all its sequential and concurrent requests is below 3000 ms **and** every response is HTTP 200. Otherwise **FAIL**. |
| Overall verdict | NFR-02 is PASS only if all endpoints are PASS. |

The maximum (not the average) is used so that the verdict is strict.

## 3. Test Environment

| Item | Value |
|---|---|
| Backend | Node.js v22.23.5, Express API from `main` at commit `9aa834c` (8 Dec 2026) – application code unchanged |
| Database | `helpdesk_test_db` created from `schema.sql` + `seed.sql` + `seed_perf.sql` |
| Data set | **214 tickets** (210 `PERF-xxxx` synthetic + 4 seed), 3 change requests, 3 users ([dataset counts](evidence/WP-24/perf-dataset-counts.txt)) |
| DB engine | MariaDB 10.11 (MySQL-compatible). **Variance:** the team's reference environment is MySQL 8 in MySQL Workbench; MySQL 8 was not available in the test machine. Schema and seed scripts ran without changes. |
| Host | Linux test machine, 4 vCPU, 16 GB RAM; API, DB and load generator on the same host (no network latency) |
| Load tool | [`perf-test.js`](evidence/WP-24/scripts/perf-test.js) – Node.js built-in `fetch`, no extra dependency |
| Authentication | Real JWT login for Administrator, Technician and Employee seed users |

## 4. Method

For each endpoint:

1. 5 warm-up requests (not measured).
2. **Sequential run:** 100 requests one after another (one user).
3. **Concurrent run:** 200 requests with **10 parallel clients** – this represents "expected usage" for a university IT service desk (several technicians and employees using the system at the same time).
4. Time measured from sending the request to receiving the full response body (client side).

An additional **stress run** (1000 requests, 50 parallel clients) was executed to show headroom. It is informative only; the verdict uses the 10-client run.

### Endpoints measured

| Function | Endpoint | Role used |
|---|---|---|
| Ticket list | `GET /api/tickets` | Administrator, Technician, Employee |
| KPI report | `GET /api/kpi` | Administrator |
| SLA alerts | `GET /api/sla/alerts` | Technician |
| Change requests | `GET /api/change-requests` | Administrator |

## 5. Results – Expected Usage (10 concurrent clients)

Times in milliseconds. "Records" = number of rows returned by the endpoint (for KPI: tickets included in the calculation).

| Function | Endpoint | Role | Records | Seq. avg | Seq. p95 | Seq. max | Conc. avg | Conc. p95 | Conc. max | Throughput (req/s) | Verdict |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| Ticket list | `GET /api/tickets` | Administrator | 214 | 4.7 | 7.7 | 11.3 | 32.1 | 45.8 | 53.1 | 305.8 | **PASS** |
| Ticket list | `GET /api/tickets` | Technician | 214 | 4.8 | 6.9 | 9.8 | 28.8 | 40.2 | 46.8 | 339.6 | **PASS** |
| Ticket list | `GET /api/tickets` | Employee | 143 | 3.3 | 4.5 | 26.2 | 24.1 | 36.0 | 50.3 | 406.5 | **PASS** |
| KPI report | `GET /api/kpi` | Administrator | 214 | 1.5 | 2.0 | 3.2 | 8.4 | 10.9 | 12.8 | 1176.5 | **PASS** |
| SLA alerts | `GET /api/sla/alerts` | Technician | 63 | 1.5 | 2.0 | 2.6 | 7.5 | 13.9 | 17.2 | 1290.3 | **PASS** |
| Change requests | `GET /api/change-requests` | Administrator | 3 | 0.9 | 1.2 | 1.3 | 3.2 | 5.2 | 7.1 | 3125.0 | **PASS** |

All 1,800 measured requests returned HTTP 200. The slowest single request was **53.1 ms**, which is about **1.8 % of the 3-second target**.

Raw data: [perf-results.json](evidence/WP-24/perf-results.json), [console output](evidence/WP-24/perf-console-output.txt)

## 6. Results – Stress Run (50 concurrent clients, informative)

| Function | Role | Conc. avg | Conc. p95 | Conc. max | Verdict |
|---|---|---:|---:|---:|---|
| Ticket list | Administrator | 142.3 | 165.0 | 1254.3 | PASS |
| Ticket list | Technician | 137.6 | 173.2 | 184.8 | PASS |
| Ticket list | Employee | 100.1 | 113.1 | 123.1 | PASS |
| KPI report | Administrator | 33.9 | 52.4 | 61.8 | PASS |
| SLA alerts | Technician | 24.9 | 29.5 | 32.7 | PASS |
| Change requests | Administrator | 24.8 | 32.7 | 37.4 | PASS |

Even with 50 parallel clients every request stayed below 3 seconds. One ticket-list request reached 1254 ms (a single outlier, p95 = 165 ms); this is the first point where queueing becomes visible and is still well inside the target.

Raw data: [perf-results-stress-c50.json](evidence/WP-24/perf-results-stress-c50.json), [console output](evidence/WP-24/perf-console-output-stress-c50.txt)

## 7. Supporting API Evidence

The Postman collection ([Postman_Collection.json](Postman_Collection.json)) includes a response-time assertion (`< 3000 ms`) on the ticket list, KPI, SLA alerts and change request endpoints. In the final regression run all of these assertions passed ([newman-run.txt](evidence/WP-24/api/newman-run.txt), average response time 11 ms).

## 8. Verdict

| Requirement | Result |
|---|---|
| **NFR-02** – response within 3 seconds under expected usage | **PASS** |

NFR-02 is changed from *Partially Verified* to **PASS** in [RTM_Updated.md](RTM_Updated.md).

## 9. Limitations

- Measurements were taken on a single local machine; network latency between a browser and a remote server is not included. With typical LAN latency (< 50 ms) the margin to 3 seconds remains very large.
- The data set is the agreed `seed_perf.sql` volume (214 tickets). Behaviour with tens of thousands of tickets was not tested; `GET /api/tickets` returns all rows without pagination, so its response time will grow with data volume (see recommendation).
- The database engine was MariaDB 10.11 instead of MySQL 8 (see Section 3).
- Page rendering time in the browser is not part of these numbers. In the browser checks (TC-20) all pages loaded without noticeable delay.

## 10. Recommendation

Add pagination (for example `?limit=50&offset=0`) to `GET /api/tickets` before the ticket volume grows significantly. This is a future improvement, not a defect for the current scope.

## 11. How to Repeat the Test

```bash
# 1) Create helpdesk_test_db: schema.sql and seed.sql with the database name replaced, then seed_perf.sql
#    (see docs/DB_Setup_Guide.md, Section "Performance Test Database")
# 2) Start the API against the test database
cd backend
DB_NAME=helpdesk_test_db node scripts/seed-passwords.js
DB_NAME=helpdesk_test_db npm start
# 3) In another terminal, from the repository root
node docs/evidence/WP-24/scripts/perf-test.js                                   # 100 sequential + 10 clients
node docs/evidence/WP-24/scripts/perf-test.js http://localhost:3000/api 50 50 1000  # stress run
```
On Windows PowerShell set the variable first: `$env:DB_NAME="helpdesk_test_db"`.

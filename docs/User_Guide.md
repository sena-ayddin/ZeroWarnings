

**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Document owner:** Gülçin Hacıimam – Quality Assurance & Process Specialist  
**Version:** 1.0  
**Status:** Installation steps are documented from the current repository; a clean-machine walkthrough must still be completed before marking this guide as fully verified.

## 1. Purpose

This guide explains how to prepare the MySQL database, configure and start the Node.js backend, open the frontend, sign in with the sample accounts, and use the main role-based workflows. Verification status is recorded separately in Section 14; commands that were not evidenced as executed are not described as verified.

## 2. Requirements

Install or prepare the following before setup:

- Node.js (a current LTS release) and npm
- MySQL Server 8.0 or later
- A MySQL client (Workbench is optional; the command-line `mysql` client can also be used)
- Git, if cloning the repository
- A modern browser (Chrome, Edge, or Firefox)
- VS Code or another code editor (optional)

## 3. Get the project

Clone the project repository or download its ZIP file. Open the project root folder, which contains `README.md`, `backend/`, `frontend/`, and `docs/`.

## 4. Create and seed the database

1. Start MySQL Server.
2. Open MySQL Workbench and connect to the local MySQL instance.
3. Open and execute `backend/src/db/schema.sql`.
4. Open and execute `backend/src/db/seed.sql` once on the newly created database.
5. Verify the database and tables with:

```sql
USE helpdesk_db;
SHOW TABLES;
SELECT * FROM Users;
SELECT * FROM SLA_Policies;
SELECT * FROM Tickets;
```

The project database is named `helpdesk_db`. The schema includes the main tables `Users`, `SLA_Policies`, `Tickets`, `Change_Requests`, `Audit_Logs`, and `Customer_Feedback`.

**Important:** Do not repeatedly run `seed.sql` against an already seeded database; duplicate-key errors may occur. For a clean reset, use a fresh database and follow the database setup instructions agreed by the team.

### Optional isolated test database (SLA/CSAT)

For SLA/CSAT acceptance testing, use `helpdesk_test_db` so test tickets and feedback do not modify the normal `helpdesk_db` data. The repository contains dedicated test copies of the database scripts:

- `backend/src/db/test-schema.sql` — creates `helpdesk_test_db` and its tables, constraints, and indexes.
- `backend/src/db/test-seed.sql` — inserts the sample users, SLA policies, tickets, and change requests into `helpdesk_test_db`.

Run these commands from the project root on a machine that has MySQL Server and the MySQL command-line client:

```bash
mysql -u root -p < backend/src/db/test-schema.sql
mysql -u root -p < backend/src/db/test-seed.sql
```

Run `test-schema.sql` first and `test-seed.sql` second. The seed is intended for a fresh test database; do not repeatedly run it against an already seeded database because duplicate-key errors may occur. Verify the target database before proceeding:

```sql
USE helpdesk_test_db;
SHOW TABLES;
SELECT COUNT(*) AS total_users FROM Users;
```

For scripts and the backend to use the test database, set the following in the local `backend/.env` file before starting the API or running SLA test-data commands:

```env
DB_NAME=helpdesk_test_db
```

Restore `DB_NAME=helpdesk_db` when returning to normal development. Keep the real `.env` file private and do not commit it. The presence of these SQL files documents the setup procedure; it does not prove that they have been executed successfully. Record the actual MySQL output and evidence before marking the test-database setup or acceptance tests as PASS.

## 5. Configure the backend

Open a terminal in the `backend/` directory:

```bash
cd backend
```

Copy `.env.example` to `.env` and edit the values for your local machine. Example:

```env
PORT=3000
JWT_SECRET=replace-this-with-a-long-random-secret
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5500,http://127.0.0.1:5500
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=helpdesk_db
```

Use your own MySQL username and password. Keep the real `.env` file private and do not commit it to GitHub. The repository provides `.env.example` as a safe configuration template.

Install dependencies and generate working password hashes for the sample users:

```bash
npm install
npm run seed:passwords
```

The `seed:passwords` command is required because the password hashes initially stored by `seed.sql` are sample placeholders.

## 6. Start the backend

From the `backend/` directory, run:

```bash
npm run dev
```

The API should listen at:

`http://localhost:3000`

The application also exposes `GET /api/health` to check the API/database health. Keep this terminal open while using the frontend.

To run the repository's backend smoke test, use a separate terminal in `backend/`:

```bash
npm run test:smoke
```

Record the actual output and date in the team's test evidence. Do not describe a test as PASS unless it has been run successfully in the current project environment.

## 7. Start the frontend

The frontend is a set of static HTML pages. Serve the `frontend/` folder through VS Code Live Server or another local static HTTP server. The README uses these example addresses:

- `http://localhost:5500`
- `http://127.0.0.1:5500`

Open the login page (`frontend/login.html`) through that local server. Do not open the page directly using `file://`; the backend CORS configuration expects the configured local HTTP origin.

If you use a different frontend port, update `CORS_ORIGIN` in `backend/.env` and restart the backend.

## 8. Sample accounts and roles

After running `npm run seed:passwords`, the repository README lists these sample accounts:

| Role | Email | Password |
|---|---|---|
| Employee | ahmet@iku.edu.tr | Emp123! |
| Technician | mehmet@iku.edu.tr | Tech123! |
| Administrator | elif@iku.edu.tr | Admin123! |

These are development/demo accounts. Do not use these credentials for a production deployment. Change or remove sample credentials before any public deployment.

## 9. Role-based workflows

### 9.1 Employee

1. Sign in using the Employee sample account.
2. Open the ticket creation page.
3. Enter a title, description, category, priority, and request type.
4. Submit the ticket.
5. View the tickets belonging to the signed-in employee.
6. After a ticket is marked `Resolved` or `Closed`, submit a satisfaction rating from 1 to 5 and an optional comment. A ticket owner can submit feedback once per ticket.

### 9.2 Technician

1. Sign in using the Technician sample account.
2. View the ticket list and inspect SLA status information.
3. Assign an unassigned ticket to yourself or update its status.
4. Use the Change Requests page to review requests and perform the actions permitted by the current implementation.
5. View SLA alerts through the technician interface/API.

### 9.3 Administrator

1. Sign in using the Administrator sample account.
2. View tickets and manage ticket assignments/statuses.
3. Review and process Change Requests.
4. Open the KPI dashboard/API for ticket, SLA, MTTR, FCR, and CSAT indicators.
5. Review submitted feedback results.

The exact buttons and page navigation can change as the frontend work is finalized. Capture updated screenshots after the final UI integration rather than reusing outdated screenshots.

## 10. Main API endpoints

All protected endpoints require:

```http
Authorization: Bearer <token>
```

| Method | Endpoint | Access / purpose |
|---|---|---|
| POST | `/api/auth/login` | Login and receive a JWT |
| POST | `/api/auth/register` | Register a new Employee |
| GET | `/api/auth/me` | Get the signed-in user's details |
| POST | `/api/tickets` | Create a ticket |
| GET | `/api/tickets` | List tickets; Employee sees own tickets, staff roles see all |
| GET | `/api/tickets/:id` | Get a ticket by numeric ID or ticket number |
| PATCH | `/api/tickets/:id/status` | Technician/Administrator updates status or assignment |
| POST | `/api/tickets/:id/feedback` | Ticket owner submits CSAT after resolution/closure |
| POST | `/api/change-requests` | Create a Change Request |
| GET | `/api/change-requests` | List Change Requests |
| GET | `/api/change-requests/:id` | Get a Change Request |
| PATCH | `/api/change-requests/:id/status` | Update Change Request status according to role/workflow |
| GET | `/api/kpi` | Administrator KPI summary |
| GET | `/api/feedback` | Administrator feedback results |
| GET | `/api/sla/alerts` | Technician/Administrator SLA alerts |
| GET | `/api/health` | API/database health |

## 11. Troubleshooting

**Database connection refused**
- Confirm MySQL Server is running.
- Check `DB_HOST` and `DB_PORT` in `backend/.env`.

**Access denied for MySQL user**
- Check `DB_USER` and `DB_PASSWORD`.
- Confirm the MySQL account has access to `helpdesk_db`.

**Unknown database `helpdesk_db`**
- Execute `schema.sql` successfully before running the backend.

**Login fails for sample accounts**
- Confirm `seed.sql` has been executed.
- Run `npm run seed:passwords` from `backend/` after configuring `.env`.

**Frontend requests are blocked by CORS**
- Serve the frontend over HTTP, not `file://`.
- Confirm its origin is included in `CORS_ORIGIN` and restart the backend.

**Port already in use**
- Stop the process using the configured port or change `PORT` in `.env` and restart the backend.

## 12. Installation verification checklist

Complete this checklist on a clean setup and attach screenshots/logs to the team's evidence folder:

- [ ] MySQL Server starts successfully.
- [ ] `schema.sql` executes successfully.
- [ ] `seed.sql` executes successfully on a fresh database.
- [ ] `SHOW TABLES` displays the expected tables.
- [ ] Backend `.env` is configured locally and is not committed.
- [ ] `npm install` completes successfully.
- [ ] `npm run seed:passwords` completes successfully.
- [ ] `npm run dev` starts the API.
- [ ] `GET /api/health` returns a healthy response.
- [ ] Frontend opens through the configured local HTTP server.
- [ ] Each sample role can sign in and access its permitted workflow.
- [ ] Smoke test is executed and its real result is recorded.

## 13. Document control

Update this guide whenever installation commands, environment variables, database scripts, routes, or role-based workflows change. Store screenshots and test logs in the project evidence directory and identify the date and project version for each item.



## 14. Verification record (2026-12-12)

The WP-21 evidence package contains the following actual setup outputs from a Windows test environment (Windows 10.0.26300, Node 24.18.0, MySQL 8.0.46). See `docs/evidence/WP-21/general/` and `docs/evidence/WP-21/backend-health.png`.

| Setup item | Recorded result | Evidence / limitation |
|---|---|---|
| MySQL test database | PASS | `helpdesk_test_db` selected; six expected tables listed. `general/database-setup.sql.txt`. |
| `npm install` | PASS | Exit code 0; 97 packages added; 0 vulnerabilities reported in the captured output. `general/npm-install.txt`. |
| `npm run seed:passwords` | PASS | Exit code 0; three sample-user password hashes updated. `general/seed-passwords.txt`. |
| Backend start and SLA Worker startup | PASS | Backend connected to `helpdesk_test_db`; Worker startup and 60-second interval captured in `logs/worker-stage1.log`. |
| `GET /api/health` | PASS | HTTP 200; `status=ok`, `database=up`. `general/health-check.txt`. |
| `npm run sla:testdata` | PASS | Exit code 0; four initial SLA test tickets created in isolated test DB. `general/sla-testdata.txt`. |
| Full clean-folder walkthrough | NOT RUN / not evidenced | The supplied record confirms dependency installation and backend/test-database setup, but does not establish a complete fresh-folder walkthrough of every instruction in this guide. |
| Frontend static server and browser login | NOT RUN | WP-21 execution was API/database focused; no current browser walkthrough evidence was supplied. |
| All three roles' complete UI workflows | NOT RUN | API role checks exist for SLA alerts and CSAT results, but this is not a full UI workflow test. |

**Important:** The test run used `helpdesk_test_db`; the evidence states that `helpdesk_db` did not exist on that MySQL server. The isolated test database was cleaned after execution. The cleanup output is `docs/evidence/WP-21/general/cleanup.txt`. The evidence notes that `seed:passwords` updated sample-user password hashes; do not assume this is a production database or reuse sample credentials in production.

This record does not claim that the entire guide has passed a clean-room installation test. Before marking the complete installation checklist in Section 12 as verified, repeat the remaining steps from a genuinely fresh project directory, serve the frontend, sign in through a browser with each role, and retain sanitized evidence.

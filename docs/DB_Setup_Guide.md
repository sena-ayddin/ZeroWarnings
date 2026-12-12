
# Database Setup Guide

## 1. Overview

This guide explains how to install and configure the MySQL database for the **ISO 9001 Compliant IT Service Desk and Process Tracking System (SDS-07)** project.

Three separate databases are used:

- `helpdesk_db`: Main development and demonstration database.
- `helpdesk_test_db`: Database for performance and SQL query testing.
- `helpdesk_clean_db`: Separate database used for clean installation and integration verification.

Performance test records must not be inserted into the main database.
Clean installation tests must not modify the main development database.

## 2. Requirements

Before starting, make sure you have:

- MySQL Server 8.0.18 or later
- MySQL Workbench
- Access to the project GitHub repository
- The project's database files

MySQL 8.0.18 or later is required for EXPLAIN ANALYZE support.

## 3. Database Files

The SQL files are located in:

`backend/src/db/`

| File | Description |
|---|---|
| schema.sql | Creates the database, tables, constraints, and indexes. |
| seed.sql | Inserts sample users, SLA policies, tickets, and change requests. |
| seed_perf.sql | Inserts 210 synthetic performance test tickets. |
| migrations_sprint4.sql | Adds performance indexes to existing databases created with the older schema. |
| queries.sql | Contains database queries for reporting and KPI calculations. |

## 4. Creating the Main Database

1. Open MySQL Workbench.
2. Connect to your local MySQL Server.
3. Open or copy the contents of `schema.sql` from the GitHub repository.
4. Execute the SQL script using the lightning bolt button.
5. Check the output panel for successful execution.

The script creates the `helpdesk_db` database and the required tables.

The current schema also includes the Sprint 4 performance indexes.

## 5. Inserting Sample Data

After creating the database:

1. Open or copy the contents of `seed.sql`.
2. Execute the script in MySQL Workbench.
3. Check the output panel for successful execution.

**Important:** Run `seed.sql` only once after creating a fresh database. Running it again may cause duplicate entry errors.

The seed script uses predefined user and SLA policy IDs and is intended for a fresh database.

## 6. Verifying the Database

Open a new SQL query tab and execute:

```sql
USE helpdesk_db;

SHOW TABLES;
```

The following six tables should appear:

- Users
- SLA_Policies
- Tickets
- Change_Requests
- Audit_Logs
- Customer_Feedback

To verify the initial sample data, execute:

```sql
SELECT COUNT(*) AS total_users FROM Users;
SELECT COUNT(*) AS total_policies FROM SLA_Policies;
SELECT COUNT(*) AS total_tickets FROM Tickets;
SELECT COUNT(*) AS total_changes FROM Change_Requests;
SELECT COUNT(*) AS total_logs FROM Audit_Logs;
SELECT COUNT(*) AS total_feedback FROM Customer_Feedback;
```

Expected results immediately after a fresh installation:

| Table | Expected Record Count |
|---|---:|
| Users | 3 |
| SLA_Policies | 4 |
| Tickets | 4 |
| Change_Requests | 3 |
| Audit_Logs | 0 |
| Customer_Feedback | 0 |

Record counts may change after using the application.

## 7. Backend Database Configuration

The backend application should connect to the following database:

| Setting | Value |
|---|---|
| Host | localhost |
| Port | 3306 |
| Database | helpdesk_db |
| Username | Your MySQL username |
| Password | Your MySQL password |

In the `backend` folder, create a `.env` file, for example by copying `.env.example`, and configure the following variables:

- DB_HOST
- DB_PORT
- DB_USER
- DB_PASSWORD
- DB_NAME
- JWT_SECRET

The password hashes in `seed.sql` are placeholder values. Real password hashes must be generated before logging in with the test accounts.

After configuring `.env`, run the following commands inside the backend folder:

```bash
npm install
npm run seed:passwords
```

Test accounts after seeding passwords:

| Role | Email | Test Password |
|---|---|---|
| Employee | ahmet@iku.edu.tr | Emp123! |
| Technician | mehmet@iku.edu.tr | Tech123! |
| Administrator | elif@iku.edu.tr | Admin123! |

These accounts are intended for local development and demonstration only.

Database credentials must be stored in the backend `.env` file.

Do not upload real database passwords, JWT secrets, or `.env` files to GitHub.

## 8. Sprint 4 Index Migration

The current `schema.sql` includes the following performance indexes:

- idx_tickets_user_id
- idx_tickets_assigned_to
- idx_tickets_created_at
- idx_audit_logs_entity
- idx_feedback_submitted_rating

For an existing database created with the older schema, inspect the existing indexes before applying `migrations_sprint4.sql`.

The migration script should only be executed when the corresponding indexes are missing.

**Important:** Do not execute the migration script after a fresh installation using the current schema.

Creating an index that already exists may cause a Duplicate key name error.

## 9. Creating the Performance Test Database

Performance tests must be performed separately from the main database.

### 9.1 Create the Test Database

1. Open a new query tab in MySQL Workbench.
2. Copy the contents of `schema.sql` into the query tab.
3. Replace the database name `helpdesk_db` with `helpdesk_test_db` in the copied script.
4. Execute the modified script.

Do not change the original schema.sql file in the GitHub repository for this step.

### 9.2 Insert Sample Data

1. Copy the contents of `seed.sql` into a new query tab.
2. Change the USE statement to:

```sql
USE helpdesk_test_db;
```

3. Execute the modified script.

The test database should contain the same initial sample records as the main database.

### 9.3 Insert Performance Test Records

Open the current `seed_perf.sql` file from GitHub.

Verify that the script starts with:

```sql
USE helpdesk_test_db;
```

Execute the script in MySQL Workbench.

The script creates 210 synthetic performance tickets with ticket numbers starting with PERF-.

The response and resolution deadlines are calculated using the corresponding SLA policy values in calendar minutes.

### 9.4 Verify Performance Records

```sql
USE helpdesk_test_db;

SELECT
    COUNT(*) AS total_tickets,
    SUM(CASE WHEN ticket_number LIKE 'PERF-%'
        THEN 1 ELSE 0 END) AS performance_tickets
FROM Tickets;
```

Expected results after a fresh test installation:

| Total Tickets | Performance Tickets |
|---:|---:|
| 214 | 210 |

## 10. Performance Testing

Use EXPLAIN and EXPLAIN ANALYZE to inspect query execution plans and measure SQL execution times.

Example:

```sql
USE helpdesk_test_db;

EXPLAIN ANALYZE
SELECT *
FROM Tickets
WHERE user_id = 1;
```

Detailed performance test results, index verification, and SLA consistency checks are documented in:

`docs/DB_Performance_Notes.md`

SQL execution time measurements do not represent complete application or API response times.

## 11. Performance Data Cleanup

The performance seed script must not be executed repeatedly without removing existing synthetic records.

Before deleting records, verify the selected database and check for related test data.

Create a backup if the test data needs to be preserved.

```sql
USE helpdesk_test_db;

START TRANSACTION;

DELETE FROM helpdesk_test_db.Tickets
WHERE ticket_number LIKE 'PERF-%';

SELECT ROW_COUNT() AS deleted_tickets;

SELECT COUNT(*) AS remaining_tickets
FROM helpdesk_test_db.Tickets;
```

For the initial performance test dataset, the expected results are:

- Deleted performance tickets: 210
- Remaining tickets: 4

If the results are correct, execute:

```sql
COMMIT;
```

If the results are incorrect, execute:

```sql
ROLLBACK;
```

Related records may also be deleted through foreign key cascade rules.

Never delete normal development or demonstration records during performance test cleanup.

## 12. Database Backup

MySQL Workbench can be used to create database backups.

1. Open Administration.
2. Select Data Export.
3. Select the required database and its tables.
4. Select Dump Structure and Data.
5. Select Export to Self-Contained File.
6. Enable Include Create Schema.
7. Start the export.
8. Verify that the export completed successfully.

Backups should be created before important database changes and cleanup operations.

Database backups containing sensitive information must not be uploaded to a public repository.

## 13. Troubleshooting

**Connection refused:**

- Make sure the MySQL Server service is running.
- Check the host and port settings.

**Access denied:**

- Check your MySQL username and password.
- Verify database access permissions.

**Unknown database:**

- Make sure the schema script was executed successfully.
- Verify the selected database name.

**Duplicate entry error:**

- Check whether seed.sql has already been executed.
- Check whether performance records already exist before running seed_perf.sql.

**Duplicate key name:**

- Check whether the performance indexes already exist.
- Do not execute the migration script unnecessarily.

**Unknown temporary table warning:**

- DROP TEMPORARY TABLE IF EXISTS may generate a warning if the temporary table does not exist.
- This warning does not prevent the performance seed script from continuing.

**Incorrect dashboard or KPI values:**

- Check whether synthetic performance records were accidentally inserted into the main database.
- Keep performance testing separate from development and demonstration data.

## 14. Setup Checklist

### Main Database

- [ ] MySQL Server installed and running.
- [ ] MySQL Workbench connected.
- [ ] schema.sql executed successfully.
- [ ] seed.sql executed successfully.
- [ ] All six database tables verified.
- [ ] Performance indexes verified.
- [ ] Backend database connection settings configured.
- [ ] Test account password hashes generated.
- [ ] Main database free of synthetic performance records.

### Performance Test Database

- [ ] Separate helpdesk_test_db database created.
- [ ] Current schema installed.
- [ ] Initial sample data inserted.
- [ ] 210 performance records inserted.
- [ ] Total ticket count verified.
- [ ] Index usage verified.
- [ ] SLA data consistency verified.
- [ ] Performance test results documented.

## 15. Clean Installation and Integration Verification

**Test Date:** 12.12.2026

**Project:** SDS-07 – Zero Warnings

### 15.1 Clean Database Installation

A separate database named `helpdesk_clean_db` was used to verify the installation process without modifying the main development database.

The installation procedure includes:

1. Download the project from the GitHub repository.
2. Open MySQL Workbench.
3. Create the clean database using a local copy of the current schema.sql script.
4. Insert the initial sample data into the clean database.
5. Configure the backend .env file with DB_NAME=helpdesk_clean_db.
6. Install the backend dependencies using npm install.
7. Generate the test account password hashes using npm run seed:passwords.
8. Start the backend application.

The original database scripts in the GitHub repository should remain unchanged during this process.

### 15.2 Backend Connection Verification

The backend health endpoint was checked using:

http://localhost:3000/api/health

The endpoint returned:

- Application status: ok
- Database status: up

This confirmed that the backend application could successfully connect to the clean database.

### 15.3 Frontend Configuration

Open a separate terminal inside the frontend folder and execute:

```bash
npx http-server -p 8080 -a 127.0.0.1
```

Open the following address in the browser:

http://127.0.0.1:8080/login.html

Both the backend and frontend servers must remain running.

If a CORS error occurs, configure the backend .env file with:

```env
CORS_ORIGIN=http://127.0.0.1:8080
```

Restart the backend after modifying the environment configuration.

### 15.4 Integration Test Results

| Verification | Result |
|---|---|
| Clean database installation | PASS |
| Backend database connection | PASS |
| API health endpoint | PASS |
| Frontend accessibility | PASS |
| Employee login | PASS |
| Technician login | PASS |
| Administrator login | PASS |
| Change request listing | PASS |
| Dashboard data retrieval | PASS |
| Automated backend smoke tests | PASS |

The automated smoke test completed successfully and reported that all tests passed.

The smoke tests created additional test records in the clean database. Therefore, record counts after testing may differ from the initial seed data counts.

### 15.5 Test Evidence

Clean installation and integration test evidence is available in:

[Clean Installation Test Evidence](evidence/Clean_Install/)

### 15.6 Clean Installation Checklist

- [x] Separate clean database created.
- [x] Database schema installed.
- [x] Initial sample data inserted.
- [x] Backend dependencies installed.
- [x] Database connection verified.
- [x] Frontend server started.
- [x] CORS configuration verified.
- [x] Employee login verified.
- [x] Technician login verified.
- [x] Administrator login verified.
- [x] Automated smoke tests completed successfully.
- [x] Test evidence uploaded to GitHub.

### 15.7 Conclusion

The clean installation and integration verification were successfully completed on 12.12.2026.

The results demonstrate that the application can be installed and connected to a separate MySQL database in the tested local environment.

These results do not constitute full production deployment or load testing verification.


# SDS-07 – SLA Calculation Logic

**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Standard:** ISO 9001:2015  
**Responsible:** Gülçin Hacıimam – Quality Assurance & Process Specialist  
**Version:** 1.3

## 1. Purpose

This document describes the SLA deadline and business-time calculations, ticket SLA status, and background warning/escalation monitoring in the current SDS-07 repository.

## 2. Priority resolution targets

The current `backend/src/config/slaPolicies.js` defines these resolution targets for the SLA service:

| Priority | Resolution target | Business minutes |
|---|---:|---:|
| Low | 16 hours | 960 |
| Medium | 8 hours | 480 |
| High | 4 hours | 240 |
| Critical | 2 hours | 120 |

These are business-hour targets, not ordinary elapsed-clock durations.

## 3. Business calendar

The current `backend/src/services/slaService.js` defines:

- Working days: Monday to Friday
- Working hours: 09:00–18:00
- Daily working time: 9 hours
- Timezone conversion: Europe/Istanbul wall-clock time (implemented using a UTC+3 offset)
- Saturday and Sunday: excluded

The database connection stores and reads DATETIME values using UTC settings. The SLA service converts timestamps for its Istanbul business-hour calculations.

## 4. Deadline calculation

When a ticket is created, the ticket controller calls `calculateSlaDeadline(createdAt, priority)`. The service adds the configured business minutes to the creation time while skipping non-working periods.

Example: a High priority ticket is created on Monday at 16:00.

- Monday 16:00–18:00: 2 business hours
- Tuesday 09:00–11:00: 2 business hours
- Calculated deadline: Tuesday at 11:00

This example assumes Monday and Tuesday are normal working days and no public-holiday calendar is applied.

## 5. Business-minute calculation

`calculateBusinessMinutes(startDate, endDate)`:

1. Validates both date values.
2. Converts them to the service's Istanbul wall-clock representation.
3. Returns zero when the end is not later than the start.
4. Iterates through the covered dates.
5. Counts only Monday–Friday intervals between 09:00 and 18:00.
6. Excludes nights and weekends.

`addBusinessMinutes(startDate, minutes)` moves the start into business hours and adds the requested number of minutes without counting non-working periods.

## 6. SLA status returned by the service

`getSlaStatus()` calculates the elapsed business minutes, remaining business minutes, percentage elapsed, deadline, and status. The service starts with the default values in `backend/src/config/slaPolicies.js`. When `refreshPolicies()` successfully reads active rows from `SLA_Policies`, it updates the in-memory resolution targets and per-priority warning/escalation thresholds. If the database read fails, the last valid in-memory values are retained; priorities without an active valid database row are reset to their configured defaults.

The application entry point calls `refreshPolicies(pool)` after the database connection check and schedules another refresh every five minutes. The default values remain the fallback values, not the only values used at runtime.

| Status | Current service condition |
|---|---|
| `ON_TRACK` | Below the configured warning threshold |
| `WARNING` | Warning threshold reached, but configured escalation threshold not yet reached |
| `ESCALATED` | The raw elapsed-business-time percentage reaches or exceeds the configured escalation threshold for the ticket priority (100% by default) |

The returned object includes `slaDeadline`, `totalMinutes`, `elapsedMinutes`, `remainingMinutes`, `percentageElapsed`, `slaStatus`, `warning`, and `escalated`.

## 7. Background warning and escalation worker

The background monitor is implemented in `backend/src/services/slaWorker.js` and is started by `backend/src/app.js` when the application is initialized.

The worker scans tickets with status `Open`, `In Progress`, or `Pending` and no `resolved_at` value. It reads the ticket's `SLA_Policies` row and uses:

- `resolution_time_minutes`
- `warning_threshold_percent`
- `escalation_threshold_percent`

If a policy threshold is missing or evaluates to zero, the worker falls back to 75% for warning and 100% for initial escalation. The Level 3 threshold is calculated as the escalation threshold plus 50 percentage points.

| Consumption using worker policy | Worker action |
|---|---|
| Below warning threshold | No warning/escalation action |
| At/above warning threshold | Set `sla_warning_sent = TRUE` and write `SLA_WARNING_75_PERCENT` once |
| At/above escalation threshold | Set `is_escalated = TRUE`, advance escalation level to at least 2, and write `SLA_ESCALATED_LEVEL_2` |
| At/above escalation threshold + 50 percentage points | Advance escalation level to 3 and write `SLA_ESCALATED_LEVEL_3` |

With the default escalation threshold of 100%, Level 3 is reached at 150% consumption. The maximum level implemented is 3. The worker writes its state changes and audit records within a database transaction and locks the ticket row before updating it.

## 8. Worker polling interval

The environment variable `SLA_WORKER_INTERVAL_MS` controls the polling interval:

- Default: 60,000 ms (60 seconds)
- Minimum: 15,000 ms (15 seconds)
- Values below the minimum are raised to 15,000 ms.
- If the value is missing, invalid, or zero, the default is used.

The worker performs one check immediately when started and then uses the configured interval. A running guard prevents overlapping checks.

## 9. SLA-related endpoints

`GET /api/sla/alerts` requires authentication and is available to Technician and Administrator roles. It returns tickets whose calculated status is `WARNING` or `ESCALATED`, including ticket number, priority, status, remaining minutes, escalation level, resolution deadline, and percentage elapsed.

## 10. Important implementation alignment note

The current repository uses the database policy values in more than one way, and the policy source must be considered during final acceptance:

1. `ticketController.js` reads the first active policy row for the ticket priority. It uses that row's `response_time_minutes` for `response_due_at` and stores its `sla_policy_id` on the ticket.
2. `app.js` calls `slaService.refreshPolicies(pool)` after the database connection check and every five minutes afterward. This updates the in-memory `SLA_POLICIES` resolution targets and the warning/escalation thresholds used by `calculateSlaDeadline()` and `getSlaStatus()`.
3. `slaWorker.js` reads `resolution_time_minutes` and threshold percentages from the policy row linked to each ticket through `Tickets.sla_policy_id`. It skips a ticket if its linked policy has no valid positive resolution duration. Missing/zero warning and escalation thresholds fall back to 75% and 100% respectively. Level 3 is the configured escalation threshold plus 50 percentage points.

**Policy-update consideration:** the service status/deadline calculation uses the latest refreshed policy for a priority, while the worker uses the policy row linked to each existing ticket. If a policy is edited after tickets have been created, those two paths can use different policy versions for existing tickets. This must be checked by the project team and tested before claiming complete alignment. Do not state that every existing ticket is guaranteed to use an identical policy snapshot in both paths.

## 11. Code references

| File | Responsibility |
|---|---|
| `backend/src/config/slaPolicies.js` | Default priority durations and warning/escalation thresholds used as fallback values |
| `backend/src/services/slaService.js` | Business-time calculation, deadline, and ticket SLA status |
| `backend/src/services/slaWorker.js` | Periodic database-backed warning/escalation monitor |
| `backend/src/controllers/ticketController.js` | Ticket creation and resolution deadline assignment |
| `backend/src/controllers/slaController.js` | SLA alerts response |
| `backend/src/routes/slaRoutes.js` | SLA alerts authentication and role authorization |
| `backend/src/app.js` | Starts the worker |

## 12. Verification checklist

- [ ] Confirm each priority's configured business-minute target.
- [ ] Verify a deadline that crosses the 18:00 closing time.
- [ ] Verify a deadline that crosses a weekend.
- [ ] Verify the 75% warning event and that it is not duplicated.
- [ ] Verify Level 2 escalation at the configured threshold.
- [ ] Verify Level 3 escalation at threshold + 50 percentage points.
- [ ] Verify resolved tickets are not processed by the background worker.
- [ ] Verify Technician and Administrator access to `/api/sla/alerts` and Employee denial.
- [ ] Confirm active database policy values are loaded by `refreshPolicies()` and are reflected in ticket deadline/status calculations.
- [ ] Confirm the worker uses the policy linked to each ticket and document/test behavior when a policy is missing or changed after ticket creation.
- [ ] Confirm database read failure retains the last valid service values and that missing/invalid priority rows use configured defaults.

## 13. Conclusion

The current implementation provides business-time deadline calculation, SLA status information, database policy refresh with configured defaults, a periodic background worker, warning and escalation audit events, and a role-protected SLA alerts endpoint. Final acceptance requires executed tests, including the policy-update consideration described in Section 10. This document describes implementation behavior; it does not mark unexecuted acceptance tests as passed.

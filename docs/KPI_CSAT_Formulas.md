
# SDS-07 – KPI & CSAT Formulas

**Project:** IT Service Desk and Process Tracking System  
**Project Code:** SDS-07  
**Responsible:** Gülçin Hacıimam – Quality Assurance & Process Specialist  
**Version:** 1.2

## 1. Purpose

This document defines the KPI and customer-satisfaction calculations returned by the current SDS-07 backend implementation. The calculations are implemented primarily in `backend/src/controllers/kpiController.js`, `backend/src/models/ticketModel.js`, `backend/src/models/feedbackModel.js`, and `backend/src/services/slaService.js`.

## 2. MTTR (Mean Time to Resolution)

MTTR is the average business time between ticket creation and resolution for tickets whose status is `Resolved` or `Closed` and whose `resolved_at` value is present.

```text
MTTR (business minutes) = Sum of business minutes from created_at to resolved_at
                          / Number of resolved/closed tickets with resolved_at
```

The calculation uses `slaService.calculateBusinessMinutes()`. The business calendar in the service is Monday–Friday, 09:00–18:00, using its Europe/Istanbul wall-clock conversion. The API also returns hours:

```text
MTTR (hours) = MTTR (business minutes) / 60
```

Both values are rounded to two decimal places. If there are no qualifying resolved tickets, the API returns `null` for MTTR fields.

## 3. SLA Compliance Rate

The current KPI implementation uses:

```text
SLA Compliance (%) = resolved_on_time
                     / (resolved_tickets + open_overdue_tickets)
                     * 100
```

Where:

- `resolved_on_time`: tickets with status `Resolved` or `Closed`, a non-null `resolved_at`, a non-null `resolution_due_at`, and `resolved_at <= resolution_due_at`.
- `resolved_tickets`: all tickets with status `Resolved` or `Closed`.
- `open_overdue_tickets`: tickets with status `Open`, `In Progress`, or `Pending`, a non-null `resolution_due_at`, and `resolution_due_at < NOW()`.

The result is rounded to two decimal places. If the denominator is zero, the API returns `null` rather than 0.

## 4. CSAT (Customer Satisfaction Score)

Users submit a satisfaction rating from 1 to 5 after their ticket has been marked `Resolved` or `Closed`.

```text
Average CSAT = AVG(Customer_Feedback.satisfaction_rating)
```

The API returns:

- `total_feedback`: number of feedback records
- `average_csat`: average rating rounded to two decimal places, or `null` if no feedback exists

Validation and access rules in the current implementation:

- Rating must be an integer from 1 through 5.
- Only the owner of the ticket may submit feedback.
- The ticket must be `Resolved` or `Closed`.
- Only one feedback record is accepted per ticket.
- Optional comments must be text and may not exceed 5,000 characters.
- Feedback insertion and the corresponding `Audit_Logs` entry are performed in one database transaction.

## 5. FCR (First Contact Resolution)

The current implementation uses `escalation_level = 1` as the project's FCR proxy:

```text
FCR (%) = Resolved/Closed tickets with escalation_level = 1
          / All Resolved/Closed tickets
          * 100
```

Both numerator and denominator use tickets with status `Resolved` or `Closed`. If there are no resolved/closed tickets, the API returns `null` (display as N/A). This is a project-specific proxy and should not be interpreted as a universal definition of first-contact resolution.

## 6. KPI API

`GET /api/kpi` is restricted to the Administrator role and requires a valid JWT.

The response includes:

- `total_tickets`
- `open_tickets`
- `resolved_tickets`
- `resolved_this_month`
- `sla_compliance_percent`
- `mttr_minutes`
- `mttr_hours`
- `fcr_percent`
- `total_feedback`
- `average_csat`
- `generated_at`

## 7. CSAT endpoints

### Submit feedback

`POST /api/tickets/:id/feedback` requires an authenticated ticket owner.

Example request body:

```json
{
  "satisfaction_rating": 5,
  "comments": "Problem hızlı çözüldü."
}
```

### List feedback results

`GET /api/feedback` is restricted to the Administrator role and returns feedback records with ticket number, rating, comments, and submission date.

## 8. Implementation references

| Responsibility | File |
|---|---|
| KPI calculations and response | `backend/src/controllers/kpiController.js` |
| Ticket KPI SQL counts | `backend/src/models/ticketModel.js` |
| Feedback storage and average | `backend/src/models/feedbackModel.js` |
| Feedback validation and submission | `backend/src/controllers/feedbackController.js` |
| Business-minute calculation | `backend/src/services/slaService.js` |
| KPI route and access control | `backend/src/routes/kpiRoutes.js` |
| Feedback routes and access control | `backend/src/routes/feedbackRoutes.js`, `backend/src/routes/feedbackResultsRoutes.js` |

## 9. Verification notes and limitations

- KPI endpoints must be checked with an Administrator token; Employee and Technician access should be denied by the route authorization middleware.
- `resolved_this_month` uses the current UTC month start in the KPI controller and `resolved_at` in the database query.
- The FCR calculation is an agreed implementation proxy based on `escalation_level = 1`.
- The SLA service starts with the configured priority defaults, then `app.js` refreshes its in-memory resolution targets and warning/escalation thresholds from active `SLA_Policies` rows at startup and every five minutes. The background worker reads the policy row linked to each ticket. If a policy is edited after a ticket is created, the service may use the latest policy for that priority while the worker continues using the ticket-linked policy row. Verify this policy-update scenario with the integrated build before claiming that all existing tickets use an identical policy snapshot.
- No numerical KPI result should be reported as a project result without identifying the dataset and the time the API was queried.

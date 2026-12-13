# IT Service Desk (SDS-07) — Final Presentation Demo Scenario & UI Evidence List

## 1. Demo Workflow (Live Presentation Scenario)

1. **Step 1 — Sign In & Role-Based Authentication (`login.html`):**
   * Open `http://127.0.0.1:5500/login.html`.
   * Click the **Employee** (`ahmet@iku.edu.tr` / `Emp123!`) autofill button and sign in; verify that the user's name (`Ahmet Çalışan`) appears in the top-right header.
   * *Screenshot:* `01-login-screen.png`

2. **Step 2 — Creating an Incident Ticket (`create-ticket.html`):**
   * Select **Incident** on the **Create Ticket** page, choose Category (`Hardware`), Priority (`High`), enter Subject and Description, and submit the ticket.
   * Verify that the SLA target resolution time (`4 hours`) updates dynamically on the right panel based on priority.
   * *Screenshot:* `02-create-incident.png`

3. **Step 3 — Live Dashboard, KPIs & SLA Alerts (`dashboard.html`):**
   * Sign in with the **Technician** (`mehmet@iku.edu.tr` / `Tech123!`) account and open **My Tickets**.
   * Review the 4 KPI cards populated via `GET /api/kpi` and the live alerts panel via `GET /api/sla/alerts`.
   * Click **İşleme Al (`In Progress`)** and **Çözüldü (`Resolved`)** in the Technician Actions column to demonstrate `PATCH /api/tickets/:id/status` integration.
   * *Screenshot:* `03-dashboard-kpi-sla.png`

4. **Step 4 — Change Request Lifecycle (`create-ticket.html` -> `change-requests.html`):**
   * Select **Change Request** on the **Create Ticket** page to reveal the **Justification**, **Impact**, and **Risk Level** fields and submit via `POST /api/change-requests`.
   * Sign in as **Administrator** (`elif@iku.edu.tr` / `Admin123!`) and open `change-requests.html` to review requests (`GET /api/change-requests`).
   * Demonstrate approval (`Approved`) for pending requests and implementation status updates (`Implemented` / `Failed`) via `PATCH /api/change-requests/:id/status`.
   * *Screenshots:* `04-create-change-request.png`, `05-change-requests-list.png`

5. **Step 5 — Customer Satisfaction Survey / CSAT (`feedback.html`):**
   * Select a resolved ticket, choose a 1–5 star rating, enter comments, and submit the feedback form (ISO 9001 Clause 9.1.2).
   * *Screenshot:* `06-csat-feedback-survey.png`

---

## 2. Cross-Browser & Responsive Compatibility Checklist (NFR-01, NFR-06)

* **Google Chrome (Desktop & Narrow Viewports 375px–768px):** Sidebar wraps cleanly on narrow screens without horizontal overflow, and tables scroll smoothly via `overflow-x: auto`.
* **Microsoft Edge:** Form controls, star rating buttons, and status badges render consistently.
* **Mozilla Firefox:** Font smoothing (`-moz-osx-font-smoothing`), flexbox, and CSS grid layouts display properly.
* **Session Timeout Handling (`401` / Expired JWT):** Expired tokens are automatically cleared and users are redirected to `login.html?expired=1` with a session expiration notice.

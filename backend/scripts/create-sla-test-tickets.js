// Creates isolated SLA acceptance-test tickets. Requires a dedicated test DB.
// Usage: npm run sla:testdata
// Cleanup: node scripts/create-sla-test-tickets.js --cleanup
require('dotenv').config();
const { pool } = require('../src/config/db');
const slaService = require('../src/services/slaService');

const PREFIX = 'WP21-SLA-';
const DB_NAME = process.env.DB_NAME || 'helpdesk_db';

function assertTestDatabase() {
  if (!/(^|[_-])(test|testing)([_-]|$)/i.test(DB_NAME)) {
    throw new Error(`Safety stop: DB_NAME="${DB_NAME}" is not clearly a test database. Set DB_NAME=helpdesk_test_db first.`);
  }
}

function isWorkingDay(date) {
  const day = date.getUTCDay(); // date contains Istanbul wall-clock fields as UTC fields
  return day >= 1 && day <= 5;
}

function previousWorkingEndpoint(now) {
  const local = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const dayStart = new Date(local);
  dayStart.setUTCHours(9, 0, 0, 0);
  const dayEnd = new Date(local);
  dayEnd.setUTCHours(18, 0, 0, 0);

  if (!isWorkingDay(local) || local < dayStart) {
    local.setUTCHours(18, 0, 0, 0);
    do {
      local.setUTCDate(local.getUTCDate() - 1);
    } while (!isWorkingDay(local));
    local.setUTCHours(18, 0, 0, 0);
    return local;
  }
  if (local > dayEnd) local.setTime(dayEnd.getTime());
  return local;
}

function subtractBusinessMinutes(now, minutes) {
  let cursor = previousWorkingEndpoint(now);
  let remaining = minutes;

  while (remaining > 0) {
    if (!isWorkingDay(cursor)) {
      do { cursor.setUTCDate(cursor.getUTCDate() - 1); } while (!isWorkingDay(cursor));
      cursor.setUTCHours(18, 0, 0, 0);
    }

    const start = new Date(cursor);
    start.setUTCHours(9, 0, 0, 0);
    const available = Math.max(0, (cursor.getTime() - start.getTime()) / 60000);

    if (remaining <= available) {
      cursor = new Date(cursor.getTime() - remaining * 60000);
      remaining = 0;
    } else {
      remaining -= available;
      do { cursor.setUTCDate(cursor.getUTCDate() - 1); } while (!isWorkingDay(cursor));
      cursor.setUTCHours(18, 0, 0, 0);
    }
  }

  // Convert Istanbul wall-clock fields back to UTC.
  return new Date(cursor.getTime() - 3 * 60 * 60 * 1000);
}

async function cleanup() {
  assertTestDatabase();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [tickets] = await conn.query(
      'SELECT ticket_id, sla_policy_id FROM Tickets WHERE ticket_number LIKE ?', [`${PREFIX}%`]
    );
    if (tickets.length) {
      const ids = tickets.map((row) => row.ticket_id);
      const placeholders = ids.map(() => '?').join(',');
      await conn.query(
        `DELETE FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id IN (${placeholders})`, ids
      );
      await conn.query(`DELETE FROM Tickets WHERE ticket_id IN (${placeholders})`, ids);
    }
    await conn.query('DELETE FROM SLA_Policies WHERE policy_name LIKE ?', [`${PREFIX}%`]);
    await conn.commit();
    console.log(`Cleaned ${tickets.length} WP-21 SLA test ticket(s) and their test policies from ${DB_NAME}.`);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function create() {
  assertTestDatabase();
  const conn = await pool.getConnection();
  try {
    const [[employee]] = await conn.query(
      "SELECT user_id FROM Users WHERE role = 'Employee' AND is_active = TRUE ORDER BY user_id LIMIT 1"
    );
    if (!employee) throw new Error('No active Employee exists in the test database. Run the test seed first.');

    const [[existing]] = await conn.query(
      'SELECT COUNT(*) AS total FROM Tickets WHERE ticket_number LIKE ?', [`${PREFIX}%`]
    );
    if (Number(existing.total) > 0) {
      throw new Error(`Existing ${PREFIX} tickets found. Run --cleanup before creating another set.`);
    }

    const now = new Date();
    const duration = 120;
    const cases = [
      { id: 'SLA-01', elapsed: 60, expected: 'below 75% warning threshold' },
      { id: 'SLA-02', elapsed: 90, expected: '75% warning threshold' },
      { id: 'SLA-03', elapsed: 120, expected: '100% Level 2 escalation threshold' },
      { id: 'SLA-04', elapsed: 180, expected: '150% Level 3 escalation threshold' }
    ];

    for (const test of cases) {
      const policyName = `${PREFIX}${test.id}`;
      const [policyResult] = await conn.query(
        `INSERT INTO SLA_Policies
          (policy_name, priority, response_time_minutes, resolution_time_minutes,
           warning_threshold_percent, escalation_threshold_percent, is_active)
         VALUES (?, 'High', 30, ?, 75, 100, TRUE)`, [policyName, duration]
      );
      const ticketNumber = `${PREFIX}${test.id}-${Date.now()}`;
      const createdAt = subtractBusinessMinutes(now, test.elapsed);
      const [ticketResult] = await conn.query(
        `INSERT INTO Tickets
          (ticket_number, user_id, assigned_to, sla_policy_id, title, description,
           category, priority, status, request_type, escalation_level,
           created_at, sla_warning_sent, is_escalated)
         VALUES (?, ?, NULL, ?, ?, ?, 'Software', 'High', 'Open', 'Incident', 1, ?, FALSE, FALSE)`,
        [ticketNumber, employee.user_id, policyResult.insertId,
          `WP-21 ${test.id}`, `Automated acceptance-test ticket for ${test.id}.`, createdAt]
      );
      console.log(`${test.id}: ticket=${ticketNumber}, ticket_id=${ticketResult.insertId}, created_at=${createdAt.toISOString()}, expected=${test.expected}`);
    }
    console.log(`Created ${cases.length} test tickets in ${DB_NAME}. Start/restart the API and inspect worker results after its configured scan interval.`);
    console.log('After evidence is collected, run: node scripts/create-sla-test-tickets.js --cleanup');
  } finally {
    conn.release();
  }
}

(async () => {
  try {
    if (process.argv.includes('--cleanup')) await cleanup();
    else await create();
  } catch (error) {
    console.error('[SLA test data] ERROR:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();

// WP-24 – Servis ve veritabanı seviyesindeki regresyon kontrolleri (Buse Baydilli)
// Postman koleksiyonu çalıştırıldıktan SONRA, aynı helpdesk_db üzerinde çalıştırın:
//   node docs/evidence/WP-24/scripts/regression-db-checks.js
// Kapsam: TC-01 (tam son tarih), TC-03, TC-04, TC-05, TC-06, TC-10, TC-23 (SLA_Policies değişikliği).
// Not: TC-23 SLA_Policies tablosunu geçici olarak değiştirir ve sonunda eski değerlere geri yükler.
const path = require('path');
const B = path.resolve(__dirname, '../../../../backend');
require(path.join(B, 'node_modules/dotenv')).config({ path: path.join(B, '.env') });
const { pool } = require(path.join(B, 'src/config/db'));
const sla = require(path.join(B, 'src/services/slaService'));
const worker = require(path.join(B, 'src/services/slaWorker'));

const results = [];
const check = (tc, name, expected, actual) => {
  const ok = JSON.stringify(expected) === JSON.stringify(actual);
  results.push({ tc, name, expected, actual, status: ok ? 'PASS' : 'FAIL' });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${tc}  ${name} (beklenen ${JSON.stringify(expected)}, gelen ${JSON.stringify(actual)})`);
};

// Şu andan geriye, tam olarak `minutes` mesai dakikası önceki zamanı bulur
function createdAtForElapsed(minutes, now = new Date()) {
  let lo = now.getTime() - 60 * 24 * 3600e3, hi = now.getTime();
  while (hi - lo > 1000) {
    const mid = Math.floor((lo + hi) / 2);
    if (sla.calculateBusinessMinutes(new Date(mid), now) > minutes) lo = mid; else hi = mid;
  }
  const d = new Date(hi); d.setSeconds(0, 0); return d;
}

async function insertTestTicket(conn, number, priority, createdAt) {
  const [[p]] = await conn.query('SELECT sla_policy_id FROM SLA_Policies WHERE priority = ? AND is_active = 1 LIMIT 1', [priority]);
  const [r] = await conn.query(
    `INSERT INTO Tickets (ticket_number, user_id, sla_policy_id, title, description, category, priority, status, request_type, escalation_level, created_at, resolution_due_at)
     VALUES (?, 1, ?, ?, 'WP-24 SLA worker testi', 'Other', ?, 'Open', 'Incident', 1, ?, ?)`,
    [number, p.sla_policy_id, `WP24 ${number}`, priority, createdAt, sla.calculateSlaDeadline(createdAt, priority)]);
  return r.insertId;
}
const ticketRow = async (id) => (await pool.query('SELECT sla_warning_sent, is_escalated, escalation_level FROM Tickets WHERE ticket_id = ?', [id]))[0][0];
const auditActions = async (id) => (await pool.query("SELECT action FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = ? ORDER BY log_id", [id]))[0].map((r) => r.action);

(async () => {
  const stamp = Date.now().toString().slice(-6);
  await sla.refreshPolicies(pool);

  // TC-01: Postman'da açılan en son Medium biletin kayıtlı son tarihi = created_at + 480 mesai dk
  const [[t1]] = await pool.query("SELECT ticket_number, created_at, resolution_due_at FROM Tickets WHERE priority='Medium' AND request_type='Incident' ORDER BY ticket_id DESC LIMIT 1");
  check('TC-01', `${t1.ticket_number} resolution_due_at = addBusinessMinutes(created_at, 480)`,
    sla.addBusinessMinutes(t1.created_at, 480).toISOString(), new Date(t1.resolution_due_at).toISOString());

  // TC-02: Politika süreleri
  check('TC-02', 'Low/Medium/High/Critical süreleri', { Low: 960, Medium: 480, High: 240, Critical: 120 },
    { Low: sla.SLA_POLICIES.Low, Medium: sla.SLA_POLICIES.Medium, High: sla.SLA_POLICIES.High, Critical: sla.SLA_POLICIES.Critical });

  // TC-03: Mesai dışı (Pzt 19:00-20:00 İstanbul) -> 0 dk; hafta sonu -> 0 dk
  check('TC-03', 'Mesai dışı 19:00-20:00 geçen mesai dk', 0, sla.calculateBusinessMinutes(new Date('2026-12-07T16:00:00Z'), new Date('2026-12-07T17:00:00Z')));
  check('TC-03', 'Cumartesi 10:00-14:00 geçen mesai dk', 0, sla.calculateBusinessMinutes(new Date('2026-12-12T07:00:00Z'), new Date('2026-12-12T11:00:00Z')));
  // TC-04: Mesai içi 09:00-18:00 -> 540 dk; Cuma 17:00 + 120 dk -> Pzt 10:00
  check('TC-04', 'Mesai içi 09:00-18:00 geçen mesai dk', 540, sla.calculateBusinessMinutes(new Date('2026-12-07T06:00:00Z'), new Date('2026-12-07T15:00:00Z')));
  check('TC-04', 'Cuma 17:00 + 120 mesai dk = Pzt 10:00 (İstanbul)', '2026-12-14T07:00:00.000Z', sla.addBusinessMinutes(new Date('2026-12-11T14:00:00Z'), 120).toISOString());

  // TC-05 / TC-06: Gerçek SLA worker
  const conn = await pool.getConnection();
  const idWarn = await insertTestTicket(conn, `WP24-W${stamp}`, 'Medium', createdAtForElapsed(0.8 * 480));
  const idL2 = await insertTestTicket(conn, `WP24-E${stamp}`, 'High', createdAtForElapsed(1.1 * 240));
  const idL3 = await insertTestTicket(conn, `WP24-X${stamp}`, 'High', createdAtForElapsed(1.6 * 240));
  conn.release();
  await worker.checkOpenTickets();
  let r = await ticketRow(idWarn);
  check('TC-05', '%80 Medium bilet: sla_warning_sent=1, escalation_level=1', [1, 1], [Number(r.sla_warning_sent), r.escalation_level]);
  check('TC-05', '%80 Medium bilet audit', ['SLA_WARNING_75_PERCENT'], await auditActions(idWarn));
  r = await ticketRow(idL2);
  check('TC-06', '%110 High bilet: is_escalated=1, level=2', [1, 2], [Number(r.is_escalated), r.escalation_level]);
  check('TC-06', '%110 High bilet audit', ['SLA_WARNING_75_PERCENT', 'SLA_ESCALATED_LEVEL_2'], await auditActions(idL2));
  r = await ticketRow(idL3);
  check('TC-06', '%160 High bilet: is_escalated=1, level=3', [1, 3], [Number(r.is_escalated), r.escalation_level]);
  check('TC-06', '%160 High bilet audit', ['SLA_WARNING_75_PERCENT', 'SLA_ESCALATED_LEVEL_3'], await auditActions(idL3));
  await worker.checkOpenTickets();
  check('TC-06', 'Worker ikinci çalıştırmada tekrar kayıt yazmaz', 2, (await auditActions(idL3)).length);

  // TC-10: Postman akışının bıraktığı audit kayıtları
  const [acts] = await pool.query('SELECT DISTINCT action FROM Audit_Logs');
  const have = acts.map((a) => a.action);
  for (const a of ['TICKET_CREATED', 'TICKET_ASSIGNED', 'STATUS_CHANGED', 'CUSTOMER_FEEDBACK_SUBMITTED', 'CHANGE_REQUEST_CREATED', 'CHANGE_REQUEST_STATUS_CHANGED'])
    check('TC-10', `Audit_Logs içinde ${a}`, true, have.includes(a));
  const [[u]] = await pool.query("SELECT COUNT(*) n FROM Audit_Logs WHERE action IN ('STATUS_CHANGED','CHANGE_REQUEST_STATUS_CHANGED') AND (user_id IS NULL OR action_timestamp IS NULL)");
  check('TC-10', 'Kullanıcı işlemi kayıtlarında user_id ve zaman damgası dolu', 0, u.n);

  // TC-23: SLA_Policies değişikliği (High 240 -> 120 dk, uyarı %75 -> %50)
  const [[orig]] = await pool.query("SELECT sla_policy_id, resolution_time_minutes, warning_threshold_percent FROM SLA_Policies WHERE priority='High' AND is_active=1 ORDER BY sla_policy_id LIMIT 1");
  try {
    await pool.query('UPDATE SLA_Policies SET resolution_time_minutes = 120, warning_threshold_percent = 50 WHERE sla_policy_id = ?', [orig.sla_policy_id]);
    const loaded = await sla.refreshPolicies(pool);
    check('TC-23', 'refreshPolicies: 4 politika DB\'den yüklendi', 4, loaded && loaded.loaded);
    check('TC-23', 'Yeni High süresi', 120, sla.SLA_POLICIES.High);
    const mon = new Date('2026-12-07T06:00:00Z');
    check('TC-23', 'Yeni High son tarihi (Pzt 09:00 + 120 dk = 11:00)', '2026-12-07T08:00:00.000Z', sla.calculateSlaDeadline(mon, 'High').toISOString());
    check('TC-23', '60/120 dk geçince durum WARNING (%50 eşik)', 'WARNING', sla.getSlaStatus({ id: 1, priority: 'High', createdAt: mon }, new Date('2026-12-07T07:00:00Z')).slaStatus);
    const c2 = await pool.getConnection();
    const idP = await insertTestTicket(c2, `WP24-P${stamp}`, 'High', createdAtForElapsed(0.6 * 120));
    c2.release();
    await worker.checkOpenTickets();
    const rp = await ticketRow(idP);
    check('TC-23', 'Worker yeni %50 eşiğiyle uyarı verir (%60 geçmiş)', [1, 1], [Number(rp.sla_warning_sent), rp.escalation_level]);
  } finally {
    await pool.query('UPDATE SLA_Policies SET resolution_time_minutes = ?, warning_threshold_percent = ? WHERE sla_policy_id = ?', [orig.resolution_time_minutes, orig.warning_threshold_percent, orig.sla_policy_id]);
    await sla.refreshPolicies(pool);
  }
  check('TC-23', 'Politika geri yüklendi (High 240)', 240, sla.SLA_POLICIES.High);

  const fail = results.filter((x) => x.status === 'FAIL').length;
  require('fs').writeFileSync(path.join(__dirname, '..', 'regression-db-checks.json'), JSON.stringify({ executed_at: new Date().toISOString(), total: results.length, failed: fail, results }, null, 2));
  console.log(`\nToplam ${results.length} kontrol, ${results.length - fail} PASS, ${fail} FAIL`);
  await pool.end();
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error('HATA', e); await pool.end(); process.exit(1); });

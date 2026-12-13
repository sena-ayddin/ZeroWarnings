// SLA kabul testleri (SLA-01..04) için test biletleri üretir.
// Kullanım:  node scripts/create-sla-test-tickets.js          -> 4 bilet ekler
//            node scripts/create-sla-test-tickets.js --cleanup -> SLA-TEST ile başlayan biletleri siler
// Bilet "mesai dakikası" olarak istenen yüzdede yaşlandırılır (Pzt-Cum 09-18, İstanbul),
// hafta sonu / mesai dışı çalıştırılsa bile doğru yüzdeyi verir.
// Sadece TEST veritabanında çalıştırın (.env içindeki DB_NAME).
require('dotenv').config();
const { pool } = require('../src/config/db');
const slaService = require('../src/services/slaService');

const PREFIX = 'SLA-TEST';
const PRIORITY = 'High';
// [kod, hedef yüzde, beklenen sonuç]
const CASES = [
  ['01', 50,  'SLA-01: uyarı yok'],
  ['02', 80,  'SLA-02: SLA_WARNING_75_PERCENT'],
  ['03', 110, 'SLA-03: SLA_ESCALATED_LEVEL_2'],
  ['04', 160, 'SLA-04: SLA_ESCALATED_LEVEL_3']
];

// Şu andan geriye doğru, tam 'minutes' mesai dakikası geçmiş bir başlangıç zamanı bulur.
function startForBusinessMinutes(minutes, now = new Date()) {
  let lo = now.getTime() - 60 * 24 * 3600 * 1000; // 60 gün öncesi
  let hi = now.getTime();
  for (let i = 0; i < 60; i++) {
    const mid = Math.floor((lo + hi) / 2);
    const elapsed = slaService.calculateBusinessMinutes(new Date(mid), now);
    if (elapsed > minutes) lo = mid; else hi = mid;
  }
  // saniye yuvarlama: dakikaya yuvarla
  return new Date(Math.round(hi / 60000) * 60000);
}

async function cleanup() {
  const [t] = await pool.query('SELECT ticket_id FROM Tickets WHERE ticket_number LIKE ?', [`${PREFIX}-%`]);
  const ids = t.map(r => r.ticket_id);
  if (ids.length) {
    await pool.query("DELETE FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id IN (?)", [ids]);
    await pool.query('DELETE FROM Tickets WHERE ticket_id IN (?)', [ids]);
  }
  console.log(`${ids.length} test bileti silindi.`);
}

async function main() {
  if (process.argv.includes('--cleanup')) return cleanup();

  const [[policy]] = await pool.query(
    'SELECT sla_policy_id, resolution_time_minutes, response_time_minutes FROM SLA_Policies WHERE priority = ? AND is_active = TRUE ORDER BY sla_policy_id LIMIT 1', [PRIORITY]);
  if (!policy) throw new Error(`${PRIORITY} için aktif SLA politikası yok.`);
  const [[user]] = await pool.query("SELECT user_id FROM Users WHERE role = 'Employee' ORDER BY user_id LIMIT 1");
  if (!user) throw new Error('Employee kullanıcı bulunamadı (seed.sql çalıştırıldı mı?).');
  const total = Number(policy.resolution_time_minutes);
  const now = new Date();
  const stamp = now.toISOString().slice(0, 16).replace(/[-:T]/g, '');

  console.log(`Politika: ${PRIORITY}, çözüm süresi ${total} mesai dk\n`);
  for (const [code, pct, label] of CASES) {
    const created = startForBusinessMinutes(total * pct / 100, now);
    const due = slaService.addBusinessMinutes(created, total);
    const number = `${PREFIX}-${code}-${stamp}`;
    const [res] = await pool.query(
      `INSERT INTO Tickets (ticket_number, user_id, sla_policy_id, title, description, category, priority,
                            status, request_type, created_at, response_due_at, resolution_due_at)
       VALUES (?, ?, ?, ?, ?, 'Hardware', ?, 'Open', 'Incident', ?, ?, ?)`,
      [number, user.user_id, policy.sla_policy_id, `SLA test %${pct}`, `${label} için hazırlanan test bileti`,
       PRIORITY, created, slaService.addBusinessMinutes(created, Number(policy.response_time_minutes)), due]);
    const check = slaService.calculateBusinessMinutes(created, now) / total * 100;
    console.log(`${number}  ticket_id=${res.insertId}  hedef %${pct}  ölçülen %${check.toFixed(1)}  -> ${label}`);
  }
  console.log('\nSLA worker en geç 60 sn içinde bu biletleri işler (API çalışıyor olmalı).');
  console.log('Kontrol: SELECT ticket_number, sla_warning_sent, is_escalated, escalation_level FROM Tickets WHERE ticket_number LIKE \'SLA-TEST-%\';');
  console.log("         SELECT entity_id, action FROM Audit_Logs WHERE action LIKE 'SLA_%' ORDER BY log_id DESC;");
}

if (require.main === module) {
  main().catch(e => { console.error('Hata:', e.message); process.exitCode = 1; }).finally(() => pool.end());
}
module.exports = { startForBusinessMinutes };
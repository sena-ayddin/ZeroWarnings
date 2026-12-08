const s = require('../src/services/slaService');
const assert = require('assert');
(async () => {
  // varsayılan
  assert.strictEqual(s.SLA_POLICIES.High, 240);
  const created = new Date('2026-12-07T06:00:00Z'); // Pzt 09:00 İstanbul
  const now = new Date('2026-12-07T08:00:00Z');     // 120 mesai dk geçti
  let r = s.getSlaStatus({ id: 1, priority: 'High', createdAt: created }, now);
  console.log('varsayılan High:', r.totalMinutes, r.percentageElapsed, r.slaStatus);
  assert.strictEqual(r.slaStatus, 'ON_TRACK');

  // DB: High 120 dk, uyarı %50 -> 120/120 = %100 -> ESCALATED
  const fake = { query: async () => [[
    { priority: 'High', resolution_time_minutes: 120, warning_threshold_percent: 50, escalation_threshold_percent: 100 },
    { priority: 'High', resolution_time_minutes: 999, warning_threshold_percent: 10, escalation_threshold_percent: 20 }, // ikinci kayıt yok sayılır
    { priority: 'Low', resolution_time_minutes: null, warning_threshold_percent: 75, escalation_threshold_percent: 100 }, // geçersiz -> varsayılan
    { priority: 'Bilinmeyen', resolution_time_minutes: 5 }
  ]] };
  const res = await s.refreshPolicies(fake);
  console.log('refresh:', res);
  assert.deepStrictEqual(res, { loaded: 1, fallback: 3 });
  assert.strictEqual(s.SLA_POLICIES.High, 120);
  assert.strictEqual(s.SLA_POLICIES.Low, 960);
  r = s.getSlaStatus({ id: 1, priority: 'High', createdAt: created }, now);
  console.log('DB High:', r.totalMinutes, r.percentageElapsed, r.slaStatus);
  assert.strictEqual(r.slaStatus, 'ESCALATED');
  // son tarih yeni süreye göre
  assert.strictEqual(s.calculateSlaDeadline(created, 'High').toISOString(), '2026-12-07T08:00:00.000Z');

  // uyarı eşiği: %50 -> 60 dk geçince WARNING (120 dk politika)
  r = s.getSlaStatus({ id: 1, priority: 'High', createdAt: created }, new Date('2026-12-07T07:05:00Z'));
  assert.strictEqual(r.slaStatus, 'WARNING');

  // DB hatası: değerler korunur
  const bad = { query: async () => { throw new Error('baglanti yok'); } };
  assert.strictEqual(await s.refreshPolicies(bad), null);
  assert.strictEqual(s.SLA_POLICIES.High, 120);

  // tablo boşalırsa varsayılana döner
  await s.refreshPolicies({ query: async () => [[]] });
  assert.strictEqual(s.SLA_POLICIES.High, 240);
  assert.strictEqual(s.getThresholds('High').warning, 75);
  console.log('TÜM SLA POLİTİKA TESTLERİ GEÇTİ');
})().catch(e => { console.error('HATA', e); process.exit(1); });
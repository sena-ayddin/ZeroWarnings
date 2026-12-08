// WP-24 – NFR-02 uygulama seviyesi yanıt süresi ölçümü (Buse Baydilli)
// Kullanım: backend helpdesk_test_db (seed_perf.sql yüklü) ile çalışırken
//   node docs/evidence/WP-24/scripts/perf-test.js [baseUrl] [sıralıİstek] [eşzamanlılık] [eşzamanlıİstekToplamı]
// Bağımlılık yok (Node 18+ yerleşik fetch). Sonuçları konsola ve JSON olarak yazar.
const BASE = process.argv[2] || 'http://localhost:3000/api';
const SEQ = Number(process.argv[3] || 100);
const CONC = Number(process.argv[4] || 10);
const CONC_TOTAL = Number(process.argv[5] || 200);
const TARGET_MS = 3000; // NFR-02

const USERS = {
  Administrator: ['elif@iku.edu.tr', 'Admin123!'],
  Technician: ['mehmet@iku.edu.tr', 'Tech123!'],
  Employee: ['ahmet@iku.edu.tr', 'Emp123!']
};

const ENDPOINTS = [
  { name: 'Bilet listesi (Administrator)', path: '/tickets', role: 'Administrator' },
  { name: 'Bilet listesi (Technician)', path: '/tickets', role: 'Technician' },
  { name: 'Bilet listesi (Employee)', path: '/tickets', role: 'Employee' },
  { name: 'KPI raporu', path: '/kpi', role: 'Administrator' },
  { name: 'SLA uyarıları', path: '/sla/alerts', role: 'Technician' },
  { name: 'Değişiklik talepleri', path: '/change-requests', role: 'Administrator' }
];

async function login([email, password]) {
  const r = await fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  if (!r.ok) throw new Error(`Giriş başarısız: ${email} (${r.status})`);
  return (await r.json()).token;
}

async function hit(url, token) {
  const t0 = process.hrtime.bigint();
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  const body = await r.text();
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { ms, status: r.status, bytes: body.length, body };
}

const pct = (arr, p) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)]; };
const stats = (arr) => ({
  n: arr.length,
  min: +Math.min(...arr).toFixed(1),
  avg: +(arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1),
  p95: +pct(arr, 95).toFixed(1),
  max: +Math.max(...arr).toFixed(1)
});

(async () => {
  const tokens = {};
  for (const [role, cred] of Object.entries(USERS)) tokens[role] = await login(cred);
  const health = await (await fetch(`${BASE}/health`)).json();
  const results = [];

  for (const ep of ENDPOINTS) {
    const url = BASE + ep.path;
    const token = tokens[ep.role];
    for (let i = 0; i < 5; i++) await hit(url, token); // ısınma

    const seq = []; const codes = new Set(); let count = null;
    for (let i = 0; i < SEQ; i++) {
      const r = await hit(url, token);
      seq.push(r.ms); codes.add(r.status);
      if (count === null) { try { const j = JSON.parse(r.body); count = j.count ?? (j.kpi ? j.kpi.total_tickets : null); } catch (_) {} }
    }

    const conc = []; let next = 0;
    const worker = async () => { while (next < CONC_TOTAL) { next++; const r = await hit(url, token); conc.push(r.ms); codes.add(r.status); } };
    const w0 = Date.now();
    await Promise.all(Array.from({ length: CONC }, worker));
    const wall = Date.now() - w0;

    const s = stats(seq); const c = stats(conc);
    const verdict = (Math.max(s.max, c.max) < TARGET_MS && [...codes].every((x) => x === 200)) ? 'PASS' : 'FAIL';
    results.push({ endpoint: `GET /api${ep.path}`, name: ep.name, role: ep.role, records: count, statuses: [...codes], sequential: s, concurrent: { ...c, concurrency: CONC, throughput_rps: +(CONC_TOTAL / (wall / 1000)).toFixed(1) }, verdict });
    console.log(`${verdict}  ${ep.name.padEnd(32)} kayıt=${count}  sıralı avg=${s.avg}ms p95=${s.p95}ms max=${s.max}ms | eşzamanlı(${CONC}) avg=${c.avg}ms p95=${c.p95}ms max=${c.max}ms`);
  }

  const out = { executed_at: new Date().toISOString(), base_url: BASE, database: health.database, node: process.version, sequential_requests: SEQ, concurrency: CONC, concurrent_requests: CONC_TOTAL, target_ms: TARGET_MS, results };
  require('fs').writeFileSync(require('path').join(__dirname, '..', 'perf-results.json'), JSON.stringify(out, null, 2));
  console.log(results.every((r) => r.verdict === 'PASS') ? '\nNFR-02: PASS (tüm uç noktalar 3 sn altında)' : '\nNFR-02: FAIL');
})().catch((e) => { console.error('HATA', e.message); process.exit(1); });

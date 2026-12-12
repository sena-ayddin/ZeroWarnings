#!/usr/bin/env node
'use strict';
/*
 * WP-21 SLA + CSAT aşamalı kabul testi çalıştırıcısı.
 * Uygulama kodunu ve dokümantasyonu değiştirmez; yalnızca docs/evidence/WP-21/ altına yazar.
 * Yalnızca helpdesk_test_db üzerinde çalışır.
 *
 *   node docs/evidence/WP-21/scripts/wp21-run.js <aşama 1-9> [--reset | --keep]
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');
const { createRequire } = require('module');

const TEST_DB = 'helpdesk_test_db';
const MAIN_DB = 'helpdesk_db';
const STAGE = Number(process.argv[2]);
const FLAGS = new Set(process.argv.slice(3));

function findRoot() {
  for (const start of [__dirname, process.cwd()]) {
    let dir = start;
    for (let i = 0; i < 8; i++) {
      if (fs.existsSync(path.join(dir, 'backend', 'package.json'))) return dir;
      dir = path.dirname(dir);
    }
  }
  throw new Error('Proje klasörü bulunamadı. Komutu proje kök klasöründe (backend klasörünün bulunduğu yerde) çalıştırın.');
}

const ROOT = findRoot();
const BACKEND = path.join(ROOT, 'backend');
const EV = path.join(ROOT, 'docs', 'evidence', 'WP-21');
const STATE_FILE = path.join(EV, 'state.json');

const SHOTS = {
  1: ['backend-health.png', 'MySQL bağlantısı ve backend health sonucu'],
  2: ['SLA-01-05-results.png', 'SLA-01 – SLA-05 sonuç tablosu'],
  3: ['SLA-06-role-access.png', 'SLA-06 rol bazlı erişim sonucu'],
  4: ['SLA-07-09-policy-tests.png', 'SLA-07 – SLA-09 politika testleri'],
  5: ['CSAT-01-07-api-results.png', 'CSAT-01 – CSAT-07 API sonuçları'],
  6: ['CSAT-08-role-access.png', 'CSAT-08 rol bazlı erişim sonucu'],
  7: ['CSAT-09-kpi-comparison.png', 'CSAT-09 KPI ve SQL karşılaştırması'],
  8: ['unit-test-results.png', 'Unit test çıktıları (kabul testi değildir)']
};

const TITLES = {
  'SLA-01': 'Uyarı eşiğinin altındaki ticket',
  'SLA-02': '%75 uyarı eşiği',
  'SLA-03': '%100 eskalasyon (Level 2)',
  'SLA-04': '%150 eskalasyon (Level 3)',
  'SLA-05': 'Resolved ticket yeniden eskale edilmez',
  'SLA-06': 'SLA alerts rol erişimi',
  'SLA-07': 'Aktif politika değişikliği API\'ye yansır',
  'SLA-08': 'Mevcut ticket\'ın bağlı politikası değişirse API / worker',
  'SLA-09': 'Eksik/geçersiz süreli politika worker tarafından atlanır',
  'CSAT-01': 'Geçerli puan ve yorum -> 201',
  'CSAT-02': 'Puan 0 -> 400',
  'CSAT-03': 'Puan 6 -> 400',
  'CSAT-04': 'Ondalıklı / metin puan -> 400',
  'CSAT-05': 'Açık ticket -> 409',
  'CSAT-06': 'Başkasının ticket\'ı -> 403',
  'CSAT-07': 'İkinci geri bildirim -> 409',
  'CSAT-08': 'Sonuçlara Administrator / Employee erişimi',
  'CSAT-09': 'KPI total_feedback / average_csat = SQL'
};

// ---------------------------------------------------------------- yardımcılar
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nowTr = () => new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Istanbul' });
const dbTime = (d) => d.toISOString().slice(0, 19).replace('T', ' ');
const say = (s = '') => console.log(s);
const step = (s) => console.log(`  ... ${s}`);

function out(rel, text) {
  const file = path.join(EV, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text.endsWith('\n') ? text : text + '\n', 'utf8');
}

let state = { results: {}, createdTicketIds: [], findings: {}, stages: {} };
function loadState() {
  if (fs.existsSync(STATE_FILE)) state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
}
function saveState() {
  fs.mkdirSync(EV, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function table(rows) {
  if (!Array.isArray(rows) || !rows.length) return '(0 satır)';
  const cols = Object.keys(rows[0]);
  const cell = (v) => (v === null ? 'NULL' : String(v).replace(/\r?\n/g, ' '));
  const widths = cols.map((c) => Math.max(c.length, ...rows.map((r) => cell(r[c]).length)));
  const line = '+' + widths.map((n) => '-'.repeat(n + 2)).join('+') + '+';
  const row = (vals) => '|' + vals.map((v, i) => ' ' + v.padEnd(widths[i]) + ' ').join('|') + '|';
  return [line, row(cols), line, ...rows.map((r) => row(cols.map((c) => cell(r[c])))), line, `(${rows.length} satır)`].join('\n');
}

// ---------------------------------------------------------------- ortam / DB
let mysql, dotenv, slaService, ENV, BASE, db;

function loadLibs() {
  const req = createRequire(path.join(BACKEND, 'package.json'));
  try {
    mysql = req('mysql2/promise');
    dotenv = req('dotenv');
  } catch {
    throw new Error('backend/node_modules eksik. Önce 1. aşamayı çalıştırın (npm install).');
  }
  slaService = require(path.join(BACKEND, 'src', 'services', 'slaService.js'));
}

function loadEnv() {
  const file = path.join(BACKEND, '.env');
  if (!fs.existsSync(file)) throw new Error('backend/.env yok. Önce 1. aşamayı çalıştırın.');
  const parsed = dotenv.parse(fs.readFileSync(file));
  if (parsed.DB_NAME !== TEST_DB) {
    throw new Error(`GÜVENLİK DURDURMASI: backend/.env içinde DB_NAME="${parsed.DB_NAME || ''}". DB_NAME=${TEST_DB} yapın ve tekrar çalıştırın.`);
  }
  ENV = { ...process.env, ...parsed, DB_NAME: TEST_DB };
  BASE = `http://localhost:${parsed.PORT || 3000}`;
}

async function connect(extra = {}) {
  const conn = await mysql.createConnection({
    host: ENV.DB_HOST || 'localhost', port: Number(ENV.DB_PORT) || 3306,
    user: ENV.DB_USER || 'root', password: ENV.DB_PASSWORD || '',
    charset: 'utf8mb4', dateStrings: true, ...extra
  });
  await conn.query("SET time_zone = '+00:00'");
  return conn;
}

async function openDb() {
  db = await connect({ database: TEST_DB });
  const [[r]] = await db.query('SELECT DATABASE() AS d');
  if (r.d !== TEST_DB) throw new Error(`GÜVENLİK DURDURMASI: bağlı veritabanı ${r.d}`);
}

const rowsOf = async (text, params = []) => (await db.query(text, params))[0];

async function sql(text, params = []) {
  const formatted = db.format(text, params).replace(/\s+/g, ' ').trim();
  const [rows] = await db.query(formatted);
  return { rows, text: `mysql> ${formatted};\n${table(rows)}\n` };
}

const TICKET_SQL = `SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at,
  resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at
  FROM Tickets WHERE ticket_id = ?`;
const AUDIT_SQL = `SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp
  FROM Audit_Logs WHERE entity_type = ? AND entity_id = ? ORDER BY log_id`;
const POLICY_SQL = `SELECT sla_policy_id, policy_name, priority, resolution_time_minutes,
  warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = ?`;

const ticketRow = async (id) => (await rowsOf(TICKET_SQL, [id]))[0];
const slaAudits = async (id) => (await rowsOf(AUDIT_SQL, ['Ticket', id])).filter((a) => a.action.startsWith('SLA_'));

function policyText(p) {
  return p ? `#${p.sla_policy_id} ${p.policy_name} (${p.priority}, ${p.resolution_time_minutes} dk, uyarı %${p.warning_threshold_percent}, eskalasyon %${p.escalation_threshold_percent})` : '(bağlı politika yok)';
}
const policyRow = async (id) => (id ? (await rowsOf(POLICY_SQL, [id]))[0] : null);

// Uygulamanın kendi mesai hesabını kullanarak "şu an X mesai dakikası geçmiş" olacak açılış zamanını bulur.
function createdAtFor(minutes) {
  const now = new Date();
  let lo = now.getTime() - 45 * 86400000;
  let hi = now.getTime();
  while (hi - lo > 500) {
    const mid = (lo + hi) / 2;
    if (slaService.calculateBusinessMinutes(new Date(mid), now) > minutes) lo = mid;
    else hi = mid;
  }
  return new Date(Math.floor(lo / 1000) * 1000);
}

async function userIdByRole(role) {
  const r = await rowsOf('SELECT user_id FROM Users WHERE role = ? AND is_active = TRUE ORDER BY user_id LIMIT 1', [role]);
  if (!r.length) throw new Error(`Aktif ${role} kullanıcısı yok`);
  return r[0].user_id;
}

async function insertPolicy(name, minutes, active = true) {
  const [r] = await db.query(
    `INSERT INTO SLA_Policies (policy_name, priority, response_time_minutes, resolution_time_minutes,
       warning_threshold_percent, escalation_threshold_percent, is_active) VALUES (?, 'High', 30, ?, 75, 100, ?)`,
    [name, minutes, active]);
  return r.insertId;
}

async function insertSlaTicket(tag, policyId, elapsed) {
  const number = `WP21-SLA-${tag}-${Date.now()}`;
  const [r] = await db.query(
    `INSERT INTO Tickets (ticket_number, user_id, sla_policy_id, title, description, category, priority,
       status, request_type, escalation_level, created_at, sla_warning_sent, is_escalated)
     VALUES (?, ?, ?, ?, 'WP-21 test kaydı', 'Software', 'High', 'Open', 'Incident', 1, ?, FALSE, FALSE)`,
    [number, await userIdByRole('Employee'), policyId, `WP21 ${tag}`, dbTime(createdAtFor(elapsed))]);
  return { id: r.insertId, number };
}

async function deleteTickets(ids) {
  if (!ids.length) return;
  const fb = await rowsOf('SELECT feedback_id FROM Customer_Feedback WHERE ticket_id IN (?)', [ids]);
  if (fb.length) await db.query("DELETE FROM Audit_Logs WHERE entity_type = 'Customer_Feedback' AND entity_id IN (?)", [fb.map((f) => f.feedback_id)]);
  await db.query("DELETE FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id IN (?)", [ids]);
  await db.query('DELETE FROM Tickets WHERE ticket_id IN (?)', [ids]);
}

// ---------------------------------------------------------------- backend / API
let backend = null;
const tokens = {};

async function portBusy() {
  try {
    // Windows'ta kapalı porta bağlantının reddedilmesi birkaç saniye sürebilir; süre bu yüzden uzun.
    await fetch(`${BASE}/api/health`, { signal: AbortSignal.timeout(10000) });
    return true;
  } catch (e) {
    return e.name === 'TimeoutError';
  }
}

async function waitFor(check, timeoutMs, message) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    if (await check()) return true;
    await sleep(500);
  }
  if (message) throw new Error(message);
  return false;
}

async function startBackend(logName) {
  if (await portBusy()) {
    throw new Error(`${BASE} adresinde zaten bir sunucu çalışıyor. Onu kapatın (yanlış veritabanına istek gitmesin) ve tekrar deneyin.`);
  }
  const logRel = path.join('logs', `${logName}.log`);
  out(logRel, `# npm start (DB_NAME=${TEST_DB}) - ${nowTr()} (Europe/Istanbul)`);
  const child = spawn('npm start', { cwd: BACKEND, env: ENV, shell: true, detached: process.platform !== 'win32' });
  const lines = [];
  let exited = false;
  const onData = (d) => String(d).split(/\r?\n/).filter((l) => l.trim()).forEach((l) => {
    const s = `[${nowTr()}] ${l}`;
    lines.push(s);
    fs.appendFileSync(path.join(EV, logRel), s + '\n');
  });
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);
  child.on('exit', () => { exited = true; });
  backend = { child, lines, logRel, text: () => lines.join('\n') };
  await waitFor(async () => {
    if (exited) throw new Error(`Backend başlamadan kapandı:\n${lines.slice(-12).join('\n')}`);
    if (!lines.some((l) => l.includes('Politikalar veritabanından yüklendi'))) return false;
    const h = await fetch(`${BASE}/api/health`).catch(() => null);
    return !!h && h.status === 200;
  }, 40000, `Backend 40 sn içinde hazır olmadı. Log: ${logRel}\n${lines.slice(-12).join('\n')}`);
  return backend;
}

function killBackendSync() {
  if (!backend) return;
  const { pid } = backend.child;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F']);
    else process.kill(-pid, 'SIGTERM');
  } catch { /* zaten kapanmış */ }
}

async function stopBackend() {
  if (!backend) return;
  killBackendSync();
  backend = null;
  await waitFor(async () => !(await portBusy()), 30000, 'Backend durdurulamadı');
}

async function api(method, url, { who, body, log } = {}) {
  const headers = {};
  if (who) headers.Authorization = `Bearer ${tokens[who]}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = text; }
  const record = `# ${nowTr()}\n${method} ${BASE}${url}\nAuthorization: ${who ? `Bearer <gizlendi: ${who}>` : '(yok)'}\n` +
    (body !== undefined ? `Body: ${JSON.stringify(body)}\n` : '') + `--> HTTP ${res.status}\n${JSON.stringify(json, null, 2)}\n`;
  if (log) log.push(record);
  return { status: res.status, body: json };
}

async function login() {
  // Test şifreleri projedeki seed-passwords.js'ten okunur; kanıtlara yazılmaz.
  const src = fs.readFileSync(path.join(BACKEND, 'scripts', 'seed-passwords.js'), 'utf8');
  const pairs = [...src.matchAll(/\['([^']+@[^']+)',\s*'([^']+)'\]/g)];
  for (const [, email, password] of pairs) {
    const r = await api('POST', '/api/auth/login', { body: { email, password } });
    if (r.status !== 200) throw new Error(`Giriş başarısız (${email}) HTTP ${r.status}. 1. aşamada seed:passwords çalıştı mı?`);
    tokens[r.body.user.role] = r.body.token;
  }
  for (const role of ['Employee', 'Technician', 'Administrator']) {
    if (!tokens[role]) throw new Error(`${role} rolüyle giriş yapılamadı`);
  }
}

async function createTicket(who, label, priority = 'Medium') {
  const log = [];
  const r = await api('POST', '/api/tickets', {
    who, log,
    body: { title: `WP21 ${label}`, description: 'WP-21 kabul testi kaydı', category: 'Software', priority }
  });
  if (r.status !== 201) throw new Error(`Ticket oluşturulamadı (${label}) HTTP ${r.status} ${JSON.stringify(r.body)}`);
  const t = r.body.ticket;
  state.createdTicketIds.push(t.ticket_id);
  saveState();
  return { id: t.ticket_id, number: t.ticket_number, ticket: t, record: log[0] };
}

async function resolveTicket(t, log) {
  const r = await api('PATCH', `/api/tickets/${t.id}/status`, { who: 'Technician', body: { status: 'Resolved' }, log });
  if (r.status !== 200) throw new Error(`Ticket Resolved yapılamadı (${t.number}) HTTP ${r.status} ${JSON.stringify(r.body)}`);
}

const errText = (r) => String(r.body?.error?.message || r.body?.message || (r.body?.feedback?.feedback_id ? `feedback_id=${r.body.feedback.feedback_id}` : ''));

// ---------------------------------------------------------------- kayıt
function record(id, r) {
  const join = (a) => (a && a.length ? a.join('\n') : '(yok)');
  out(path.join('sql', `${id}.txt`), `${id} - ${TITLES[id]}\n\n=== TEST ÖNCESİ ===\n${join(r.before)}\n=== TEST SONRASI ===\n${join(r.after)}`);
  out(path.join('api', `${id}.txt`), `${id} - ${TITLES[id]}\n\n${join(r.api)}`);
  out(path.join('audit', `${id}.txt`), `${id} - ${TITLES[id]}\n\n${join(r.audit)}`);
  state.results[id] = {
    status: r.ok ? 'PASS' : 'FAIL', ticket: r.ticket || '-', policy: r.policy || '-',
    expected: r.expected, actual: r.actual, notes: r.notes || '',
    worker: r.worker || null, at: nowTr()
  };
  saveState();
}

function resetResults(ids) {
  for (const id of ids) {
    state.results[id] = { status: 'NOT RUN', ticket: '-', policy: '-', expected: '-', actual: 'Aşama tamamlanmadı', notes: '' };
    for (const dir of ['sql', 'api', 'audit']) fs.rmSync(path.join(EV, dir, `${id}.txt`), { force: true });
  }
  saveState();
}

function summary(title, rows, extra = []) {
  if (process.stdout.isTTY) console.clear();
  say(`===== WP-21 AŞAMA ${STAGE}: ${title} =====`);
  say(`Tarih: ${nowTr()} (Istanbul) | DB: ${TEST_DB} | ${BASE} | ${os.type()} ${os.release()}`);
  say('');
  if (rows.length) say(table(rows).replace(/\n\(\d+ satır\)$/, ''));
  extra.forEach((l) => say(l));
}

function askShot() {
  const [file, what] = SHOTS[STAGE];
  say('');
  say(`>>> ŞİMDİ EKRAN GÖRÜNTÜSÜ ALIN: ${file}  (${what})`);
  say(`    Kaydedin: docs\\evidence\\WP-21\\${file} ve sohbete ekleyin.`);
  say('    Onay gelmeden sonraki aşamayı çalıştırmayın.');
}

// ---------------------------------------------------------------- AŞAMA 1
async function stage1() {
  const nodeMajor = Number(process.versions.node.split('.')[0]);
  if (nodeMajor < 18) throw new Error(`Node.js 18 veya üstü gerekli (mevcut: ${process.versions.node})`);

  const envFile = path.join(BACKEND, '.env');
  if (!fs.existsSync(envFile)) {
    const example = fs.readFileSync(path.join(BACKEND, '.env.example'), 'utf8');
    fs.writeFileSync(envFile, example
      .replace(/^DB_NAME=.*$/m, `DB_NAME=${TEST_DB}`)
      .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`));
    say('backend\\.env oluşturuldu (.env.example temelinde, DB_NAME=helpdesk_test_db).');
    say('ŞİMDİ: notepad backend\\.env  ile açıp DB_PASSWORD= satırına MySQL şifrenizi yazın, kaydedin, sonra 1. aşamayı tekrar çalıştırın.');
    say('(.env dosyasını veya şifreyi sohbete göndermeyin.)');
    return;
  }

  step('npm install');
  const install = spawnSync('npm install', { cwd: BACKEND, shell: true, encoding: 'utf8' });
  out(path.join('general', 'npm-install.txt'), `npm install -> exit ${install.status}\n${install.stdout}\n${install.stderr}`);
  if (install.status !== 0) throw new Error(`npm install başarısız:\n${install.stderr}`);
  loadLibs();
  loadEnv();

  const schema = fs.readFileSync(path.join(BACKEND, 'src', 'db', 'test-schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(BACKEND, 'src', 'db', 'test-seed.sql'), 'utf8');
  for (const [name, content] of [['test-schema.sql', schema], ['test-seed.sql', seed]]) {
    const used = [...content.matchAll(/^\s*(?:USE|CREATE DATABASE(?: IF NOT EXISTS)?)\s+`?(\w+)`?/gim)].map((m) => m[1]);
    if (used.some((d) => d !== TEST_DB) || new RegExp(`\\b${MAIN_DB}\\b`).test(content)) {
      throw new Error(`GÜVENLİK DURDURMASI: ${name} ${TEST_DB} dışında bir veritabanına başvuruyor.`);
    }
  }

  step('MySQL bağlantısı');
  const server = await connect({ multipleStatements: true });
  const [[ver]] = await server.query('SELECT VERSION() AS v');
  const mainBefore = await mainSnapshot(server);

  const [exists] = await server.query('SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?', [TEST_DB, 'Users']);
  let userCount = 0;
  if (exists.length) userCount = (await server.query(`SELECT COUNT(*) AS n FROM \`${TEST_DB}\`.Users`))[0][0].n;
  if (userCount > 0 && !FLAGS.has('--reset') && !FLAGS.has('--keep')) {
    await server.end();
    say(`\n${TEST_DB} zaten veri içeriyor (${userCount} kullanıcı). Hiçbir şey değiştirilmedi.`);
    say('Temiz kurulum (yalnızca helpdesk_test_db SİLİNİP yeniden kurulur):  ... wp21-run.js 1 --reset');
    say('Mevcut test verisiyle devam:                                        ... wp21-run.js 1 --keep');
    return;
  }
  if (FLAGS.has('--reset')) {
    await server.query(`DROP DATABASE IF EXISTS \`${TEST_DB}\``);
    state = { results: {}, createdTicketIds: [], findings: {}, stages: {} };
    userCount = 0;
  }
  step('test-schema.sql + test-seed.sql');
  await server.query(schema);
  if (userCount === 0) await server.query(seed);
  await server.end();
  await openDb();

  step('npm run seed:passwords');
  const pw = spawnSync('npm run seed:passwords', { cwd: BACKEND, env: ENV, shell: true, encoding: 'utf8' });
  out(path.join('general', 'seed-passwords.txt'), `npm run seed:passwords -> exit ${pw.status}\n${pw.stdout}\n${pw.stderr}`);
  if (pw.status !== 0) throw new Error(`seed:passwords başarısız: ${pw.stderr || pw.stdout}`);

  const counts = await countAll();
  if (!state.baseline) {
    state.baseline = {
      counts, main: mainBefore,
      policies: await rowsOf('SELECT * FROM SLA_Policies ORDER BY sla_policy_id'),
      tickets: await rowsOf('SELECT ticket_id, ticket_number, status, sla_warning_sent, is_escalated, escalation_level FROM Tickets ORDER BY ticket_id')
    };
  }
  const q = [
    await sql('SELECT DATABASE() AS db, VERSION() AS mysql_version'),
    await sql('SHOW TABLES'),
    await sql('SELECT user_id, full_name, email, role, is_active FROM Users ORDER BY user_id'),
    await sql('SELECT * FROM SLA_Policies ORDER BY sla_policy_id'),
    await sql('SELECT t.ticket_id, t.ticket_number, t.user_id, u.role AS owner_role, t.status, t.priority, t.sla_policy_id FROM Tickets t JOIN Users u ON u.user_id = t.user_id ORDER BY t.ticket_id')
  ];
  for (const t of ['Users', 'SLA_Policies', 'Tickets', 'Audit_Logs', 'Customer_Feedback']) q.push(await sql(`SHOW COLUMNS FROM ${t}`));
  out(path.join('general', 'database-setup.sql.txt'), q.map((x) => x.text).join('\n'));

  step('npm start + health kontrolü');
  await startBackend('worker-stage1');
  const healthLog = [];
  const health = await api('GET', '/api/health', { log: healthLog });
  await sleep(2000);
  out(path.join('general', 'health-check.txt'), healthLog[0]);
  const startLines = backend.lines.filter((l) => /SLA|MySQL|API http/.test(l));
  const ok = health.status === 200 && health.body.database === 'up';
  state.setup = {
    ok, at: nowTr(), mysql: ver.v, node: process.versions.node, os: `${os.type()} ${os.release()} (${process.platform})`,
    health: `HTTP ${health.status} ${JSON.stringify(health.body)}`, userCount: counts.Users, startLines,
    interval: ENV.SLA_WORKER_INTERVAL_MS || null
  };
  await stopBackend();
  saveState();

  summary('MySQL bağlantısı ve backend health', [], [
    `MySQL sürümü      : ${ver.v}`,
    `.env DB_NAME      : ${ENV.DB_NAME}   | SELECT DATABASE(): ${q[0].rows[0].db}`,
    `Kayıt sayıları    : Users ${counts.Users} | SLA_Policies ${counts.SLA_Policies} | Tickets ${counts.Tickets} | Audit_Logs ${counts.Audit_Logs} | Customer_Feedback ${counts.Customer_Feedback}`,
    `seed:passwords    : exit ${pw.status}`,
    `GET /api/health   : ${state.setup.health}`,
    ...startLines,
    `Ana DB (${MAIN_DB}) : ${mainBefore.exists ? 'salt-okunur checksum alındı' : 'bu MySQL sunucusunda yok'}`,
    `SONUÇ             : ${ok ? 'PASS' : 'FAIL'}`
  ]);
  askShot();
}

async function mainSnapshot(server) {
  const [dbs] = await server.query('SELECT 1 FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?', [MAIN_DB]);
  if (!dbs.length) return { exists: false, tables: {} };
  const [tables] = await server.query("SELECT TABLE_NAME AS t FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME", [MAIN_DB]);
  const snap = {};
  for (const { t } of tables) {
    const [[c]] = await server.query(`CHECKSUM TABLE \`${MAIN_DB}\`.\`${t}\``);
    const [[n]] = await server.query(`SELECT COUNT(*) AS n FROM \`${MAIN_DB}\`.\`${t}\``);
    snap[t] = { rows: Number(n.n), checksum: String(c.Checksum) };
  }
  return { exists: true, tables: snap };
}

async function countAll() {
  const c = {};
  for (const t of ['Users', 'SLA_Policies', 'Tickets', 'Audit_Logs', 'Customer_Feedback']) {
    c[t] = Number((await rowsOf(`SELECT COUNT(*) AS n FROM ${t}`))[0].n);
  }
  return c;
}

// ---------------------------------------------------------------- AŞAMA 2
async function stage2() {
  const ids = ['SLA-01', 'SLA-02', 'SLA-03', 'SLA-04', 'SLA-05'];
  resetResults(ids);
  step('önceki WP21-SLA kayıtları temizleniyor, npm run sla:testdata');
  const clean = spawnSync('node scripts/create-sla-test-tickets.js --cleanup', { cwd: BACKEND, env: ENV, shell: true, encoding: 'utf8' });
  if (clean.status !== 0) throw new Error(clean.stderr || clean.stdout);
  const gen = spawnSync('npm run sla:testdata', { cwd: BACKEND, env: ENV, shell: true, encoding: 'utf8' });
  out(path.join('general', 'sla-testdata.txt'), `npm run sla:testdata -> exit ${gen.status}\n${gen.stdout}\n${gen.stderr}`);
  if (gen.status !== 0) throw new Error(`sla:testdata başarısız: ${gen.stderr || gen.stdout}`);

  const t = {};
  for (const id of ids.slice(0, 4)) {
    const r = await rowsOf('SELECT ticket_id, ticket_number FROM Tickets WHERE ticket_number LIKE ?', [`WP21-SLA-${id}-%`]);
    if (r.length !== 1) throw new Error(`${id} test ticket'ı bulunamadı`);
    t[id] = { id: r[0].ticket_id, number: r[0].ticket_number };
  }
  const p5 = await insertPolicy('WP21-SLA-SLA-05', 120);
  t['SLA-05'] = await insertSlaTicket('05', p5, 130);

  const before = {};
  for (const id of ids) {
    const row = await ticketRow(t[id].id);
    before[id] = [
      (await sql(TICKET_SQL, [t[id].id])).text,
      (await sql(POLICY_SQL, [row.sla_policy_id])).text,
      (await sql(AUDIT_SQL, ['Ticket', t[id].id])).text
    ];
  }

  step('npm start (worker ilk taramayı hemen yapar)');
  await startBackend('worker-stage2');
  await login();
  await waitFor(async () => {
    const [a, b, c, d] = [await ticketRow(t['SLA-02'].id), await ticketRow(t['SLA-03'].id), await ticketRow(t['SLA-04'].id), await ticketRow(t['SLA-05'].id)];
    return a.sla_warning_sent === 1 && b.escalation_level >= 2 && c.escalation_level === 3 && d.escalation_level >= 2;
  }, 90000);

  step('SLA-05: API ile Resolved yapılıyor, sonraki worker taraması bekleniyor (~60 sn)');
  const api05 = [];
  await resolveTicket(t['SLA-05'], api05);
  await db.query('UPDATE Tickets SET created_at = ? WHERE ticket_id = ?', [dbTime(createdAtFor(200)), t['SLA-05'].id]);
  const resolvedSnapshot = await ticketRow(t['SLA-05'].id);
  before['SLA-05'].push('-- Level 2 oldu, API ile Resolved yapıldı; açılış zamanı 200 mesai dk geriye çekildi (açık olsaydı Level 3 olurdu):\n' + (await sql(TICKET_SQL, [t['SLA-05'].id])).text);
  const canary = await insertSlaTicket('CANARY', p5, 200);
  const scanned = await waitFor(async () => (await ticketRow(canary.id)).escalation_level === 3, 150000);

  const rows = [];
  const alerts = await api('GET', '/api/sla/alerts', { who: 'Technician' });
  const divergences = [];
  for (const id of ids) {
    const row = await ticketRow(t[id].id);
    const audits = await slaAudits(t[id].id);
    const count = (a) => audits.filter((x) => x.action === a).length;
    const apiLog = id === 'SLA-05' ? api05 : [];
    const detail = await api('GET', `/api/tickets/${t[id].id}`, { who: 'Technician', log: apiLog });
    const inAlerts = alerts.body.alerts.find((x) => x.ticket_id === t[id].id);
    apiLog.push(`GET /api/sla/alerts --> HTTP ${alerts.status}; bu ticket'ın kaydı: ${inAlerts ? JSON.stringify(inAlerts) : 'LİSTEDE YOK'}\n`);
    const apiStatus = detail.body.ticket?.sla?.slaStatus;
    const warned = row.sla_warning_sent === 1;
    const flags = `warning_sent=${row.sla_warning_sent} escalated=${row.is_escalated} level=${row.escalation_level}`;
    const actions = audits.map((a) => a.action.replace('SLA_', '')).join(', ') || 'yok';
    let ok, expected;
    if (id === 'SLA-01') {
      expected = 'warning_sent=0, level=1, SLA audit yok';
      ok = !warned && row.is_escalated === 0 && row.escalation_level === 1 && audits.length === 0;
    } else if (id === 'SLA-02') {
      expected = 'warning_sent=1, eskalasyon yok, WARNING_75 audit 1 kez';
      ok = warned && row.is_escalated === 0 && row.escalation_level === 1 && count('SLA_WARNING_75_PERCENT') === 1 && audits.length === 1;
    } else if (id === 'SLA-03') {
      expected = 'escalated=1, level=2, ESCALATED_LEVEL_2 audit';
      ok = row.is_escalated === 1 && row.escalation_level === 2 && count('SLA_ESCALATED_LEVEL_2') === 1;
    } else if (id === 'SLA-04') {
      expected = 'level=3, ESCALATED_LEVEL_3 audit';
      ok = row.is_escalated === 1 && row.escalation_level === 3 && count('SLA_ESCALATED_LEVEL_3') === 1;
    } else {
      expected = 'Resolved; sonraki taramada level=2 kalır, LEVEL_3 audit yok';
      ok = scanned && row.status === 'Resolved' && row.escalation_level === 2 && count('SLA_ESCALATED_LEVEL_3') === 0
        && row.escalated_at === resolvedSnapshot.escalated_at && row.updated_at === resolvedSnapshot.updated_at;
    }
    if (id !== 'SLA-05' && (warned || row.is_escalated === 1)) {
      const dbState = row.is_escalated === 1 ? 'ESCALATED' : 'WARNING';
      if (apiStatus !== dbState) divergences.push(`${id} (${t[id].number}): veritabanı ${flags}, API sla_status=${apiStatus}`);
    }
    const after = [(await sql(TICKET_SQL, [t[id].id])).text];
    if (id === 'SLA-05') after.push('-- Tarama gerçekleşti kanıtı (kontrol ticket\'ı):\n' + (await sql(TICKET_SQL, [canary.id])).text);
    const audit = [(await sql(AUDIT_SQL, ['Ticket', t[id].id])).text];
    if (id === 'SLA-05') audit.push('-- Kontrol ticket\'ı:\n' + (await sql(AUDIT_SQL, ['Ticket', canary.id])).text);
    record(id, {
      ok, expected, actual: `${flags}; audit: ${actions}; API sla_status=${apiStatus}`,
      ticket: `${t[id].number} (id ${t[id].id})`, policy: policyText(await policyRow(row.sla_policy_id)),
      before: before[id], after, api: apiLog, audit, worker: backend.logRel
    });
    rows.push({ test: id, ticket_id: t[id].id, warn: row.sla_warning_sent, esc: row.is_escalated, level: row.escalation_level,
      sla_audit: actions.replace(/ESCALATED_LEVEL_/g, 'ESC_L').replace('WARNING_75_PERCENT', 'WARN75'), api_status: apiStatus, sonuc: ok ? 'PASS' : 'FAIL' });
  }
  if (divergences.length) state.findings.divergenceStage2 = `Worker ticket'a bağlı politikayı, API ise öncelik için ilk aktif politikayı kullanıyor. Gözlenen farklar: ${divergences.join(' | ')}`;
  else delete state.findings.divergenceStage2;
  state.sla05Canary = canary.number;
  await stopBackend();
  saveState();
  summary('SLA-01 – SLA-05', rows, [
    '',
    ...ids.map((id) => `${id}: ${t[id].number}`),
    `SLA-05 tarama kanıtı: kontrol ticket'ı ${canary.number} level 3 oldu: ${scanned ? 'evet' : 'HAYIR'}`
  ]);
  askShot();
}

// ---------------------------------------------------------------- AŞAMA 3
async function stage3() {
  resetResults(['SLA-06']);
  await startBackend('worker-stage3');
  await login();
  await sleep(2000);
  const log = [];
  const res = {};
  for (const who of ['Technician', 'Administrator', 'Employee', null]) {
    res[who || 'Token yok'] = await api('GET', '/api/sla/alerts', { who, log });
  }
  const list = (res.Technician.body.alerts || []).concat(res.Administrator.body.alerts || []);
  if (res.Technician.status === 200 && !list.length) {
    throw new Error('Uyarı durumunda hiç ticket yok; SLA-06 liste içeriği doğrulanamaz. Önce 2. aşamayı (temizlikten sonra ise tekrar) çalıştırın.');
  }
  const onlyAlerting = list.every((a) => ['WARNING', 'ESCALATED'].includes(a.sla_status));
  const ok = res.Technician.status === 200 && res.Administrator.status === 200 && res.Employee.status === 403 && onlyAlerting && list.length > 0;
  const dbAlerting = await sql("SELECT ticket_id, ticket_number, status, sla_warning_sent, is_escalated, escalation_level FROM Tickets WHERE status IN ('Open','In Progress','Pending') AND (sla_warning_sent = 1 OR is_escalated = 1) ORDER BY ticket_id");
  const shown = new Set((res.Technician.body.alerts || []).map((a) => a.ticket_number));
  const missing = dbAlerting.rows.filter((r) => !shown.has(r.ticket_number)).map((r) => `${r.ticket_number} (level ${r.escalation_level})`);
  if (missing.length) state.findings.alertsMissing = `Veritabanında uyarılmış/eskale edilmiş ${missing.length} açık ticket /api/sla/alerts listesinde yok: ${missing.join(', ')}`;
  else delete state.findings.alertsMissing;
  const roles = await sql('SELECT user_id, email, role, is_active FROM Users ORDER BY user_id');
  record('SLA-06', {
    ok, expected: 'Technician 200, Administrator 200, Employee 403; listede yalnızca WARNING/ESCALATED',
    actual: `Technician ${res.Technician.status}, Administrator ${res.Administrator.status}, Employee ${res.Employee.status}, tokensız ${res['Token yok'].status}; ${res.Technician.body.count} kayıt, hepsi WARNING/ESCALATED: ${onlyAlerting ? 'evet' : 'hayır'}`,
    ticket: [...shown].join(', ') || '-', policy: 'API: öncelik bazlı aktif politika',
    before: [roles.text], after: [dbAlerting.text], api: log, audit: ['Salt-okunur test; audit kaydı beklenmez.'], worker: backend.logRel
  });
  await stopBackend();
  saveState();
  summary('SLA-06 rol erişimi (GET /api/sla/alerts)', Object.entries(res).map(([rol, r]) => ({
    rol, http: r.status, kayit: r.body.count ?? '-', mesaj: (errText(r) || (r.status === 200 ? 'liste döndü' : '')).slice(0, 70)
  })), [
    ...(res.Technician.body.alerts || []).map((a) => `  alert: ${a.ticket_number}  ${a.sla_status}  %${a.percentage_elapsed}`),
    `DB'de uyarılı/eskale olup listede olmayan: ${missing.length}`,
    `SONUÇ SLA-06: ${ok ? 'PASS' : 'FAIL'}`
  ]);
  askShot();
}

// ---------------------------------------------------------------- AŞAMA 4
async function restorePolicies() {
  for (const p of state.pendingRestore || []) {
    await db.query(`UPDATE SLA_Policies SET resolution_time_minutes = ?, warning_threshold_percent = ?,
      escalation_threshold_percent = ?, is_active = ? WHERE sla_policy_id = ?`,
    [p.resolution_time_minutes, p.warning_threshold_percent, p.escalation_threshold_percent, p.is_active, p.sla_policy_id]);
  }
  state.pendingRestore = [];
  saveState();
}

async function changePolicy(id, values) {
  const original = await policyRow(id);
  state.pendingRestore = [...(state.pendingRestore || []), original];
  saveState();
  await db.query('UPDATE SLA_Policies SET ? WHERE sla_policy_id = ?', [values, id]);
}

const activePolicyId = async (priority) => (await rowsOf('SELECT sla_policy_id FROM SLA_Policies WHERE priority = ? AND is_active = TRUE ORDER BY sla_policy_id LIMIT 1', [priority]))[0].sla_policy_id;
const setCreated = (id, minutes) => db.query('UPDATE Tickets SET created_at = ? WHERE ticket_id = ?', [dbTime(createdAtFor(minutes)), id]);

async function stage4() {
  resetResults(['SLA-07', 'SLA-08', 'SLA-09']);
  await restorePolicies();
  const old = await rowsOf("SELECT ticket_id FROM Tickets WHERE ticket_number LIKE 'WP21-SLA-09%'");
  await deleteTickets(old.map((r) => r.ticket_id));
  await db.query("DELETE FROM SLA_Policies WHERE policy_name LIKE 'WP21-SLA-09%'");
  const rows = [];

  // ---- SLA-07
  step('SLA-07: Medium politikası geçici olarak değiştiriliyor');
  const medium = await activePolicyId('Medium');
  const before7 = [(await sql(POLICY_SQL, [medium])).text];
  await startBackend('worker-stage4-sla07-once');
  await login();
  const base = await createTicket('Employee', 'SLA-07 degisiklik oncesi', 'Medium');
  await stopBackend();
  await changePolicy(medium, { resolution_time_minutes: 60, warning_threshold_percent: 50, escalation_threshold_percent: 80 });
  before7.push('-- Geçici değişiklik sonrası politika:\n' + (await sql(POLICY_SQL, [medium])).text);
  await startBackend('worker-stage4-sla07-sonra');
  await login();
  const fresh = await createTicket('Employee', 'SLA-07 degisiklik sonrasi', 'Medium');
  const createdAt = new Date(fresh.ticket.created_at.replace(' ', 'T'));
  const expectedDue = slaService.addBusinessMinutes(createdAt, 60).toISOString();
  const api7 = [base.record, fresh.record];
  await setCreated(fresh.id, 36);
  const warnRes = await api('GET', `/api/tickets/${fresh.id}`, { who: 'Technician', log: api7 });
  await setCreated(fresh.id, 50);
  const escRes = await api('GET', `/api/tickets/${fresh.id}`, { who: 'Technician', log: api7 });
  const total = fresh.ticket.sla.totalMinutes;
  const due = new Date(fresh.ticket.resolution_due_at).toISOString();
  const s60 = warnRes.body.ticket.sla.slaStatus;
  const s83 = escRes.body.ticket.sla.slaStatus;
  const ok7 = base.ticket.sla.totalMinutes === 480 && total === 60 && due === expectedDue && s60 === 'WARNING' && s83 === 'ESCALATED';
  const after7 = [(await sql(TICKET_SQL, [base.id])).text, (await sql(TICKET_SQL, [fresh.id])).text];
  const audit7 = [(await sql(AUDIT_SQL, ['Ticket', base.id])).text, (await sql(AUDIT_SQL, ['Ticket', fresh.id])).text];
  const log7 = backend.logRel;
  await stopBackend();
  await restorePolicies();
  after7.push('-- Politika geri yüklendi:\n' + (await sql(POLICY_SQL, [medium])).text);
  record('SLA-07', {
    ok: ok7, expected: 'Yeni ticket 60 dk; resolution_due_at = açılış + 60 mesai dk; %60 -> WARNING, %83 -> ESCALATED',
    actual: `önceki ticket ${base.ticket.sla.totalMinutes} dk; yeni ticket ${total} dk; due=${due} (beklenen ${expectedDue}); %60 -> ${s60}; %83 -> ${s83}`,
    ticket: `${fresh.number} (id ${fresh.id}); karşılaştırma: ${base.number}`,
    policy: `#${medium} Medium: 480/%75/%100 -> geçici 60/%50/%80 -> geri yüklendi`,
    before: before7, after: after7, api: api7, audit: audit7, worker: log7,
    notes: 'Eşik kontrolü için test ticket\'ının created_at değeri SQL ile geriye çekildi.'
  });
  rows.push({ test: 'SLA-07', gozlem: `süre ${base.ticket.sla.totalMinutes}->${total} dk, due doğru=${due === expectedDue}, %60=${s60}, %83=${s83}`, sonuc: ok7 ? 'PASS' : 'FAIL' });

  // ---- SLA-08
  step('SLA-08: mevcut ticket\'ın bağlı Low politikası değiştiriliyor (worker taraması ~60 sn)');
  const low = await activePolicyId('Low');
  await startBackend('worker-stage4-sla08-once');
  await login();
  const t8 = await createTicket('Employee', 'SLA-08 mevcut ticket', 'Low');
  await setCreated(t8.id, 100);
  const api8 = [t8.record];
  const pre = await api('GET', `/api/tickets/${t8.id}`, { who: 'Technician', log: api8 });
  const before8 = [(await sql(TICKET_SQL, [t8.id])).text, (await sql(POLICY_SQL, [low])).text];
  const dueBefore = (await ticketRow(t8.id)).resolution_due_at;
  await changePolicy(low, { resolution_time_minutes: 120 });
  before8.push(`-- Backend çalışırken politika değiştirildi (${nowTr()}):\n` + (await sql(POLICY_SQL, [low])).text);
  const warned = await waitFor(async () => (await ticketRow(t8.id)).sla_warning_sent === 1, 150000);
  api8.push('-- Worker taraması sonrası, API yeniden başlatılmadan:\n');
  const mid = await api('GET', `/api/tickets/${t8.id}`, { who: 'Technician', log: api8 });
  const midAlerts = await api('GET', '/api/sla/alerts', { who: 'Technician', log: api8 });
  const after8 = [(await sql(TICKET_SQL, [t8.id])).text];
  const workerLog8 = backend.logRel;
  await stopBackend();
  await startBackend('worker-stage4-sla08-sonra');
  await login();
  api8.push('-- Backend yeniden başlatıldıktan (politika yenilendikten) sonra:\n');
  const post = await api('GET', `/api/tickets/${t8.id}`, { who: 'Technician', log: api8 });
  const dueAfter = (await ticketRow(t8.id)).resolution_due_at;
  after8.push((await sql(TICKET_SQL, [t8.id])).text);
  const audit8 = [(await sql(AUDIT_SQL, ['Ticket', t8.id])).text];
  await stopBackend();
  await restorePolicies();
  after8.push('-- Politika geri yüklendi:\n' + (await sql(POLICY_SQL, [low])).text);
  const inMid = midAlerts.body.alerts.some((a) => a.ticket_id === t8.id);
  const [sPre, sMid, sPost] = [pre, mid, post].map((r) => r.body.ticket.sla.slaStatus);
  const diverged = warned && sMid !== 'WARNING';
  state.findings.sla08 = diverged
    ? `SLA-08: Politika değişikliğinden sonra worker ${t8.number} için uyarı yazdı, API ise yeniden başlatma/yenileme öncesi ${sMid} döndürdü (alerts listesinde: ${inMid ? 'var' : 'yok'}); yeniden başlatma sonrası ${sPost}. Kodda yenileme aralığı 5 dakika. resolution_due_at değişmedi: ${dueBefore === dueAfter}.`
    : `SLA-08: API yenileme öncesi ${sMid}, sonrası ${sPost}; worker uyarısı: ${warned}.`;
  record('SLA-08', {
    ok: warned && sPre === 'ON_TRACK' && sPost === 'WARNING',
    expected: 'Worker yeni bağlı politika değeriyle işlem yapar; API/worker farkı varsa tespit edilip belgelenir',
    actual: `değişiklik öncesi API=${sPre}; worker uyarısı=${warned}; yenileme öncesi API=${sMid} (alerts: ${inMid ? 'var' : 'yok'}); yenileme sonrası API=${sPost}; resolution_due_at ${dueBefore} -> ${dueAfter}`,
    ticket: `${t8.number} (id ${t8.id})`, policy: `#${low} Low: 960 -> geçici 120 -> geri yüklendi`,
    before: before8, after: after8, api: api8, audit: audit8, worker: workerLog8,
    notes: diverged ? 'PASS, kabul kriterine göre farkın tespit edilip belgelenmesidir; fark bir tutarsızlık bulgusudur (bkz. Bulgular).' : ''
  });
  rows.push({ test: 'SLA-08', gozlem: `API önce=${sPre}, worker uyarı=${warned}, API(yenilemesiz)=${sMid}, API(sonra)=${sPost}`, sonuc: state.results['SLA-08'].status });

  // ---- SLA-09
  step('SLA-09: geçersiz / eksik politikalı ticket\'lar');
  const bad = [
    { key: 'A', label: 'süre=0', policy: await insertPolicy('WP21-SLA-09-ZERO', 0, false) },
    { key: 'B', label: 'politika yok', policy: null },
    { key: 'C', label: 'süre=-30', policy: await insertPolicy('WP21-SLA-09-NEG', -30, false) }
  ];
  for (const b of bad) Object.assign(b, await insertSlaTicket(`09${b.key}`, b.policy, 300));
  const canary = await insertSlaTicket('09K', await insertPolicy('WP21-SLA-09-VALID', 120), 300);
  const before9 = [];
  for (const b of bad) {
    before9.push((await sql(TICKET_SQL, [b.id])).text);
    if (b.policy) before9.push((await sql(POLICY_SQL, [b.policy])).text);
  }
  await startBackend('worker-stage4-sla09');
  await login();
  const scanned = await waitFor(async () => (await ticketRow(canary.id)).escalation_level === 3, 90000);
  await sleep(2000);
  const api9 = [];
  const after9 = [];
  const audit9 = [];
  let untouched = true;
  const apiStates = [];
  for (const b of bad) {
    const row = await ticketRow(b.id);
    const audits = await slaAudits(b.id);
    if (row.sla_warning_sent !== 0 || row.is_escalated !== 0 || row.escalation_level !== 1 || audits.length) untouched = false;
    const r = await api('GET', `/api/tickets/${b.id}`, { who: 'Technician', log: api9 });
    apiStates.push(`${b.label}: ${r.body.ticket?.sla?.slaStatus}`);
    after9.push((await sql(TICKET_SQL, [b.id])).text);
    audit9.push((await sql(AUDIT_SQL, ['Ticket', b.id])).text);
  }
  await api('GET', '/api/sla/alerts', { who: 'Technician', log: api9 });
  after9.push('-- Kontrol ticket\'ı (geçerli politika, aynı tarama):\n' + (await sql(TICKET_SQL, [canary.id])).text);
  audit9.push('-- Kontrol ticket\'ı:\n' + (await sql(AUDIT_SQL, ['Ticket', canary.id])).text);
  const errors = backend.lines.filter((l) => l.includes('[SLA Worker] Kontrol'));
  const ok9 = scanned && untouched && errors.length === 0;
  state.findings.sla09 = `SLA-09: Worker'ın atladığı ticket'lar için API yine öncelik politikasından durum hesaplıyor (${apiStates.join(', ')}). Worker atladığı ticket için log yazmıyor.`;
  record('SLA-09', {
    ok: ok9, expected: 'Süre 0 / negatif / politika yok: warning_sent=0, level=1, SLA audit yok; geçerli kontrol ticket\'ı işlenir',
    actual: `geçersiz ticket'lar değişmedi=${untouched}; kontrol ticket'ı level 3=${scanned}; worker hata satırı=${errors.length}; API: ${apiStates.join(', ')}`,
    ticket: bad.map((b) => `${b.number} (${b.label})`).join(', ') + `; kontrol ${canary.number}`,
    policy: 'WP21-SLA-09-ZERO (0 dk), WP21-SLA-09-NEG (-30 dk), sla_policy_id=NULL',
    before: before9, after: after9, api: api9, audit: audit9, worker: backend.logRel
  });
  rows.push({ test: 'SLA-09', gozlem: `0/NULL/-30 değişmedi=${untouched}, kontrol ticket L3=${scanned}`, sonuc: ok9 ? 'PASS' : 'FAIL' });
  await stopBackend();
  saveState();

  const policies = await sql('SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent FROM SLA_Policies WHERE sla_policy_id IN (?, ?)', [medium, low]);
  summary('SLA-07 – SLA-09 politika testleri', rows, [
    '',
    `SLA-07 ticket: ${fresh.number} | SLA-08 ticket: ${t8.number}`,
    'Geri yüklenen politikalar:',
    table(policies.rows)
  ]);
  askShot();
}

// ---------------------------------------------------------------- CSAT
const feedbackSql = (id) => sql('SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = ?', [id]);
const ownerSql = (id) => sql('SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = ?', [id]);

async function resolvedTicket(who, label) {
  const t = await createTicket(who, label);
  await resolveTicket(t);
  return t;
}

async function stage5() {
  const ids = ['CSAT-01', 'CSAT-02', 'CSAT-03', 'CSAT-04', 'CSAT-05', 'CSAT-06', 'CSAT-07'];
  resetResults(ids);
  await startBackend('worker-stage5');
  await login();
  step('gerçek ticket\'lar API ile oluşturuluyor');
  const own = await resolvedTicket('Employee', 'CSAT-01 sahibi Employee, Resolved');
  const invalid = await resolvedTicket('Employee', 'CSAT-02-04 gecersiz puan, Resolved');
  const open = await createTicket('Employee', 'CSAT-05 acik ticket');
  const other = await resolvedTicket('Technician', 'CSAT-06 baska kullanici, Resolved');
  const rows = [];

  async function run(id, t, expectedStatus, bodies, expectedRows) {
    const before = [(await ownerSql(t.id)).text, (await feedbackSql(t.id)).text];
    const log = [];
    const statuses = [];
    let message = '';
    for (const body of bodies) {
      const r = await api('POST', `/api/tickets/${t.id}/feedback`, { who: 'Employee', body, log });
      statuses.push(r.status);
      message = errText(r);
    }
    const fb = await feedbackSql(t.id);
    const audit = [];
    let auditOk = true;
    for (const f of fb.rows) {
      const a = await sql(AUDIT_SQL, ['Customer_Feedback', f.feedback_id]);
      audit.push(a.text);
      if (!a.rows.some((x) => x.action === 'CUSTOMER_FEEDBACK_SUBMITTED')) auditOk = false;
    }
    if (!fb.rows.length) audit.push("Bu ticket için feedback satırı yok; dolayısıyla feedback audit kaydı yok.");
    const ok = statuses.every((s) => s === expectedStatus) && fb.rows.length === expectedRows && auditOk;
    record(id, {
      ok, expected: `HTTP ${expectedStatus}; feedback satır sayısı ${expectedRows}`,
      actual: `HTTP ${statuses.join(', ')}; feedback satırı ${fb.rows.length}; ${message}`,
      ticket: `${t.number} (id ${t.id})`, before, after: [fb.text], api: log, audit
    });
    rows.push({ test: id, ticket: t.number, body: bodies.map((b) => JSON.stringify(b.satisfaction_rating)).join(' , '), http: statuses.join(' , '), db_satir: fb.rows.length, sonuc: ok ? 'PASS' : 'FAIL' });
  }

  await run('CSAT-01', own, 201, [{ satisfaction_rating: 5, comments: 'WP-21: sorun hızlıca çözüldü.' }], 1);
  await run('CSAT-02', invalid, 400, [{ satisfaction_rating: 0 }], 0);
  await run('CSAT-03', invalid, 400, [{ satisfaction_rating: 6 }], 0);
  await run('CSAT-04', invalid, 400, [{ satisfaction_rating: 4.5 }, { satisfaction_rating: '5' }], 0);
  await run('CSAT-05', open, 409, [{ satisfaction_rating: 4 }], 0);
  await run('CSAT-06', other, 403, [{ satisfaction_rating: 4 }], 0);
  await run('CSAT-07', own, 409, [{ satisfaction_rating: 3, comments: 'ikinci deneme' }], 1);
  await stopBackend();
  saveState();
  summary('CSAT-01 – CSAT-07 (POST /api/tickets/:id/feedback, rol: Employee)', rows);
  askShot();
}

async function stage6() {
  resetResults(['CSAT-08']);
  await startBackend('worker-stage6');
  await login();
  const log = [];
  const res = {};
  for (const who of ['Administrator', 'Employee', 'Technician', null]) {
    res[who || 'Token yok'] = await api('GET', '/api/feedback', { who, log });
  }
  const dbRows = await sql('SELECT cf.feedback_id, t.ticket_number, cf.user_id, cf.satisfaction_rating, cf.comments, cf.submitted_at FROM Customer_Feedback cf JOIN Tickets t ON t.ticket_id = cf.ticket_id ORDER BY cf.feedback_id');
  const count = res.Administrator.body.count;
  const ok = res.Administrator.status === 200 && res.Employee.status === 403 && count === dbRows.rows.length && count > 0;
  record('CSAT-08', {
    ok, expected: 'Administrator 200 ve feedback satırları; Employee 403',
    actual: `Administrator ${res.Administrator.status} (${count} kayıt, SQL ${dbRows.rows.length}); Employee ${res.Employee.status}; ek bilgi: Technician ${res.Technician.status}, tokensız ${res['Token yok'].status}`,
    before: [(await sql('SELECT user_id, email, role, is_active FROM Users ORDER BY user_id')).text], after: [dbRows.text], api: log,
    audit: ['Salt-okunur test; audit kaydı beklenmez.']
  });
  await stopBackend();
  saveState();
  summary('CSAT-08 rol erişimi (GET /api/feedback)', Object.entries(res).map(([rol, r]) => ({
    rol, http: r.status, kayit: r.body.count ?? '-', mesaj: (errText(r) || (r.status === 200 ? 'liste döndü' : '')).slice(0, 70)
  })), [`SQL Customer_Feedback satır sayısı: ${dbRows.rows.length}`, `SONUÇ CSAT-08: ${ok ? 'PASS' : 'FAIL'}`]);
  askShot();
}

async function stage7() {
  resetResults(['CSAT-09']);
  await startBackend('worker-stage7');
  await login();
  const before = [(await sql('SELECT COUNT(*) AS total_feedback, SUM(satisfaction_rating) AS toplam, ROUND(AVG(satisfaction_rating), 2) AS average_csat FROM Customer_Feedback')).text];
  const log = [];
  for (const rating of [4, 2]) {
    const t = await resolvedTicket('Employee', `CSAT-09 puan ${rating}`);
    const r = await api('POST', `/api/tickets/${t.id}/feedback`, { who: 'Employee', body: { satisfaction_rating: rating }, log });
    if (r.status !== 201) throw new Error(`CSAT-09 veri hazırlığı başarısız HTTP ${r.status}`);
  }
  const kpi = await api('GET', '/api/kpi', { who: 'Administrator', log });
  const list = await sql('SELECT feedback_id, ticket_id, user_id, satisfaction_rating FROM Customer_Feedback ORDER BY feedback_id');
  const agg = await sql('SELECT COUNT(*) AS total_feedback, SUM(satisfaction_rating) AS toplam, ROUND(AVG(satisfaction_rating), 2) AS average_csat FROM Customer_Feedback');
  const sqlTotal = Number(agg.rows[0].total_feedback);
  const sqlAvg = Number(agg.rows[0].average_csat);
  const apiTotal = kpi.body.kpi?.total_feedback;
  const apiAvg = kpi.body.kpi?.average_csat;
  const ok = kpi.status === 200 && apiTotal === sqlTotal && apiAvg === sqlAvg;
  const ratings = list.rows.map((r) => r.satisfaction_rating);
  record('CSAT-09', {
    ok, expected: 'API total_feedback ve average_csat = SQL COUNT ve ROUND(AVG,2)',
    actual: `API ${apiTotal} / ${apiAvg}; SQL ${sqlTotal} / ${sqlAvg}; puanlar [${ratings.join(', ')}]`,
    before, after: [list.text, agg.text], api: log,
    audit: [(await sql("SELECT log_id, user_id, entity_type, entity_id, action, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Customer_Feedback' ORDER BY log_id")).text]
  });
  await stopBackend();
  saveState();
  summary('CSAT-09 KPI karşılaştırması (GET /api/kpi, rol: Administrator)', [
    { kaynak: 'API /api/kpi', total_feedback: apiTotal, average_csat: apiAvg },
    { kaynak: 'SQL', total_feedback: sqlTotal, average_csat: sqlAvg }
  ], [
    `HTTP ${kpi.status} | SQL puanları: [${ratings.join(', ')}] | toplam ${agg.rows[0].toplam}`,
    'SQL: SELECT COUNT(*), ROUND(AVG(satisfaction_rating), 2) FROM Customer_Feedback;',
    `SONUÇ CSAT-09: ${ok ? 'PASS' : 'FAIL'}`
  ]);
  askShot();
}

// ---------------------------------------------------------------- AŞAMA 8
async function stage8() {
  state.unit = [];
  for (const [cmd, file] of [['npm run test:sla', 'test-sla.txt'], ['npm run test:csat-validation', 'test-csat-validation.txt']]) {
    const r = spawnSync(cmd, { cwd: BACKEND, env: ENV, shell: true, encoding: 'utf8' });
    const text = `${cmd}\n# ${nowTr()}\n${r.stdout}${r.stderr}\nexit code: ${r.status}`;
    out(path.join('unit', file), text);
    state.unit.push({ cmd, exit: r.status, file: `unit/${file}`, text });
  }
  saveState();
  summary('Unit testler (18 kabul testinin yerine geçmez)', [], state.unit.map((u) => {
    const lines = u.text.split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('>') && !l.startsWith('#') && l !== u.cmd);
    return [`$ ${u.cmd}`, ...lines.slice(-9).map((l) => '  ' + l), `  -> ${u.exit === 0 ? 'PASS' : 'FAIL'}`, ''].join('\n');
  }));
  askShot();
}

// ---------------------------------------------------------------- AŞAMA 9
function walk(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full, base) : [path.relative(base, full).replace(/\\/g, '/')];
  });
}

function scanSecrets() {
  const needles = [ENV.JWT_SECRET, (ENV.DB_PASSWORD || '').length >= 6 ? ENV.DB_PASSWORD : null];
  const seedSrc = fs.readFileSync(path.join(BACKEND, 'scripts', 'seed-passwords.js'), 'utf8');
  for (const m of seedSrc.matchAll(/\['[^']+@[^']+',\s*'([^']+)'\]/g)) needles.push(m[1]);
  return walk(EV).filter((f) => !/\.(png|jpe?g|zip)$/i.test(f)).filter((f) => {
    const text = fs.readFileSync(path.join(EV, f), 'utf8');
    return /eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]{8,}/.test(text) || /\$2[aby]\$\d\d\$[./\w]{20,}/.test(text) || needles.some((n) => n && text.includes(n));
  });
}

async function stage9() {
  if (await portBusy()) throw new Error('Önce çalışan backend\'i kapatın.');
  await restorePolicies();
  step('temizlik (yalnızca helpdesk_test_db)');
  const before = await countAll();
  const testTickets = await sql("SELECT ticket_id, ticket_number, title, status, sla_warning_sent, is_escalated, escalation_level FROM Tickets WHERE ticket_number LIKE 'WP21-%' OR title LIKE 'WP21 %' ORDER BY ticket_id");
  const testPolicies = await sql("SELECT sla_policy_id, policy_name FROM SLA_Policies WHERE policy_name LIKE 'WP21-%'");
  await deleteTickets(testTickets.rows.map((r) => r.ticket_id));
  await db.query("DELETE FROM SLA_Policies WHERE policy_name LIKE 'WP21-%'");
  const after = await countAll();
  const policiesNow = await rowsOf('SELECT * FROM SLA_Policies ORDER BY sla_policy_id');
  const policiesRestored = JSON.stringify(policiesNow) === JSON.stringify(state.baseline.policies);
  const seedNow = await rowsOf('SELECT ticket_id, ticket_number, status, sla_warning_sent, is_escalated, escalation_level FROM Tickets ORDER BY ticket_id');
  const seedSame = JSON.stringify(seedNow) === JSON.stringify(state.baseline.tickets);
  const server = await connect();
  const mainNow = await mainSnapshot(server);
  await server.end();
  const mainSame = JSON.stringify(mainNow) === JSON.stringify(state.baseline.main);
  const mainText = !state.baseline.main.exists && !mainNow.exists
    ? `${MAIN_DB} bu MySQL sunucusunda yok (dokunulacak veritabanı bulunmadı).`
    : (mainSame ? `${MAIN_DB}: tüm tabloların satır sayısı ve CHECKSUM değeri 1. aşamadakiyle aynı.` : `${MAIN_DB}: 1. aşamadan bu yana FARK VAR (başka bir uygulama yazmış olabilir; inceleyin).`);
  const cleanupFile = path.join(EV, 'general', 'cleanup.txt');
  const nothingLeft = !testTickets.rows.length && !testPolicies.rows.length && fs.existsSync(cleanupFile);
  const cleanupText = nothingLeft ? fs.readFileSync(cleanupFile, 'utf8').trimEnd() : [
    `Temizlik - ${nowTr()}`, '', 'Silinen test ticket\'ları:', testTickets.text, 'Silinen test politikaları:', testPolicies.text,
    'Kayıt sayıları:', table(Object.keys(before).map((k) => ({ tablo: k, baslangic: state.baseline.counts[k], temizlik_oncesi: before[k], temizlik_sonrasi: after[k] }))), '',
    `SLA_Policies başlangıçla aynı: ${policiesRestored}`, `Kalan ticket'lar başlangıçla aynı (durum/SLA alanları): ${seedSame}`,
    'seed:passwords test kullanıcılarının password_hash alanını güncelledi (beklenen; geri alınmadı).', mainText,
    `Ana DB önce : ${JSON.stringify(state.baseline.main)}`, `Ana DB sonra: ${JSON.stringify(mainNow)}`
  ].join('\n');
  out(path.join('general', 'cleanup.txt'), cleanupText);

  const missingShots = Object.values(SHOTS).map((s) => s[0]).filter((f) => !fs.existsSync(path.join(EV, f)));
  state.cleanup = { policiesRestored, seedSame, mainText, at: nowTr() };
  saveState();
  writeReport(missingShots, cleanupText);

  const leaks = scanSecrets();
  const zip = path.join(ROOT, 'docs', 'evidence', 'WP-21-evidence.zip');
  fs.rmSync(zip, { force: true });
  let zipped = false;
  if (!leaks.length) {
    const q = (s) => s.replace(/'/g, "''");
    const r = process.platform === 'win32'
      ? spawnSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -LiteralPath '${q(EV)}' -DestinationPath '${q(zip)}' -Force`], { encoding: 'utf8' })
      : spawnSync('zip', ['-qr', zip, path.basename(EV)], { cwd: path.dirname(EV), encoding: 'utf8' });
    zipped = r.status === 0;
    if (!zipped) say(r.stderr);
  }

  const counts = { PASS: 0, FAIL: 0, 'NOT RUN': 0 };
  for (const id of Object.keys(TITLES)) counts[state.results[id]?.status || 'NOT RUN']++;
  summary('Temizlik, rapor ve ZIP', [], [
    `Sonuç: PASS ${counts.PASS} | FAIL ${counts.FAIL} | NOT RUN ${counts['NOT RUN']} (18 kabul testi)`,
    `Politikalar geri yüklendi: ${policiesRestored}`,
    mainText,
    `Eksik ekran görüntüsü: ${missingShots.join(', ') || 'yok'}`,
    leaks.length ? `ZIP OLUŞTURULMADI - gizli bilgi olabilecek dosyalar: ${leaks.join(', ')}` : (zipped ? `ZIP: ${zip}` : 'ZIP oluşturulamadı'),
    '',
    'Şimdi docs\\evidence\\WP-21-evidence.zip dosyasını sohbete ekleyin; raporu kontrol edeceğim.'
  ]);
}

function writeReport(missingShots, cleanupText) {
  const fence = (t) => '```\n' + String(t).trimEnd() + '\n```';
  const read = (rel) => (fs.existsSync(path.join(EV, rel)) ? fs.readFileSync(path.join(EV, rel), 'utf8') : '(yok)');
  const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const git = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  const res = (id) => state.results[id] || { status: 'NOT RUN', ticket: '-', policy: '-', expected: '-', actual: 'Aşama çalıştırılmadı', notes: '' };
  const tbl = (prefix) => ['| Test | Senaryo | Ticket | Beklenen | Gerçek | Sonuç |', '|---|---|---|---|---|---|',
    ...Object.keys(TITLES).filter((i) => i.startsWith(prefix)).map((i) => `| ${i} | ${cell(TITLES[i])} | ${cell(res(i).ticket)} | ${cell(res(i).expected)} | ${cell(res(i).actual)} | **${res(i).status}** |`)].join('\n');
  const s = state.setup || {};
  const detail = Object.keys(TITLES).map((id) => {
    const r = res(id);
    const worker = r.worker ? fence(read(r.worker)) : 'Bu test worker davranışını sınamıyor.';
    return [`### ${id} - ${TITLES[id]} — ${r.status}`, '', `- Ticket: ${r.ticket}`, `- SLA policy: ${r.policy}`, `- Beklenen: ${r.expected}`,
      `- Gerçek: ${r.actual}`, `- Çalıştırma zamanı: ${r.at || '-'}`, r.notes ? `- Not: ${r.notes}` : '', '',
      '#### SQL (öncesi / sonrası)', fence(read(`sql/${id}.txt`)), '#### API istek / yanıt', fence(read(`api/${id}.txt`)),
      '#### Audit log', fence(read(`audit/${id}.txt`)), '#### Worker logu', worker].filter((x) => x !== '').join('\n');
  }).join('\n\n');
  const findings = Object.values(state.findings);
  const notPass = Object.keys(TITLES).filter((i) => res(i).status !== 'PASS');
  const report = [
    '# WP-21 SLA ve CSAT Test Sonuç Raporu', '',
    `- Rapor zamanı: ${nowTr()} (Europe/Istanbul)`, `- Git commit: ${git.status === 0 ? git.stdout.trim() : 'alınamadı (git deposu değil)'}`,
    `- İşletim sistemi: ${s.os || '-'} | Node ${s.node || '-'} | MySQL ${s.mysql || '-'}`, `- Veritabanı: ${TEST_DB} | Backend: ${BASE}`,
    '- Testler wp21-run.js ile çalıştırıldı (scripts/ klasörü). API testleri gerçek HTTP istekleridir.',
    '- Eşik testlerinde zaman geçişi, ticket created_at değeri SQL ile geriye çekilerek benzetildi.', '',
    '## 1. Veritabanı bağlantısı', s.ok === undefined ? 'NOT RUN' : `Bağlantı ${s.userCount ? 'başarılı' : 'sorunlu'}; kurulum çıktısı: general/database-setup.sql.txt`, '',
    '## 2. Backend ve health kontrolü', s.health ? `${s.health} — ${s.ok ? 'PASS' : 'FAIL'}\n\n${fence((s.startLines || []).join('\n'))}\nWorker aralığı: ${s.interval ? s.interval + ' ms (.env)' : 'varsayılan 60 sn'}` : 'NOT RUN', '',
    '## 3. SLA-01 – SLA-09', tbl('SLA'), '', '## 4. CSAT-01 – CSAT-09', tbl('CSAT'), '',
    '## 5–7. Test bazında SQL, API, audit ve worker çıktıları', detail, '',
    '## 8. Unit test sonuçları (kabul testi değildir)', state.unit ? state.unit.map((u) => `### ${u.cmd} — ${u.exit === 0 ? 'PASS' : 'FAIL'}\n${fence(u.text)}`).join('\n\n') : 'NOT RUN', '',
    '## 9. PASS / FAIL / NOT RUN gerekçeleri', 'PASS: tablodaki beklenen koşulların tamamı SQL ve HTTP sonuçlarıyla doğrulandı. FAIL: en az bir koşul sağlanmadı. NOT RUN: aşama çalışmadı veya yarıda kaldı.',
    notPass.length ? notPass.map((i) => `- ${i} ${res(i).status}: ${res(i).actual}`).join('\n') : '18 testin tamamı PASS.', '',
    '## 10. Bulgular, çözülemeyen hatalar ve eksikler',
    ...findings.map((f) => `- ${f}`),
    '- Worker başarılı uyarı/eskalasyonlar için log satırı yazmıyor (kodda yalnızca başlatma ve hata logu var); worker eylemlerinin kanıtı Audit_Logs kayıtlarıdır.',
    ...Object.entries(state.errors || {}).map(([k, v]) => `- Aşama ${k} hatası (${v.at}): ${cell(v.message)}`),
    missingShots.length ? `- Eksik ekran görüntüleri: ${missingShots.join(', ')}` : '- İstenen 8 ekran görüntüsünün tamamı klasörde.', '',
    '## 11. Kanıt klasörünün içeriği', fence([...walk(EV).filter((f) => f !== 'WP-21_Test_Report.md'), 'WP-21_Test_Report.md'].sort().join('\n')), '',
    '## 12. Test verisi değişiklikleri ve temizlik', fence(cleanupText), ''
  ].join('\n');
  out('WP-21_Test_Report.md', report);
}

// ---------------------------------------------------------------- giriş
const STAGES = { 1: stage1, 2: stage2, 3: stage3, 4: stage4, 5: stage5, 6: stage6, 7: stage7, 8: stage8, 9: stage9 };

process.on('exit', killBackendSync);
process.on('SIGINT', () => process.exit(130));

(async () => {
  if (!STAGES[STAGE]) {
    say('Kullanım: node docs/evidence/WP-21/scripts/wp21-run.js <1-9>');
    return;
  }
  try {
    loadState();
    say(`WP-21 aşama ${STAGE} başladı...`);
    if (STAGE !== 1) {
      if (!state.setup?.ok) throw new Error('Önce 1. aşama başarıyla tamamlanmalı.');
      loadLibs();
      loadEnv();
      await openDb();
    }
    await STAGES[STAGE]();
    if (state.errors) delete state.errors[STAGE];
    if (STAGE !== 1 || state.setup) saveState();
  } catch (err) {
    const message = err.code === 'ER_ACCESS_DENIED_ERROR' ? `MySQL girişi reddedildi. backend\\.env içindeki DB_USER / DB_PASSWORD değerlerini kontrol edin. (${err.message})`
      : err.code === 'ECONNREFUSED' ? `MySQL sunucusuna bağlanılamadı; MySQL servisi çalışıyor mu? (${err.message})` : err.message;
    state.errors = { ...(state.errors || {}), [STAGE]: { at: nowTr(), message } };
    saveState();
    out(path.join('logs', `stage-${STAGE}-error.txt`), `${nowTr()}\n${err.stack}`);
    console.error(`\nHATA (aşama ${STAGE}): ${message}`);
    console.error(`Ayrıntı: docs\\evidence\\WP-21\\logs\\stage-${STAGE}-error.txt  — bu hatayı sohbete yapıştırın.`);
    process.exitCode = 1;
  } finally {
    if (STAGE === 4 && db) await restorePolicies().catch((e) => console.error('UYARI: politikalar geri yüklenemedi:', e.message));
    await stopBackend().catch(() => {});
    if (db) await db.end().catch(() => {});
  }
})();

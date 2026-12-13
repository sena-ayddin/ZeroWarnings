// WP-24 retest – UI change request actions with database verification (TC-17, TC-21, TC-22)
// Precondition: fresh helpdesk_db (schema.sql + seed.sql + seed:passwords), API :3000, frontend :5500
// Usage: node ui-cr-actions-check.js <chrome|msedge|firefox> [frontendUrl] [outDir]
const path = require('path'); const fs = require('fs');
const { chromium, firefox } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const which = process.argv[2] || 'chrome'; const FE = process.argv[3] || 'http://localhost:5500';
const outDir = process.argv[4] || path.join(__dirname, '..', 'browser', which); fs.mkdirSync(outDir, { recursive: true });
const API = 'http://localhost:3000/api';
const results = [];
const rec = (id, name, expected, actual) => { const ok = JSON.stringify(expected) === JSON.stringify(actual); results.push({ id, name, expected, actual, status: ok ? 'PASS' : 'FAIL' }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name} (beklenen ${JSON.stringify(expected)}, gelen ${JSON.stringify(actual)})`); };
const apiStatuses = async () => {
  const t = (await (await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'elif@iku.edu.tr', password: 'Admin123!' }) })).json()).token;
  const j = await (await fetch(`${API}/change-requests`, { headers: { Authorization: `Bearer ${t}` } })).json();
  return Object.fromEntries(j.change_requests.map((c) => [c.ticket_number, `${c.status}/${c.ticket_status}`]));
};
(async () => {
  const browser = await (which === 'firefox' ? firefox.launch() : chromium.launch({ executablePath: which === 'msedge' ? (process.env.EDGE_PATH || '/opt/microsoft/msedge/msedge') : (process.env.CHROME_PATH || '/usr/bin/google-chrome') }));
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
  const login = async (e, p) => { await page.goto(`${FE}/login.html`); await page.evaluate(() => localStorage.clear()); await page.goto(`${FE}/login.html`); await page.fill('#emailInput', e); await page.fill('#passwordInput', p); await Promise.all([page.waitForURL(/index\.html/, { timeout: 5000 }).catch(() => {}), page.click('#loginBtn')]); };
  const click = async (code, cls) => { await page.goto(`${FE}/change-requests.html`); await page.waitForTimeout(800); await page.locator('#crTableBody tr', { hasText: code }).locator(`button.${cls}`).click(); await page.waitForTimeout(1000); };
  const before = await apiStatuses();
  rec('U-00', 'Seed başlangıç durumları', { 'CHG-2001': 'Pending/Open', 'CHG-2002': 'Approved/In Progress', 'CHG-2003': 'Pending/Open' }, before);
  await login('elif@iku.edu.tr', 'Admin123!');
  await click('CHG-2001', 'btn-reject');
  await page.screenshot({ path: path.join(outDir, '13-admin-click-reject.png'), fullPage: true });
  let s = await apiStatuses();
  rec('U-01', 'Admin "Reddet" CHG-2001 -> Rejected, bilet Closed; diğerleri değişmez', { 'CHG-2001': 'Rejected/Closed', 'CHG-2002': 'Approved/In Progress', 'CHG-2003': 'Pending/Open' }, s);
  await click('CHG-2003', 'btn-approve');
  s = await apiStatuses();
  rec('U-02', 'Admin "Onayla" CHG-2003 -> Approved, bilet In Progress', 'Approved/In Progress', s['CHG-2003']);
  await login('mehmet@iku.edu.tr', 'Tech123!');
  await click('CHG-2003', 'btn-failed');
  await page.screenshot({ path: path.join(outDir, '14-technician-click-failed.png'), fullPage: true });
  s = await apiStatuses();
  rec('U-03', 'Technician "Başarısız" CHG-2003 -> Failed, bilet Closed; CHG-2002 değişmez', { 'CHG-2001': 'Rejected/Closed', 'CHG-2002': 'Approved/In Progress', 'CHG-2003': 'Failed/Closed' }, s);
  await click('CHG-2002', 'btn-implement');
  await page.screenshot({ path: path.join(outDir, '15-technician-click-implemented-final.png'), fullPage: true });
  s = await apiStatuses();
  rec('U-04', 'Technician "Uygulandı" CHG-2002 -> Implemented, bilet Resolved', 'Implemented/Resolved', s['CHG-2002']);
  const version = browser.version(); await browser.close();
  fs.writeFileSync(path.join(outDir, 'ui-cr-actions-results.json'), JSON.stringify({ browser: which, version, executed_at: new Date().toISOString(), results }, null, 2));
  console.log(`\n${which} ${version}: ${results.filter((r) => r.status === 'PASS').length}/${results.length} PASS`);
})().catch((e) => { console.error('HATA', e); process.exit(1); });

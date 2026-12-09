// WP-24 – NFR-01 / NFR-06 tarayıcı kontrol listesi otomasyonu (Playwright)
// Ön koşul: taze seed edilmiş helpdesk_db, backend :3000'de, frontend :5500'de statik sunuluyor
//   (örn. `npx http-server frontend -p 5500`).
// Kullanım: node browser-check.js <chrome|msedge|firefox> [frontendUrl]
//   Playwright gerekir: `npm i playwright` (tarayıcı yolu için CHROME_PATH / EDGE_PATH ortam değişkenleri kullanılabilir).
const path = require('path');
const fs = require('fs');
const { chromium, firefox } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const which = process.argv[2] || 'chrome';
const FE = process.argv[3] || 'http://localhost:5500';
const outDir = path.join(__dirname, '..', 'browser', which);
fs.mkdirSync(outDir, { recursive: true });
const results = [];
const rec = (id, name, expected, actual, ok, shot) => {
  results.push({ id, name, expected, actual, status: ok ? 'PASS' : 'FAIL', screenshot: shot ? `browser/${which}/${shot}` : null });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name} -> ${actual}`);
};

(async () => {
  const launch = which === 'firefox'
    ? firefox.launch()
    : chromium.launch({ executablePath: which === 'msedge' ? (process.env.EDGE_PATH || '/opt/microsoft/msedge/msedge') : (process.env.CHROME_PATH || '/usr/bin/google-chrome') });
  const browser = await launch;
  const version = browser.version();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'tr-TR' });
  const page = await ctx.newPage();
  const consoleErrors = []; const jsErrors = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`${page.url().split('/').pop()}: ${m.text().split('\n')[0]}`); });
  page.on('pageerror', (e) => jsErrors.push(`${page.url().split('/').pop()}: ${e.message}`));
  const shot = async (name) => { await page.screenshot({ path: path.join(outDir, name), fullPage: true }); return name; };
  const login = async (email, pw) => {
    await page.goto(`${FE}/login.html`);
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${FE}/login.html`);
    await page.fill('#emailInput', email); await page.fill('#passwordInput', pw);
    await Promise.all([page.waitForURL(/index\.html/, { timeout: 5000 }).catch(() => {}), page.click('#loginBtn')]);
  };
  const crRow = (code) => page.locator('#crTableBody tr', { hasText: code });

  // B-01 Giriş
  await page.goto(`${FE}/login.html`);
  let s = await shot('01-login.png');
  await login('ahmet@iku.edu.tr', 'Emp123!');
  rec('B-01', 'Employee girişi ve ana sayfaya yönlendirme', 'index.html', page.url().split('/').pop(), page.url().endsWith('index.html'), s);
  s = await shot('02-home-employee.png');

  // B-02 Incident oluşturma
  await page.goto(`${FE}/create-ticket.html`);
  await page.fill('#subjInput', 'Tarayıcı testi – yazıcı çalışmıyor');
  await page.fill('#descInput', 'WP-24 tarayıcı uyumluluk testi');
  await page.selectOption('#prioSelect', { index: 1 }).catch(() => {});
  s = await shot('03-create-incident-form.png');
  await Promise.all([page.waitForURL(/dashboard\.html/, { timeout: 5000 }).catch(() => {}), page.click('#ticketForm button[type=submit], #ticketForm .btn-submit, button:has-text("Submit")')]);
  await page.waitForTimeout(800);
  const listed = await page.locator('#ticketListBody').innerText().catch(() => '');
  s = await shot('04-dashboard-after-incident.png');
  rec('B-02', 'Incident formu gönderilir ve listede görünür', 'dashboard.html + bilet listede', `${page.url().split('/').pop()} / listede=${listed.includes('yazıcı çalışmıyor')}`, page.url().endsWith('dashboard.html') && listed.includes('yazıcı çalışmıyor'), s);

  // B-03 Değişiklik talebi oluşturma (UI)
  await page.goto(`${FE}/create-ticket.html`);
  await page.check('input[name=reqType][value="Change Request"]');
  await page.fill('#subjInput', 'Tarayıcı testi – VPN erişimi');
  await page.fill('#descInput', 'WP-24 değişiklik talebi formu testi');
  await page.fill('#justificationInput', 'Uzaktan çalışma');
  await Promise.all([page.waitForURL(/change-requests\.html/, { timeout: 5000 }).catch(() => {}), page.click('#ticketForm button[type=submit], #ticketForm .btn-submit, button:has-text("Submit")')]);
  await page.waitForTimeout(800);
  const crErr = await page.locator('#createErrorBanner').innerText().catch(() => '');
  s = await shot('05-create-change-request-result.png');
  rec('B-03', 'Değişiklik talebi formu gönderilir', 'HTTP 201, change-requests.html', page.url().endsWith('change-requests.html') ? 'change-requests.html' : `formda kaldı: "${crErr.trim().slice(0, 120)}"`, page.url().endsWith('change-requests.html'), s);

  // B-04 Talep listesi alanları (Employee)
  await page.goto(`${FE}/change-requests.html`); await page.waitForTimeout(800);
  const rowTxt = await crRow('CHG-2001').innerText().catch(() => '');
  s = await shot('06-change-requests-employee.png');
  rec('B-04', 'Talep listesinde başlık / etki / risk görünür (CHG-2001)', 'Başlık "E-posta Sunucusu..." ve etki/risk değerleri', rowTxt.replace(/\s+/g, ' ').slice(0, 140), rowTxt.includes('E-posta Sunucusu') && !/\t-\t-\t/.test(rowTxt), s);

  // B-05 Teknisyen Uygulandı / Başarısız düğmeleri
  await login('mehmet@iku.edu.tr', 'Tech123!');
  await page.goto(`${FE}/change-requests.html`); await page.waitForTimeout(800);
  const btnCount = await crRow('CHG-2002').locator('button.btn-implement, button.btn-failed').count();
  s = await shot('07-change-requests-technician.png');
  rec('B-05', 'Technician Approved talepte "Uygulandı" ve "Başarısız" düğmelerini görür', '2 düğme', `${btnCount} düğme`, btnCount === 2, s);
  await crRow('CHG-2002').locator('button.btn-implement').click().catch(() => {});
  await page.waitForTimeout(1000);
  const afterTxt = await crRow('CHG-2002').innerText().catch(() => '');
  const banner = await page.locator('#crErrorBanner').innerText().catch(() => '');
  s = await shot('08-technician-click-implemented.png');
  rec('B-06', '"Uygulandı" tıklanınca CHG-2002 Implemented olur', 'Implemented', /Implemented/.test(afterTxt) ? 'Implemented' : `durum değişmedi; hata: "${banner.trim().slice(0, 120)}"`, /Implemented/.test(afterTxt), s);

  // B-07 Admin onay düğmeleri
  await login('elif@iku.edu.tr', 'Admin123!');
  await page.goto(`${FE}/change-requests.html`); await page.waitForTimeout(800);
  await crRow('CHG-2003').locator('button.btn-approve').click().catch(() => {});
  await page.waitForTimeout(1000);
  const aTxt = await crRow('CHG-2003').innerText().catch(() => '');
  const aBanner = await page.locator('#crErrorBanner').innerText().catch(() => '');
  s = await shot('09-admin-click-approve.png');
  rec('B-07', '"Onayla" tıklanınca CHG-2003 Approved olur', 'Approved', /Approved/.test(aTxt) ? 'Approved' : `durum değişmedi; hata: "${aBanner.trim().slice(0, 120)}"`, /Approved/.test(aTxt), s);

  // B-08 Dashboard KPI + SLA (Admin)
  await page.goto(`${FE}/dashboard.html`); await page.waitForTimeout(1200);
  const kpiTotal = (await page.locator('#kpiTotalTickets').innerText().catch(() => '')).trim();
  s = await shot('10-dashboard-admin-kpi.png');
  rec('B-08', 'Dashboard KPI kartları ve SLA tablosu yüklenir', 'Toplam bilet sayısı görünür', `kpiTotalTickets="${kpiTotal}"`, /\d/.test(kpiTotal), s);

  // B-09 CSAT sonuçları sayfası (Admin)
  await page.goto(`${FE}/feedback-results.html`); await page.waitForTimeout(1000);
  const fr = (await page.locator('#summary').innerText().catch(() => '')) + ' ' + (await page.locator('#message').innerText().catch(() => ''));
  s = await shot('11-feedback-results-admin.png');
  rec('B-09', 'CSAT sonuçları sayfası yüklenir', '"Toplam geri bildirim: N"', fr.trim().slice(0, 120), /Toplam geri bildirim/.test(fr), s);

  // B-10 Anket sayfası (Employee)
  await login('ahmet@iku.edu.tr', 'Emp123!');
  await page.goto(`${FE}/feedback.html`); await page.waitForTimeout(1000);
  const opts = await page.locator('#resolvedTicketSelect option').count();
  s = await shot('12-feedback-survey-employee.png');
  rec('B-10', 'CSAT anket sayfası açılır ve form görünür', 'Form ve bilet seçimi görünür', `${opts} seçenek`, await page.locator('#csatForm').isVisible(), s);

  // B-11 Konsol hataları
  rec('B-11', 'Yakalanmamış JavaScript hatası (uncaught exception) yok', '0 hata', `${jsErrors.length} hata (konsoldaki tüm hata satırları: ${consoleErrors.length}, results.json içinde)`, jsErrors.length === 0, null);

  await browser.close();
  const out = { browser: which, version, executed_at: new Date().toISOString(), viewport: '1366x768', headless: true, results, jsErrors, consoleErrors };
  fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify(out, null, 2));
  console.log(`\n${which} ${version}: ${results.filter((r) => r.status === 'PASS').length}/${results.length} PASS`);
  consoleErrors.forEach((e) => console.log('  konsol:', e));
})().catch((e) => { console.error('HATA', e); process.exit(1); });

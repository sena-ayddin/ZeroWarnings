# WP-24 – Firefox browser checklist (B-01..B-11) and change request button checks (U-00..U-04)
# Same steps and pass rules as browser-check.js and ui-cr-actions-check.js, but driven with
# Selenium + geckodriver, because Playwright needs its own patched Firefox build.
#
# Precondition: fresh helpdesk_db (schema.sql + seed.sql + npm run seed:passwords),
#               API on :3000, frontend on :5500 (npx http-server frontend -p 5500).
# Usage:  pip install selenium
#         python browser-check-firefox.py <checklist|actions> [outDir]
#         FIREFOX_BIN / GECKODRIVER can point to the binaries.
# Run "checklist" on a fresh database, reset the database, then run "actions".
import json, os, sys, time, urllib.request
from datetime import datetime, timezone
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
from selenium.webdriver.support.ui import Select

MODE = sys.argv[1] if len(sys.argv) > 1 else 'checklist'
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'retest-2026-12-11', 'browser', 'firefox')
FE = os.environ.get('FE_URL', 'http://localhost:5500')
API = 'http://localhost:3000/api'
os.makedirs(OUT, exist_ok=True)

opts = Options()
opts.add_argument('-headless')
opts.add_argument('--width=1366'); opts.add_argument('--height=768')
opts.set_preference('intl.accept_languages', 'tr-TR')
opts.enable_bidi = True
if os.environ.get('FIREFOX_BIN'): opts.binary_location = os.environ['FIREFOX_BIN']
svc = Service(os.environ['GECKODRIVER']) if os.environ.get('GECKODRIVER') else Service()
d = webdriver.Firefox(options=opts, service=svc)
d.set_window_size(1366, 768)
version = d.capabilities.get('browserVersion')

js_errors = []
try:
    d.script.add_javascript_error_handler(lambda e: js_errors.append(f"{e.text}"))
    js_capture = True
except Exception as e:  # BiDi not available
    js_capture = False

results = []
def rec(rid, name, expected, actual, ok, shot=None):
    results.append({'id': rid, 'name': name, 'expected': expected, 'actual': actual, 'status': 'PASS' if ok else 'FAIL',
                    'screenshot': f'browser/firefox/{shot}' if shot else None})
    print(f"{'PASS' if ok else 'FAIL'}  {rid}  {name} -> {actual}")

def shot(name):
    d.get_full_page_screenshot_as_file(os.path.join(OUT, name)); return name

def page(): return d.current_url.split('/')[-1]

def wait_url(part, timeout=5):
    end = time.time() + timeout
    while time.time() < end:
        if part in d.current_url: return True
        time.sleep(0.1)
    return False

def text(css):
    try: return d.find_element(By.CSS_SELECTOR, css).text
    except Exception: return ''

def login(email, pw):
    d.get(f'{FE}/login.html'); d.execute_script('localStorage.clear()')
    d.get(f'{FE}/login.html')
    d.find_element(By.ID, 'emailInput').send_keys(email)
    d.find_element(By.ID, 'passwordInput').send_keys(pw)
    d.find_element(By.ID, 'loginBtn').click(); wait_url('index.html')

def cr_row(code):
    for r in d.find_elements(By.CSS_SELECTOR, '#crTableBody tr'):
        if code in r.text: return r
    return None

def click_btn(code, cls):
    d.get(f'{FE}/change-requests.html'); time.sleep(0.8)
    r = cr_row(code)
    if r is not None:
        b = r.find_elements(By.CSS_SELECTOR, f'button.{cls}')
        if b: b[0].click()
    time.sleep(1)

def submit_form():
    d.find_element(By.CSS_SELECTOR, '#ticketForm .btn-submit').click()

def api_statuses():
    req = urllib.request.Request(f'{API}/auth/login', data=json.dumps({'email': 'elif@iku.edu.tr', 'password': 'Admin123!'}).encode(),
                                 headers={'Content-Type': 'application/json'})
    tok = json.load(urllib.request.urlopen(req))['token']
    j = json.load(urllib.request.urlopen(urllib.request.Request(f'{API}/change-requests', headers={'Authorization': f'Bearer {tok}'})))
    return {c['ticket_number']: f"{c['status']}/{c['ticket_status']}" for c in j['change_requests']}

def rec_eq(rid, name, expected, actual):
    ok = expected == actual
    results.append({'id': rid, 'name': name, 'expected': expected, 'actual': actual, 'status': 'PASS' if ok else 'FAIL'})
    print(f"{'PASS' if ok else 'FAIL'}  {rid}  {name} (beklenen {json.dumps(expected, ensure_ascii=False)}, gelen {json.dumps(actual, ensure_ascii=False)})")

try:
    if MODE == 'checklist':
        d.get(f'{FE}/login.html'); s = shot('01-login.png')
        login('ahmet@iku.edu.tr', 'Emp123!')
        rec('B-01', 'Employee girişi ve ana sayfaya yönlendirme', 'index.html', page(), d.current_url.endswith('index.html'), s)
        shot('02-home-employee.png')

        d.get(f'{FE}/create-ticket.html')
        d.find_element(By.ID, 'subjInput').send_keys('Tarayıcı testi – yazıcı çalışmıyor')
        d.find_element(By.ID, 'descInput').send_keys('WP-24 tarayıcı uyumluluk testi')
        Select(d.find_element(By.ID, 'prioSelect')).select_by_index(1)
        shot('03-create-incident-form.png')
        submit_form(); wait_url('dashboard.html'); time.sleep(0.8)
        listed = text('#ticketListBody')
        s = shot('04-dashboard-after-incident.png')
        rec('B-02', 'Incident formu gönderilir ve listede görünür', 'dashboard.html + bilet listede',
            f"{page()} / listede={'yazıcı çalışmıyor' in listed}", d.current_url.endswith('dashboard.html') and 'yazıcı çalışmıyor' in listed, s)

        d.get(f'{FE}/create-ticket.html')
        d.find_element(By.CSS_SELECTOR, 'input[name=reqType][value="Change Request"]').click()
        d.find_element(By.ID, 'subjInput').send_keys('Tarayıcı testi – VPN erişimi')
        d.find_element(By.ID, 'descInput').send_keys('WP-24 değişiklik talebi formu testi')
        d.find_element(By.ID, 'justificationInput').send_keys('Uzaktan çalışma')
        submit_form(); wait_url('change-requests.html'); time.sleep(0.8)
        err = text('#createErrorBanner')
        s = shot('05-create-change-request-result.png')
        ok = d.current_url.endswith('change-requests.html')
        rec('B-03', 'Değişiklik talebi formu gönderilir', 'HTTP 201, change-requests.html',
            'change-requests.html' if ok else f'formda kaldı: "{err.strip()[:120]}"', ok, s)

        d.get(f'{FE}/change-requests.html'); time.sleep(0.8)
        r = cr_row('CHG-2001'); cells = [c.text.strip() for c in r.find_elements(By.TAG_NAME, 'td')] if r is not None else []
        s = shot('06-change-requests-employee.png')
        ok = bool(cells) and 'E-posta Sunucusu' in cells[1] and cells[2] not in ('', '-') and cells[3] not in ('', '-')
        rec('B-04', 'Talep listesinde başlık / etki / risk görünür (CHG-2001)', 'Başlık "E-posta Sunucusu..." ve etki/risk değerleri',
            ' | '.join(c.replace('\n', ' ') for c in cells)[:160], ok, s)

        login('mehmet@iku.edu.tr', 'Tech123!')
        d.get(f'{FE}/change-requests.html'); time.sleep(0.8)
        r = cr_row('CHG-2002'); n = len(r.find_elements(By.CSS_SELECTOR, 'button.btn-implement, button.btn-failed')) if r is not None else 0
        s = shot('07-change-requests-technician.png')
        rec('B-05', 'Technician Approved talepte "Uygulandı" ve "Başarısız" düğmelerini görür', '2 düğme', f'{n} düğme', n == 2, s)
        if r is not None and n: r.find_element(By.CSS_SELECTOR, 'button.btn-implement').click()
        time.sleep(1)
        r = cr_row('CHG-2002'); after = r.text if r is not None else ''
        s = shot('08-technician-click-implemented.png')
        rec('B-06', '"Uygulandı" tıklanınca CHG-2002 Implemented olur', 'Implemented',
            'Implemented' if 'Implemented' in after else f'durum değişmedi; hata: "{text("#crErrorBanner").strip()[:120]}"', 'Implemented' in after, s)

        login('elif@iku.edu.tr', 'Admin123!')
        click_btn('CHG-2003', 'btn-approve')
        r = cr_row('CHG-2003'); a = r.text if r is not None else ''
        s = shot('09-admin-click-approve.png')
        rec('B-07', '"Onayla" tıklanınca CHG-2003 Approved olur', 'Approved',
            'Approved' if 'Approved' in a else f'durum değişmedi; hata: "{text("#crErrorBanner").strip()[:120]}"', 'Approved' in a, s)

        d.get(f'{FE}/dashboard.html'); time.sleep(1.2)
        k = text('#kpiTotalTickets').strip()
        s = shot('10-dashboard-admin-kpi.png')
        rec('B-08', 'Dashboard KPI kartları ve SLA tablosu yüklenir', 'Toplam bilet sayısı görünür', f'kpiTotalTickets="{k}"', any(ch.isdigit() for ch in k), s)

        d.get(f'{FE}/feedback-results.html'); time.sleep(1)
        fr = (text('#summary') + ' ' + text('#message')).strip()
        s = shot('11-feedback-results-admin.png')
        rec('B-09', 'CSAT sonuçları sayfası yüklenir', '"Toplam geri bildirim: N"', fr[:120], 'Toplam geri bildirim' in fr, s)

        login('ahmet@iku.edu.tr', 'Emp123!')
        d.get(f'{FE}/feedback.html'); time.sleep(1)
        o = len(d.find_elements(By.CSS_SELECTOR, '#resolvedTicketSelect option'))
        s = shot('12-feedback-survey-employee.png')
        rec('B-10', 'CSAT anket sayfası açılır ve form görünür', 'Form ve bilet seçimi görünür', f'{o} seçenek',
            d.find_element(By.ID, 'csatForm').is_displayed(), s)

        if js_capture:
            rec('B-11', 'Yakalanmamış JavaScript hatası (uncaught exception) yok', '0 hata', f'{len(js_errors)} hata', len(js_errors) == 0)
        else:
            results.append({'id': 'B-11', 'name': 'Yakalanmamış JavaScript hatası yok', 'status': 'NOT RUN', 'actual': 'BiDi hata yakalama kullanılamadı'})
            print('NOT RUN  B-11')
        out_name = 'results.json'
    else:
        rec_eq('U-00', 'Seed başlangıç durumları', {'CHG-2001': 'Pending/Open', 'CHG-2002': 'Approved/In Progress', 'CHG-2003': 'Pending/Open'}, api_statuses())
        login('elif@iku.edu.tr', 'Admin123!')
        click_btn('CHG-2001', 'btn-reject'); shot('13-admin-click-reject.png')
        rec_eq('U-01', 'Admin "Reddet" CHG-2001 -> Rejected, bilet Closed; diğerleri değişmez',
               {'CHG-2001': 'Rejected/Closed', 'CHG-2002': 'Approved/In Progress', 'CHG-2003': 'Pending/Open'}, api_statuses())
        click_btn('CHG-2003', 'btn-approve')
        rec_eq('U-02', 'Admin "Onayla" CHG-2003 -> Approved, bilet In Progress', 'Approved/In Progress', api_statuses()['CHG-2003'])
        login('mehmet@iku.edu.tr', 'Tech123!')
        click_btn('CHG-2003', 'btn-failed'); shot('14-technician-click-failed.png')
        rec_eq('U-03', 'Technician "Başarısız" CHG-2003 -> Failed, bilet Closed; CHG-2002 değişmez',
               {'CHG-2001': 'Rejected/Closed', 'CHG-2002': 'Approved/In Progress', 'CHG-2003': 'Failed/Closed'}, api_statuses())
        click_btn('CHG-2002', 'btn-implement'); shot('15-technician-click-implemented-final.png')
        rec_eq('U-04', 'Technician "Uygulandı" CHG-2002 -> Implemented, bilet Resolved', 'Implemented/Resolved', api_statuses()['CHG-2002'])
        out_name = 'ui-cr-actions-results.json'
finally:
    d.quit()

out = {'browser': 'firefox', 'version': version, 'driver': 'Selenium + geckodriver', 'executed_at': datetime.now(timezone.utc).isoformat(),
       'viewport': '1366x768', 'headless': True, 'results': results, 'jsErrors': js_errors}
with open(os.path.join(OUT, out_name), 'w', encoding='utf-8') as f: json.dump(out, f, ensure_ascii=False, indent=2)
print(f"\nfirefox {version}: {sum(r['status'] == 'PASS' for r in results)}/{len(results)} PASS")

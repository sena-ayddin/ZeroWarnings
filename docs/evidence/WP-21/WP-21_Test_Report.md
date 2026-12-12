# WP-21 SLA ve CSAT Test Sonuç Raporu

- Rapor zamanı: 2026-12-12 17:00:51 (Europe/Istanbul)
- Git commit: alınamadı (git deposu değil)
- İşletim sistemi: Windows_NT 10.0.26300 (win32) | Node 24.18.0 | MySQL 8.0.46
- Veritabanı: helpdesk_test_db | Backend: http://localhost:3000
- Testler wp21-run.js ile çalıştırıldı (scripts/ klasörü). API testleri gerçek HTTP istekleridir.
- Eşik testlerinde zaman geçişi, ticket created_at değeri SQL ile geriye çekilerek benzetildi.
- Komutlar kullanıcının kendi Windows bilgisayarında çalıştırıldı. Backend her aşamada betik tarafından `npm start` ile başlatılıp durduruldu.
- SQL çıktıları betik tarafından mysql2 ile alınıp mysql istemcisi biçiminde yazıldı (`mysql>` satırı, mysql komut istemcisinin kullanıldığı anlamına gelmez). API istekleri Node fetch ile gönderildi.
- Test verisi: SLA-01–04 `npm run sla:testdata`; SLA-05 (kontrol ticket'ı dahil) ve SLA-09 SQL INSERT; SLA-07, SLA-08 ve CSAT ticket'ları gerçek API ile.
- `Local_Code_Checks.md` 2026-12-10 tarihli önceki yerel kontroldür; oradaki NOT RUN ifadeleri bu çalıştırmadan öncesine aittir.
- `docs/Acceptance_SLA_CSAT.md` ve uygulama kodu değiştirilmedi.

## Özet
- **Kabul testleri: 18/18 PASS** (SLA 9/9, CSAT 9/9). FAIL 0, NOT RUN 0.
- Unit test komutları: 2/2 başarılı (kabul testlerinin yerine sayılmadı).
- Temizlik: 19 test ticket'ı, 8 test politikası, 3 geri bildirim ve 36 audit kaydı silindi; SLA politikaları başlangıç değerlerinde.
- **PASS, uygulamada sorun olmadığı anlamına gelmiyor:** testler sırasında 3 hata adayı bulundu (B1–B3, bölüm 10).

## 1. Veritabanı bağlantısı
Bağlantı başarılı. `.env` içinde ve `SELECT DATABASE()` sonucunda veritabanı `helpdesk_test_db`. Kurulumun tamamı: `general/database-setup.sql.txt`.

```
mysql> SELECT DATABASE() AS db, VERSION() AS mysql_version;
+------------------+---------------+
| db               | mysql_version |
+------------------+---------------+
| helpdesk_test_db | 8.0.46        |
+------------------+---------------+
(1 satır)

mysql> SHOW TABLES;
+----------------------------+
| Tables_in_helpdesk_test_db |
+----------------------------+
| audit_logs                 |
| change_requests            |
| customer_feedback          |
| sla_policies               |
| tickets                    |
| users                      |
+----------------------------+
(6 satır)
```

## 2. Backend ve health kontrolü
HTTP 200 {"status":"ok","database":"up","time":"2026-12-12T13:43:01.918Z"} — PASS

```
[2026-12-12 16:43:01] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:43:01] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:43:01] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:43:01] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```
Worker aralığı: varsayılan 60 sn

## 3. SLA-01 – SLA-09
| Test | Senaryo | Ticket | Beklenen | Gerçek | Sonuç |
|---|---|---|---|---|---|
| SLA-01 | Uyarı eşiğinin altındaki ticket | WP21-SLA-SLA-01-1797083225824 (id 5) | warning_sent=0, level=1, SLA audit yok | warning_sent=0 escalated=0 level=1; audit: yok; API sla_status=ON_TRACK | **PASS** |
| SLA-02 | %75 uyarı eşiği | WP21-SLA-SLA-02-1797083225832 (id 6) | warning_sent=1, eskalasyon yok, WARNING_75 audit 1 kez | warning_sent=1 escalated=0 level=1; audit: WARNING_75_PERCENT; API sla_status=ON_TRACK | **PASS** |
| SLA-03 | %100 eskalasyon (Level 2) | WP21-SLA-SLA-03-1797083225837 (id 7) | escalated=1, level=2, ESCALATED_LEVEL_2 audit | warning_sent=1 escalated=1 level=2; audit: WARNING_75_PERCENT, ESCALATED_LEVEL_2; API sla_status=ON_TRACK | **PASS** |
| SLA-04 | %150 eskalasyon (Level 3) | WP21-SLA-SLA-04-1797083225842 (id 8) | level=3, ESCALATED_LEVEL_3 audit | warning_sent=1 escalated=1 level=3; audit: WARNING_75_PERCENT, ESCALATED_LEVEL_3; API sla_status=WARNING | **PASS** |
| SLA-05 | Resolved ticket yeniden eskale edilmez | WP21-SLA-05-1797083225897 (id 9) | Resolved; sonraki taramada level=2 kalır, LEVEL_3 audit yok | warning_sent=1 escalated=1 level=2; audit: WARNING_75_PERCENT, ESCALATED_LEVEL_2; API sla_status=WARNING | **PASS** |
| SLA-06 | SLA alerts rol erişimi | WP21-SLA-SLA-04-1797083225842 (id 8), WP21-SLA-CANARY-1797083228023 (id 10) | Technician 200, Administrator 200, Employee 403; listede yalnızca WARNING/ESCALATED | Technician 200, Administrator 200, Employee 403, tokensız 401; 2 kayıt, hepsi WARNING/ESCALATED: evet | **PASS** |
| SLA-07 | Aktif politika değişikliği API'ye yansır | INC-1026 (id 12); karşılaştırma: INC-1025 (id 11) | Yeni ticket 60 dk; resolution_due_at = açılış + 60 mesai dk; %60 -> WARNING, %83 -> ESCALATED | önceki ticket 480 dk; yeni ticket 60 dk; due=2026-12-14T07:00:00.000Z (beklenen 2026-12-14T07:00:00.000Z); %60 -> WARNING; %83 -> ESCALATED | **PASS** |
| SLA-08 | Mevcut ticket'ın bağlı politikası değişirse API / worker | INC-1027 (id 13) | Worker yeni bağlı politika değeriyle işlem yapar; API/worker farkı varsa tespit edilip belgelenir | değişiklik öncesi API=ON_TRACK; worker uyarısı=true; yenileme öncesi API=ON_TRACK (alerts: yok); yenileme sonrası API=WARNING; resolution_due_at 2026-12-15 13:00:00 -> 2026-12-15 13:00:00 | **PASS** |
| SLA-09 | Eksik/geçersiz süreli politika worker tarafından atlanır | WP21-SLA-09A-1797083604032 (id 14, süre=0), 09B-1797083604038 (id 15, politika yok), 09C-1797083604042 (id 16, süre=-30); kontrol 09K-1797083604051 (id 17) | Süre 0 / negatif / politika yok: warning_sent=0, level=1, SLA audit yok; geçerli kontrol ticket'ı işlenir | geçersiz ticket'lar değişmedi=true; kontrol ticket'ı level 3=true; worker hata satırı=0; API: süre=0: ESCALATED, politika yok: ESCALATED, süre=-30: ESCALATED | **PASS** |

## 4. CSAT-01 – CSAT-09
| Test | Senaryo | Ticket | Beklenen | Gerçek | Sonuç |
|---|---|---|---|---|---|
| CSAT-01 | Geçerli puan ve yorum -> 201 | INC-1028 (id 18) | HTTP 201; feedback satır sayısı 1 | HTTP 201; feedback satırı 1; feedback_id=1 | **PASS** |
| CSAT-02 | Puan 0 -> 400 | INC-1029 (id 19) | HTTP 400; feedback satır sayısı 0 | HTTP 400; feedback satırı 0; satisfaction_rating 1 ile 5 arasında tam sayı olmalı | **PASS** |
| CSAT-03 | Puan 6 -> 400 | INC-1029 (id 19) | HTTP 400; feedback satır sayısı 0 | HTTP 400; feedback satırı 0; satisfaction_rating 1 ile 5 arasında tam sayı olmalı | **PASS** |
| CSAT-04 | Ondalıklı / metin puan -> 400 | INC-1029 (id 19) | HTTP 400; feedback satır sayısı 0 | HTTP 400, 400; feedback satırı 0; satisfaction_rating 1 ile 5 arasında tam sayı olmalı | **PASS** |
| CSAT-05 | Açık ticket -> 409 | INC-1030 (id 20) | HTTP 409; feedback satır sayısı 0 | HTTP 409; feedback satırı 0; Geri bildirim yalnızca çözülmüş veya kapatılmış biletler için verilebilir | **PASS** |
| CSAT-06 | Başkasının ticket'ı -> 403 | INC-1031 (id 21) | HTTP 403; feedback satır sayısı 0 | HTTP 403; feedback satırı 0; Yalnızca kendi açtığınız bilet için geri bildirim verebilirsiniz | **PASS** |
| CSAT-07 | İkinci geri bildirim -> 409 | INC-1028 (id 18) | HTTP 409; feedback satır sayısı 1 | HTTP 409; feedback satırı 1; Bu bilet için daha önce geri bildirim gönderilmiş | **PASS** |
| CSAT-08 | Sonuçlara Administrator / Employee erişimi | INC-1028 (id 18) | Administrator 200 ve feedback satırları; Employee 403 | Administrator 200 (1 kayıt, SQL 1); Employee 403; ek bilgi: Technician 403, tokensız 401 | **PASS** |
| CSAT-09 | KPI total_feedback / average_csat = SQL | INC-1028 (id 18), INC-1032 (id 22), INC-1033 (id 23) | API total_feedback ve average_csat = SQL COUNT ve ROUND(AVG,2) | API 3 / 3.67; SQL 3 / 3.67; puanlar [5, 4, 2] | **PASS** |

## 5–7. Test bazında SQL, API, audit ve worker çıktıları
### SLA-01 - Uyarı eşiğinin altındaki ticket — PASS
- Ticket: WP21-SLA-SLA-01-1797083225824 (id 5)
- SLA policy: #5 WP21-SLA-SLA-01 (High, 120 dk, uyarı %75, eskalasyon %100)
- Beklenen: warning_sent=0, level=1, SLA audit yok
- Gerçek: warning_sent=0 escalated=0 level=1; audit: yok; API sla_status=ON_TRACK
- Çalıştırma zamanı: 2026-12-12 16:48:07
#### SQL (öncesi / sonrası)
```
SLA-01 - Uyarı eşiğinin altındaki ticket

=== TEST ÖNCESİ ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 5;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 5         | WP21-SLA-SLA-01-1797083225824 | 1       | 5             | High     | Open   | 2026-12-11 14:00:00 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 5;
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name     | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 5             | WP21-SLA-SLA-01 | High     | 120                     | 75                        | 100                          | 1         |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 5 ORDER BY log_id;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 5;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 5         | WP21-SLA-SLA-01-1797083225824 | 1       | 5             | High     | Open   | 2026-12-11 14:00:00 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)
```
#### API istek / yanıt
```
SLA-01 - Uyarı eşiğinin altındaki ticket

# 2026-12-12 16:48:07
GET http://localhost:3000/api/tickets/5
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 5,
    "ticket_number": "WP21-SLA-SLA-01-1797083225824",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 5,
    "title": "WP-21 SLA-01",
    "description": "Automated acceptance-test ticket for SLA-01.",
    "category": "Software",
    "priority": "High",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T14:00:00.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "WP21-SLA-SLA-01-1797083225824",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T09:00:00.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 60,
      "remainingMinutes": 180,
      "percentageElapsed": 25,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

GET /api/sla/alerts --> HTTP 200; bu ticket'ın kaydı: LİSTEDE YOK
```
#### Audit log
```
SLA-01 - Uyarı eşiğinin altındaki ticket

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 5 ORDER BY log_id;
(0 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:47:05 (Europe/Istanbul)
[2026-12-12 16:47:06] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:47:06] > node src/app.js
[2026-12-12 16:47:07] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:47:07] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:47:07] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:47:07] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-02 - %75 uyarı eşiği — PASS
- Ticket: WP21-SLA-SLA-02-1797083225832 (id 6)
- SLA policy: #6 WP21-SLA-SLA-02 (High, 120 dk, uyarı %75, eskalasyon %100)
- Beklenen: warning_sent=1, eskalasyon yok, WARNING_75 audit 1 kez
- Gerçek: warning_sent=1 escalated=0 level=1; audit: WARNING_75_PERCENT; API sla_status=ON_TRACK
- Çalıştırma zamanı: 2026-12-12 16:48:07
#### SQL (öncesi / sonrası)
```
SLA-02 - %75 uyarı eşiği

=== TEST ÖNCESİ ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 6;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 6         | WP21-SLA-SLA-02-1797083225832 | 1       | 6             | High     | Open   | 2026-12-11 13:30:00 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 6;
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name     | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 6             | WP21-SLA-SLA-02 | High     | 120                     | 75                        | 100                          | 1         |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 6 ORDER BY log_id;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 6;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at          |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
| 6         | WP21-SLA-SLA-02-1797083225832 | 1       | 6             | High     | Open   | 2026-12-11 13:30:00 | NULL              | 1                | 0            | 1                | NULL         | NULL        | 2026-12-12 13:47:07 |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
SLA-02 - %75 uyarı eşiği

# 2026-12-12 16:48:07
GET http://localhost:3000/api/tickets/6
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 6,
    "ticket_number": "WP21-SLA-SLA-02-1797083225832",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 6,
    "title": "WP-21 SLA-02",
    "description": "Automated acceptance-test ticket for SLA-02.",
    "category": "Software",
    "priority": "High",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T13:30:00.000Z",
    "updated_at": "2026-12-12T13:47:07.000Z",
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": true,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "WP21-SLA-SLA-02-1797083225832",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T08:30:00.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 90,
      "remainingMinutes": 150,
      "percentageElapsed": 37.5,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

GET /api/sla/alerts --> HTTP 200; bu ticket'ın kaydı: LİSTEDE YOK
```
#### Audit log
```
SLA-02 - %75 uyarı eşiği

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 6 ORDER BY log_id;
+--------+---------+-------------+-----------+------------------------+-----------+--------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action                 | old_value | new_value                                        | action_timestamp    |
+--------+---------+-------------+-----------+------------------------+-----------+--------------------------------------------------+---------------------+
| 1      | NULL    | Ticket      | 6         | SLA_WARNING_75_PERCENT | NULL      | {"percentage_elapsed":75,"threshold_percent":75} | 2026-12-12 13:47:07 |
+--------+---------+-------------+-----------+------------------------+-----------+--------------------------------------------------+---------------------+
(1 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:47:05 (Europe/Istanbul)
[2026-12-12 16:47:06] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:47:06] > node src/app.js
[2026-12-12 16:47:07] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:47:07] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:47:07] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:47:07] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-03 - %100 eskalasyon (Level 2) — PASS
- Ticket: WP21-SLA-SLA-03-1797083225837 (id 7)
- SLA policy: #7 WP21-SLA-SLA-03 (High, 120 dk, uyarı %75, eskalasyon %100)
- Beklenen: escalated=1, level=2, ESCALATED_LEVEL_2 audit
- Gerçek: warning_sent=1 escalated=1 level=2; audit: WARNING_75_PERCENT, ESCALATED_LEVEL_2; API sla_status=ON_TRACK
- Çalıştırma zamanı: 2026-12-12 16:48:07
#### SQL (öncesi / sonrası)
```
SLA-03 - %100 eskalasyon (Level 2)

=== TEST ÖNCESİ ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 7;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 7         | WP21-SLA-SLA-03-1797083225837 | 1       | 7             | High     | Open   | 2026-12-11 13:00:00 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 7;
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name     | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 7             | WP21-SLA-SLA-03 | High     | 120                     | 75                        | 100                          | 1         |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 7 ORDER BY log_id;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 7;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at        | resolved_at | updated_at          |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| 7         | WP21-SLA-SLA-03-1797083225837 | 1       | 7             | High     | Open   | 2026-12-11 13:00:00 | NULL              | 1                | 1            | 2                | 2026-12-12 13:47:07 | NULL        | 2026-12-12 13:47:07 |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
SLA-03 - %100 eskalasyon (Level 2)

# 2026-12-12 16:48:07
GET http://localhost:3000/api/tickets/7
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 7,
    "ticket_number": "WP21-SLA-SLA-03-1797083225837",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 7,
    "title": "WP-21 SLA-03",
    "description": "Automated acceptance-test ticket for SLA-03.",
    "category": "Software",
    "priority": "High",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 2,
    "created_at": "2026-12-11T13:00:00.000Z",
    "updated_at": "2026-12-12T13:47:07.000Z",
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": true,
    "is_escalated": true,
    "escalated_at": "2026-12-12T13:47:07.000Z",
    "sla": {
      "ticketId": "WP21-SLA-SLA-03-1797083225837",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T08:00:00.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 120,
      "remainingMinutes": 120,
      "percentageElapsed": 50,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

GET /api/sla/alerts --> HTTP 200; bu ticket'ın kaydı: LİSTEDE YOK
```
#### Audit log
```
SLA-03 - %100 eskalasyon (Level 2)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 7 ORDER BY log_id;
+--------+---------+-------------+-----------+------------------------+------------------------+---------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action                 | old_value              | new_value                                         | action_timestamp    |
+--------+---------+-------------+-----------+------------------------+------------------------+---------------------------------------------------+---------------------+
| 2      | NULL    | Ticket      | 7         | SLA_WARNING_75_PERCENT | NULL                   | {"percentage_elapsed":100,"threshold_percent":75} | 2026-12-12 13:47:07 |
| 3      | NULL    | Ticket      | 7         | SLA_ESCALATED_LEVEL_2  | {"escalation_level":1} | {"escalation_level":2,"percentage_elapsed":100}   | 2026-12-12 13:47:07 |
+--------+---------+-------------+-----------+------------------------+------------------------+---------------------------------------------------+---------------------+
(2 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:47:05 (Europe/Istanbul)
[2026-12-12 16:47:06] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:47:06] > node src/app.js
[2026-12-12 16:47:07] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:47:07] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:47:07] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:47:07] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-04 - %150 eskalasyon (Level 3) — PASS
- Ticket: WP21-SLA-SLA-04-1797083225842 (id 8)
- SLA policy: #8 WP21-SLA-SLA-04 (High, 120 dk, uyarı %75, eskalasyon %100)
- Beklenen: level=3, ESCALATED_LEVEL_3 audit
- Gerçek: warning_sent=1 escalated=1 level=3; audit: WARNING_75_PERCENT, ESCALATED_LEVEL_3; API sla_status=WARNING
- Çalıştırma zamanı: 2026-12-12 16:48:07
#### SQL (öncesi / sonrası)
```
SLA-04 - %150 eskalasyon (Level 3)

=== TEST ÖNCESİ ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 8;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 8         | WP21-SLA-SLA-04-1797083225842 | 1       | 8             | High     | Open   | 2026-12-11 12:00:00 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 8;
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name     | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 8             | WP21-SLA-SLA-04 | High     | 120                     | 75                        | 100                          | 1         |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 8 ORDER BY log_id;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 8;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at        | resolved_at | updated_at          |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| 8         | WP21-SLA-SLA-04-1797083225842 | 1       | 8             | High     | Open   | 2026-12-11 12:00:00 | NULL              | 1                | 1            | 3                | 2026-12-12 13:47:07 | NULL        | 2026-12-12 13:47:07 |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
SLA-04 - %150 eskalasyon (Level 3)

# 2026-12-12 16:48:07
GET http://localhost:3000/api/tickets/8
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 8,
    "ticket_number": "WP21-SLA-SLA-04-1797083225842",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 8,
    "title": "WP-21 SLA-04",
    "description": "Automated acceptance-test ticket for SLA-04.",
    "category": "Software",
    "priority": "High",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 3,
    "created_at": "2026-12-11T12:00:00.000Z",
    "updated_at": "2026-12-12T13:47:07.000Z",
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": true,
    "is_escalated": true,
    "escalated_at": "2026-12-12T13:47:07.000Z",
    "sla": {
      "ticketId": "WP21-SLA-SLA-04-1797083225842",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T07:00:00.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 180,
      "remainingMinutes": 60,
      "percentageElapsed": 75,
      "slaStatus": "WARNING",
      "warning": true,
      "escalated": false
    }
  }
}

GET /api/sla/alerts --> HTTP 200; bu ticket'ın kaydı: {"ticket_id":8,"ticket_number":"WP21-SLA-SLA-04-1797083225842","title":"WP-21 SLA-04","priority":"High","status":"Open","sla_status":"WARNING","remaining_minutes":60,"escalation_level":3,"resolution_due_at":null,"percentage_elapsed":75}
```
#### Audit log
```
SLA-04 - %150 eskalasyon (Level 3)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 8 ORDER BY log_id;
+--------+---------+-------------+-----------+------------------------+------------------------+---------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action                 | old_value              | new_value                                         | action_timestamp    |
+--------+---------+-------------+-----------+------------------------+------------------------+---------------------------------------------------+---------------------+
| 4      | NULL    | Ticket      | 8         | SLA_WARNING_75_PERCENT | NULL                   | {"percentage_elapsed":150,"threshold_percent":75} | 2026-12-12 13:47:07 |
| 5      | NULL    | Ticket      | 8         | SLA_ESCALATED_LEVEL_3  | {"escalation_level":1} | {"escalation_level":3,"percentage_elapsed":150}   | 2026-12-12 13:47:07 |
+--------+---------+-------------+-----------+------------------------+------------------------+---------------------------------------------------+---------------------+
(2 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:47:05 (Europe/Istanbul)
[2026-12-12 16:47:06] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:47:06] > node src/app.js
[2026-12-12 16:47:07] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:47:07] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:47:07] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:47:07] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-05 - Resolved ticket yeniden eskale edilmez — PASS
- Ticket: WP21-SLA-05-1797083225897 (id 9)
- SLA policy: #9 WP21-SLA-SLA-05 (High, 120 dk, uyarı %75, eskalasyon %100)
- Beklenen: Resolved; sonraki taramada level=2 kalır, LEVEL_3 audit yok
- Gerçek: warning_sent=1 escalated=1 level=2; audit: WARNING_75_PERCENT, ESCALATED_LEVEL_2; API sla_status=WARNING
- Çalıştırma zamanı: 2026-12-12 16:48:07
#### SQL (öncesi / sonrası)
```
SLA-05 - Resolved ticket yeniden eskale edilmez

=== TEST ÖNCESİ ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 9;
+-----------+---------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number             | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+---------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 9         | WP21-SLA-05-1797083225897 | 1       | 9             | High     | Open   | 2026-12-11 12:49:59 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+---------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 9;
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name     | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 9             | WP21-SLA-SLA-05 | High     | 120                     | 75                        | 100                          | 1         |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 9 ORDER BY log_id;
(0 satır)

-- Level 2 oldu, API ile Resolved yapıldı; açılış zamanı 200 mesai dk geriye çekildi (açık olsaydı Level 3 olurdu):
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 9;
+-----------+---------------------------+---------+---------------+----------+----------+---------------------+-------------------+------------------+--------------+------------------+---------------------+---------------------+---------------------+
| ticket_id | ticket_number             | user_id | sla_policy_id | priority | status   | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at        | resolved_at         | updated_at          |
+-----------+---------------------------+---------+---------------+----------+----------+---------------------+-------------------+------------------+--------------+------------------+---------------------+---------------------+---------------------+
| 9         | WP21-SLA-05-1797083225897 | 1       | 9             | High     | Resolved | 2026-12-11 11:39:59 | NULL              | 1                | 1            | 2                | 2026-12-12 13:47:07 | 2026-12-12 13:47:08 | 2026-12-12 13:47:08 |
+-----------+---------------------------+---------+---------------+----------+----------+---------------------+-------------------+------------------+--------------+------------------+---------------------+---------------------+---------------------+
(1 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 9;
+-----------+---------------------------+---------+---------------+----------+----------+---------------------+-------------------+------------------+--------------+------------------+---------------------+---------------------+---------------------+
| ticket_id | ticket_number             | user_id | sla_policy_id | priority | status   | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at        | resolved_at         | updated_at          |
+-----------+---------------------------+---------+---------------+----------+----------+---------------------+-------------------+------------------+--------------+------------------+---------------------+---------------------+---------------------+
| 9         | WP21-SLA-05-1797083225897 | 1       | 9             | High     | Resolved | 2026-12-11 11:39:59 | NULL              | 1                | 1            | 2                | 2026-12-12 13:47:07 | 2026-12-12 13:47:08 | 2026-12-12 13:47:08 |
+-----------+---------------------------+---------+---------------+----------+----------+---------------------+-------------------+------------------+--------------+------------------+---------------------+---------------------+---------------------+
(1 satır)

-- Tarama gerçekleşti kanıtı (kontrol ticket'ı):
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 10;
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| ticket_id | ticket_number                 | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at        | resolved_at | updated_at          |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| 10        | WP21-SLA-CANARY-1797083228023 | 1       | 9             | High     | Open   | 2026-12-11 11:39:59 | NULL              | 1                | 1            | 3                | 2026-12-12 13:48:07 | NULL        | 2026-12-12 13:48:07 |
+-----------+-------------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
SLA-05 - Resolved ticket yeniden eskale edilmez

# 2026-12-12 16:47:08
PATCH http://localhost:3000/api/tickets/9/status
Authorization: Bearer <gizlendi: Technician>
Body: {"status":"Resolved"}
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 9,
    "ticket_number": "WP21-SLA-05-1797083225897",
    "user_id": 1,
    "assigned_to": 2,
    "sla_policy_id": 9,
    "title": "WP21 05",
    "description": "WP-21 test kaydı",
    "category": "Software",
    "priority": "High",
    "status": "Resolved",
    "request_type": "Incident",
    "escalation_level": 2,
    "created_at": "2026-12-11T12:49:59.000Z",
    "updated_at": "2026-12-12T13:47:08.000Z",
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": "2026-12-12T13:47:08.000Z",
    "closed_at": null,
    "sla_warning_sent": true,
    "is_escalated": true,
    "escalated_at": "2026-12-12T13:47:07.000Z",
    "sla": {
      "ticketId": "WP21-SLA-05-1797083225897",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T07:49:59.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 130.02,
      "remainingMinutes": 109.98,
      "percentageElapsed": 54.17,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

# 2026-12-12 16:48:07
GET http://localhost:3000/api/tickets/9
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 9,
    "ticket_number": "WP21-SLA-05-1797083225897",
    "user_id": 1,
    "assigned_to": 2,
    "sla_policy_id": 9,
    "title": "WP21 05",
    "description": "WP-21 test kaydı",
    "category": "Software",
    "priority": "High",
    "status": "Resolved",
    "request_type": "Incident",
    "escalation_level": 2,
    "created_at": "2026-12-11T11:39:59.000Z",
    "updated_at": "2026-12-12T13:47:08.000Z",
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": "2026-12-12T13:47:08.000Z",
    "closed_at": null,
    "sla_warning_sent": true,
    "is_escalated": true,
    "escalated_at": "2026-12-12T13:47:07.000Z",
    "sla": {
      "ticketId": "WP21-SLA-05-1797083225897",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T06:39:59.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 200.02,
      "remainingMinutes": 39.98,
      "percentageElapsed": 83.34,
      "slaStatus": "WARNING",
      "warning": true,
      "escalated": false
    }
  }
}

GET /api/sla/alerts --> HTTP 200; bu ticket'ın kaydı: LİSTEDE YOK
```
#### Audit log
```
SLA-05 - Resolved ticket yeniden eskale edilmez

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 9 ORDER BY log_id;
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action                 | old_value              | new_value                                            | action_timestamp    |
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
| 6      | NULL    | Ticket      | 9         | SLA_WARNING_75_PERCENT | NULL                   | {"percentage_elapsed":108.35,"threshold_percent":75} | 2026-12-12 13:47:07 |
| 7      | NULL    | Ticket      | 9         | SLA_ESCALATED_LEVEL_2  | {"escalation_level":1} | {"escalation_level":2,"percentage_elapsed":108.35}   | 2026-12-12 13:47:07 |
| 8      | 2       | Ticket      | 9         | STATUS_CHANGED         | {"status":"Open"}      | {"status":"Resolved"}                                | 2026-12-12 13:47:08 |
| 9      | 2       | Ticket      | 9         | TICKET_ASSIGNED        | {"assigned_to":null}   | {"assigned_to":2}                                    | 2026-12-12 13:47:08 |
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
(4 satır)

-- Kontrol ticket'ı:
mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 10 ORDER BY log_id;
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action                 | old_value              | new_value                                            | action_timestamp    |
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
| 10     | NULL    | Ticket      | 10        | SLA_WARNING_75_PERCENT | NULL                   | {"percentage_elapsed":166.68,"threshold_percent":75} | 2026-12-12 13:48:07 |
| 11     | NULL    | Ticket      | 10        | SLA_ESCALATED_LEVEL_3  | {"escalation_level":1} | {"escalation_level":3,"percentage_elapsed":166.68}   | 2026-12-12 13:48:07 |
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
(2 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:47:05 (Europe/Istanbul)
[2026-12-12 16:47:06] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:47:06] > node src/app.js
[2026-12-12 16:47:07] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:47:07] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:47:07] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:47:07] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-06 - SLA alerts rol erişimi — PASS
- Ticket: WP21-SLA-SLA-04-1797083225842 (id 8), WP21-SLA-CANARY-1797083228023 (id 10)
- SLA policy: API: öncelik bazlı aktif politika
- Beklenen: Technician 200, Administrator 200, Employee 403; listede yalnızca WARNING/ESCALATED
- Gerçek: Technician 200, Administrator 200, Employee 403, tokensız 401; 2 kayıt, hepsi WARNING/ESCALATED: evet
- Çalıştırma zamanı: 2026-12-12 16:50:42
#### SQL (öncesi / sonrası)
```
SLA-06 - SLA alerts rol erişimi

=== TEST ÖNCESİ ===
mysql> SELECT user_id, email, role, is_active FROM Users ORDER BY user_id;
+---------+-------------------+---------------+-----------+
| user_id | email             | role          | is_active |
+---------+-------------------+---------------+-----------+
| 1       | ahmet@iku.edu.tr  | Employee      | 1         |
| 2       | mehmet@iku.edu.tr | Technician    | 1         |
| 3       | elif@iku.edu.tr   | Administrator | 1         |
+---------+-------------------+---------------+-----------+
(3 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, status, sla_warning_sent, is_escalated, escalation_level FROM Tickets WHERE status IN ('Open','In Progress','Pending') AND (sla_warning_sent = 1 OR is_escalated = 1) ORDER BY ticket_id;
+-----------+-------------------------------+--------+------------------+--------------+------------------+
| ticket_id | ticket_number                 | status | sla_warning_sent | is_escalated | escalation_level |
+-----------+-------------------------------+--------+------------------+--------------+------------------+
| 6         | WP21-SLA-SLA-02-1797083225832 | Open   | 1                | 0            | 1                |
| 7         | WP21-SLA-SLA-03-1797083225837 | Open   | 1                | 1            | 2                |
| 8         | WP21-SLA-SLA-04-1797083225842 | Open   | 1                | 1            | 3                |
| 10        | WP21-SLA-CANARY-1797083228023 | Open   | 1                | 1            | 3                |
+-----------+-------------------------------+--------+------------------+--------------+------------------+
(4 satır)
```
#### API istek / yanıt
```
SLA-06 - SLA alerts rol erişimi

# 2026-12-12 16:50:42
GET http://localhost:3000/api/sla/alerts
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "count": 2,
  "alerts": [
    {
      "ticket_id": 8,
      "ticket_number": "WP21-SLA-SLA-04-1797083225842",
      "title": "WP-21 SLA-04",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 60,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 75
    },
    {
      "ticket_id": 10,
      "ticket_number": "WP21-SLA-CANARY-1797083228023",
      "title": "WP21 CANARY",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 39.98,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 83.34
    }
  ]
}

# 2026-12-12 16:50:42
GET http://localhost:3000/api/sla/alerts
Authorization: Bearer <gizlendi: Administrator>
--> HTTP 200
{
  "success": true,
  "count": 2,
  "alerts": [
    {
      "ticket_id": 8,
      "ticket_number": "WP21-SLA-SLA-04-1797083225842",
      "title": "WP-21 SLA-04",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 60,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 75
    },
    {
      "ticket_id": 10,
      "ticket_number": "WP21-SLA-CANARY-1797083228023",
      "title": "WP21 CANARY",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 39.98,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 83.34
    }
  ]
}

# 2026-12-12 16:50:42
GET http://localhost:3000/api/sla/alerts
Authorization: Bearer <gizlendi: Employee>
--> HTTP 403
{
  "success": false,
  "error": {
    "status": 403,
    "message": "Bu işlem için yetkiniz yok (gerekli rol: Technician, Administrator)"
  }
}

# 2026-12-12 16:50:42
GET http://localhost:3000/api/sla/alerts
Authorization: (yok)
--> HTTP 401
{
  "success": false,
  "error": {
    "status": 401,
    "message": "Yetkilendirme token'ı gerekli (Authorization: Bearer <token>)"
  }
}
```
#### Audit log
```
SLA-06 - SLA alerts rol erişimi

Salt-okunur test; audit kaydı beklenmez.
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:50:38 (Europe/Istanbul)
[2026-12-12 16:50:39] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:50:39] > node src/app.js
[2026-12-12 16:50:39] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:50:39] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:50:39] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:50:39] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-07 - Aktif politika değişikliği API'ye yansır — PASS
- Ticket: INC-1026 (id 12); karşılaştırma: INC-1025 (id 11)
- SLA policy: #2 Medium: 480/%75/%100 -> geçici 60/%50/%80 -> geri yüklendi
- Beklenen: Yeni ticket 60 dk; resolution_due_at = açılış + 60 mesai dk; %60 -> WARNING, %83 -> ESCALATED
- Gerçek: önceki ticket 480 dk; yeni ticket 60 dk; due=2026-12-14T07:00:00.000Z (beklenen 2026-12-14T07:00:00.000Z); %60 -> WARNING; %83 -> ESCALATED
- Çalıştırma zamanı: 2026-12-12 16:52:19
- Not: Eşik kontrolü için test ticket'ının created_at değeri SQL ile geriye çekildi.
#### SQL (öncesi / sonrası)
```
SLA-07 - Aktif politika değişikliği API'ye yansır

=== TEST ÖNCESİ ===
mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 2;
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name            | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 2             | Medium Priority Policy | Medium   | 480                     | 75                        | 100                          | 1         |
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

-- Geçici değişiklik sonrası politika:
mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 2;
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name            | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 2             | Medium Priority Policy | Medium   | 60                      | 50                        | 80                           | 1         |
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 11;
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at   | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 11        | INC-1025      | 1       | 2             | Medium   | Open   | 2026-12-12 13:52:17 | 2026-12-14 14:00:00 | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 12;
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at   | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 12        | INC-1026      | 1       | 2             | Medium   | Open   | 2026-12-11 14:09:59 | 2026-12-14 07:00:00 | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

-- Politika geri yüklendi:
mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 2;
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name            | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 2             | Medium Priority Policy | Medium   | 480                     | 75                        | 100                          | 1         |
+---------------+------------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)
```
#### API istek / yanıt
```
SLA-07 - Aktif politika değişikliği API'ye yansır

# 2026-12-12 16:52:17
POST http://localhost:3000/api/tickets
Authorization: Bearer <gizlendi: Employee>
Body: {"title":"WP21 SLA-07 degisiklik oncesi","description":"WP-21 kabul testi kaydı","category":"Software","priority":"Medium"}
--> HTTP 201
{
  "success": true,
  "ticket": {
    "ticket_id": 11,
    "ticket_number": "INC-1025",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 2,
    "title": "WP21 SLA-07 degisiklik oncesi",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Medium",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-12T13:52:17.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": "2026-12-14T08:00:00.000Z",
    "resolution_due_at": "2026-12-14T14:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1025",
      "priority": "Medium",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T14:00:00.000Z",
      "totalMinutes": 480,
      "elapsedMinutes": 0,
      "remainingMinutes": 480,
      "percentageElapsed": 0,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

# 2026-12-12 16:52:19
POST http://localhost:3000/api/tickets
Authorization: Bearer <gizlendi: Employee>
Body: {"title":"WP21 SLA-07 degisiklik sonrasi","description":"WP-21 kabul testi kaydı","category":"Software","priority":"Medium"}
--> HTTP 201
{
  "success": true,
  "ticket": {
    "ticket_id": 12,
    "ticket_number": "INC-1026",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 2,
    "title": "WP21 SLA-07 degisiklik sonrasi",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Medium",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-12T13:52:19.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": "2026-12-14T08:00:00.000Z",
    "resolution_due_at": "2026-12-14T07:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1026",
      "priority": "Medium",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T07:00:00.000Z",
      "totalMinutes": 60,
      "elapsedMinutes": 0,
      "remainingMinutes": 60,
      "percentageElapsed": 0,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

# 2026-12-12 16:52:19
GET http://localhost:3000/api/tickets/12
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 12,
    "ticket_number": "INC-1026",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 2,
    "title": "WP21 SLA-07 degisiklik sonrasi",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Medium",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T14:23:59.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": "2026-12-14T08:00:00.000Z",
    "resolution_due_at": "2026-12-14T07:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1026",
      "priority": "Medium",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T06:23:59.000Z",
      "totalMinutes": 60,
      "elapsedMinutes": 36.02,
      "remainingMinutes": 23.98,
      "percentageElapsed": 60.03,
      "slaStatus": "WARNING",
      "warning": true,
      "escalated": false
    }
  }
}

# 2026-12-12 16:52:19
GET http://localhost:3000/api/tickets/12
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 12,
    "ticket_number": "INC-1026",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 2,
    "title": "WP21 SLA-07 degisiklik sonrasi",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Medium",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T14:09:59.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": "2026-12-14T08:00:00.000Z",
    "resolution_due_at": "2026-12-14T07:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1026",
      "priority": "Medium",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T06:09:59.000Z",
      "totalMinutes": 60,
      "elapsedMinutes": 50.02,
      "remainingMinutes": 9.98,
      "percentageElapsed": 83.36,
      "slaStatus": "ESCALATED",
      "warning": true,
      "escalated": true
    }
  }
}
```
#### Audit log
```
SLA-07 - Aktif politika değişikliği API'ye yansır

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 11 ORDER BY log_id;
+--------+---------+-------------+-----------+----------------+-----------+--------------------------------------------------------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action         | old_value | new_value                                                                                        | action_timestamp    |
+--------+---------+-------------+-----------+----------------+-----------+--------------------------------------------------------------------------------------------------+---------------------+
| 12     | 1       | Ticket      | 11        | TICKET_CREATED | NULL      | {"ticket_number":"INC-1025","priority":"Medium","category":"Software","request_type":"Incident"} | 2026-12-12 13:52:17 |
+--------+---------+-------------+-----------+----------------+-----------+--------------------------------------------------------------------------------------------------+---------------------+
(1 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 12 ORDER BY log_id;
+--------+---------+-------------+-----------+----------------+-----------+--------------------------------------------------------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action         | old_value | new_value                                                                                        | action_timestamp    |
+--------+---------+-------------+-----------+----------------+-----------+--------------------------------------------------------------------------------------------------+---------------------+
| 13     | 1       | Ticket      | 12        | TICKET_CREATED | NULL      | {"ticket_number":"INC-1026","priority":"Medium","category":"Software","request_type":"Incident"} | 2026-12-12 13:52:19 |
+--------+---------+-------------+-----------+----------------+-----------+--------------------------------------------------------------------------------------------------+---------------------+
(1 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:52:17 (Europe/Istanbul)
[2026-12-12 16:52:18] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:52:18] > node src/app.js
[2026-12-12 16:52:18] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:52:19] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:52:19] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:52:19] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-08 - Mevcut ticket'ın bağlı politikası değişirse API / worker — PASS
- Ticket: INC-1027 (id 13)
- SLA policy: #1 Low: 960 -> geçici 120 -> geri yüklendi
- Beklenen: Worker yeni bağlı politika değeriyle işlem yapar; API/worker farkı varsa tespit edilip belgelenir
- Gerçek: değişiklik öncesi API=ON_TRACK; worker uyarısı=true; yenileme öncesi API=ON_TRACK (alerts: yok); yenileme sonrası API=WARNING; resolution_due_at 2026-12-15 13:00:00 -> 2026-12-15 13:00:00
- Çalıştırma zamanı: 2026-12-12 16:53:24
- Not: PASS, kabul kriterine göre farkın tespit edilip belgelenmesidir; fark bir tutarsızlık bulgusudur (bkz. Bulgular).
#### SQL (öncesi / sonrası)
```
SLA-08 - Mevcut ticket'ın bağlı politikası değişirse API / worker

=== TEST ÖNCESİ ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 13;
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at   | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 13        | INC-1027      | 1       | 1             | Low      | Open   | 2026-12-11 13:19:59 | 2026-12-15 13:00:00 | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 1;
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name         | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 1             | Low Priority Policy | Low      | 960                     | 75                        | 100                          | 1         |
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

-- Backend çalışırken politika değiştirildi (2026-12-12 16:52:21):
mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 1;
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name         | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 1             | Low Priority Policy | Low      | 120                     | 75                        | 100                          | 1         |
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 13;
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
| ticket_id | ticket_number | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at   | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at          |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
| 13        | INC-1027      | 1       | 1             | Low      | Open   | 2026-12-11 13:19:59 | 2026-12-15 13:00:00 | 1                | 0            | 1                | NULL         | NULL        | 2026-12-12 13:53:21 |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
(1 satır)

mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 13;
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
| ticket_id | ticket_number | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at   | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at          |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
| 13        | INC-1027      | 1       | 1             | Low      | Open   | 2026-12-11 13:19:59 | 2026-12-15 13:00:00 | 1                | 0            | 1                | NULL         | NULL        | 2026-12-12 13:53:21 |
+-----------+---------------+---------+---------------+----------+--------+---------------------+---------------------+------------------+--------------+------------------+--------------+-------------+---------------------+
(1 satır)

-- Politika geri yüklendi:
mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 1;
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name         | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 1             | Low Priority Policy | Low      | 960                     | 75                        | 100                          | 1         |
+---------------+---------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)
```
#### API istek / yanıt
```
SLA-08 - Mevcut ticket'ın bağlı politikası değişirse API / worker

# 2026-12-12 16:52:21
POST http://localhost:3000/api/tickets
Authorization: Bearer <gizlendi: Employee>
Body: {"title":"WP21 SLA-08 mevcut ticket","description":"WP-21 kabul testi kaydı","category":"Software","priority":"Low"}
--> HTTP 201
{
  "success": true,
  "ticket": {
    "ticket_id": 13,
    "ticket_number": "INC-1027",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 1,
    "title": "WP21 SLA-08 mevcut ticket",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Low",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-12T13:52:21.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": "2026-12-14T10:00:00.000Z",
    "resolution_due_at": "2026-12-15T13:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1027",
      "priority": "Low",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-15T13:00:00.000Z",
      "totalMinutes": 960,
      "elapsedMinutes": 0,
      "remainingMinutes": 960,
      "percentageElapsed": 0,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

# 2026-12-12 16:52:21
GET http://localhost:3000/api/tickets/13
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 13,
    "ticket_number": "INC-1027",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 1,
    "title": "WP21 SLA-08 mevcut ticket",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Low",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T13:19:59.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": "2026-12-14T10:00:00.000Z",
    "resolution_due_at": "2026-12-15T13:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1027",
      "priority": "Low",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-15T11:19:59.000Z",
      "totalMinutes": 960,
      "elapsedMinutes": 100.02,
      "remainingMinutes": 859.98,
      "percentageElapsed": 10.42,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

-- Worker taraması sonrası, API yeniden başlatılmadan:

# 2026-12-12 16:53:21
GET http://localhost:3000/api/tickets/13
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 13,
    "ticket_number": "INC-1027",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 1,
    "title": "WP21 SLA-08 mevcut ticket",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Low",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T13:19:59.000Z",
    "updated_at": "2026-12-12T13:53:21.000Z",
    "first_response_at": null,
    "response_due_at": "2026-12-14T10:00:00.000Z",
    "resolution_due_at": "2026-12-15T13:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": true,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1027",
      "priority": "Low",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-15T11:19:59.000Z",
      "totalMinutes": 960,
      "elapsedMinutes": 100.02,
      "remainingMinutes": 859.98,
      "percentageElapsed": 10.42,
      "slaStatus": "ON_TRACK",
      "warning": false,
      "escalated": false
    }
  }
}

# 2026-12-12 16:53:21
GET http://localhost:3000/api/sla/alerts
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "count": 2,
  "alerts": [
    {
      "ticket_id": 8,
      "ticket_number": "WP21-SLA-SLA-04-1797083225842",
      "title": "WP-21 SLA-04",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 60,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 75
    },
    {
      "ticket_id": 10,
      "ticket_number": "WP21-SLA-CANARY-1797083228023",
      "title": "WP21 CANARY",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 39.98,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 83.34
    }
  ]
}

-- Backend yeniden başlatıldıktan (politika yenilendikten) sonra:

# 2026-12-12 16:53:23
GET http://localhost:3000/api/tickets/13
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 13,
    "ticket_number": "INC-1027",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 1,
    "title": "WP21 SLA-08 mevcut ticket",
    "description": "WP-21 kabul testi kaydı",
    "category": "Software",
    "priority": "Low",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T13:19:59.000Z",
    "updated_at": "2026-12-12T13:53:21.000Z",
    "first_response_at": null,
    "response_due_at": "2026-12-14T10:00:00.000Z",
    "resolution_due_at": "2026-12-15T13:00:00.000Z",
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": true,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "INC-1027",
      "priority": "Low",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-14T06:19:59.000Z",
      "totalMinutes": 120,
      "elapsedMinutes": 100.02,
      "remainingMinutes": 19.98,
      "percentageElapsed": 83.35,
      "slaStatus": "WARNING",
      "warning": true,
      "escalated": false
    }
  }
}
```
#### Audit log
```
SLA-08 - Mevcut ticket'ın bağlı politikası değişirse API / worker

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 13 ORDER BY log_id;
+--------+---------+-------------+-----------+------------------------+-----------+-----------------------------------------------------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action                 | old_value | new_value                                                                                     | action_timestamp    |
+--------+---------+-------------+-----------+------------------------+-----------+-----------------------------------------------------------------------------------------------+---------------------+
| 14     | 1       | Ticket      | 13        | TICKET_CREATED         | NULL      | {"ticket_number":"INC-1027","priority":"Low","category":"Software","request_type":"Incident"} | 2026-12-12 13:52:21 |
| 15     | NULL    | Ticket      | 13        | SLA_WARNING_75_PERCENT | NULL      | {"percentage_elapsed":83.35,"threshold_percent":75}                                           | 2026-12-12 13:53:21 |
+--------+---------+-------------+-----------+------------------------+-----------+-----------------------------------------------------------------------------------------------+---------------------+
(2 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:52:19 (Europe/Istanbul)
[2026-12-12 16:52:20] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:52:20] > node src/app.js
[2026-12-12 16:52:21] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:52:21] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:52:21] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:52:21] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### SLA-09 - Eksik/geçersiz süreli politika worker tarafından atlanır — PASS
- Ticket: WP21-SLA-09A-1797083604032 (id 14, süre=0), 09B-1797083604038 (id 15, politika yok), 09C-1797083604042 (id 16, süre=-30); kontrol 09K-1797083604051 (id 17)
- SLA policy: WP21-SLA-09-ZERO (0 dk), WP21-SLA-09-NEG (-30 dk), sla_policy_id=NULL
- Beklenen: Süre 0 / negatif / politika yok: warning_sent=0, level=1, SLA audit yok; geçerli kontrol ticket'ı işlenir
- Gerçek: geçersiz ticket'lar değişmedi=true; kontrol ticket'ı level 3=true; worker hata satırı=0; API: süre=0: ESCALATED, politika yok: ESCALATED, süre=-30: ESCALATED
- Çalıştırma zamanı: 2026-12-12 16:53:28
#### SQL (öncesi / sonrası)
```
SLA-09 - Eksik/geçersiz süreli politika worker tarafından atlanır

=== TEST ÖNCESİ ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 14;
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number              | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 14        | WP21-SLA-09A-1797083604032 | 1       | 10            | High     | Open   | 2026-12-11 09:59:59 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 10;
+---------------+------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name      | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 10            | WP21-SLA-09-ZERO | High     | 0                       | 75                        | 100                          | 0         |
+---------------+------------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 15;
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number              | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 15        | WP21-SLA-09B-1797083604038 | 1       | NULL          | High     | Open   | 2026-12-11 09:59:59 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 16;
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number              | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 16        | WP21-SLA-09C-1797083604042 | 1       | 11            | High     | Open   | 2026-12-11 09:59:59 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT sla_policy_id, policy_name, priority, resolution_time_minutes, warning_threshold_percent, escalation_threshold_percent, is_active FROM SLA_Policies WHERE sla_policy_id = 11;
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| sla_policy_id | policy_name     | priority | resolution_time_minutes | warning_threshold_percent | escalation_threshold_percent | is_active |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
| 11            | WP21-SLA-09-NEG | High     | -30                     | 75                        | 100                          | 0         |
+---------------+-----------------+----------+-------------------------+---------------------------+------------------------------+-----------+
(1 satır)

=== TEST SONRASI ===
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 14;
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number              | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 14        | WP21-SLA-09A-1797083604032 | 1       | 10            | High     | Open   | 2026-12-11 09:59:59 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 15;
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number              | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 15        | WP21-SLA-09B-1797083604038 | 1       | NULL          | High     | Open   | 2026-12-11 09:59:59 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 16;
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| ticket_id | ticket_number              | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at | resolved_at | updated_at |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
| 16        | WP21-SLA-09C-1797083604042 | 1       | 11            | High     | Open   | 2026-12-11 09:59:59 | NULL              | 0                | 0            | 1                | NULL         | NULL        | NULL       |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+--------------+-------------+------------+
(1 satır)

-- Kontrol ticket'ı (geçerli politika, aynı tarama):
mysql> SELECT ticket_id, ticket_number, user_id, sla_policy_id, priority, status, created_at, resolution_due_at, sla_warning_sent, is_escalated, escalation_level, escalated_at, resolved_at, updated_at FROM Tickets WHERE ticket_id = 17;
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| ticket_id | ticket_number              | user_id | sla_policy_id | priority | status | created_at          | resolution_due_at | sla_warning_sent | is_escalated | escalation_level | escalated_at        | resolved_at | updated_at          |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
| 17        | WP21-SLA-09K-1797083604051 | 1       | 12            | High     | Open   | 2026-12-11 09:59:59 | NULL              | 1                | 1            | 3                | 2026-12-12 13:53:25 | NULL        | 2026-12-12 13:53:25 |
+-----------+----------------------------+---------+---------------+----------+--------+---------------------+-------------------+------------------+--------------+------------------+---------------------+-------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
SLA-09 - Eksik/geçersiz süreli politika worker tarafından atlanır

# 2026-12-12 16:53:28
GET http://localhost:3000/api/tickets/14
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 14,
    "ticket_number": "WP21-SLA-09A-1797083604032",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 10,
    "title": "WP21 09A",
    "description": "WP-21 test kaydı",
    "category": "Software",
    "priority": "High",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T09:59:59.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "WP21-SLA-09A-1797083604032",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-11T13:59:59.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 300.02,
      "remainingMinutes": 0,
      "percentageElapsed": 100,
      "slaStatus": "ESCALATED",
      "warning": true,
      "escalated": true
    }
  }
}

# 2026-12-12 16:53:28
GET http://localhost:3000/api/tickets/15
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 15,
    "ticket_number": "WP21-SLA-09B-1797083604038",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": null,
    "title": "WP21 09B",
    "description": "WP-21 test kaydı",
    "category": "Software",
    "priority": "High",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T09:59:59.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "WP21-SLA-09B-1797083604038",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-11T13:59:59.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 300.02,
      "remainingMinutes": 0,
      "percentageElapsed": 100,
      "slaStatus": "ESCALATED",
      "warning": true,
      "escalated": true
    }
  }
}

# 2026-12-12 16:53:28
GET http://localhost:3000/api/tickets/16
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "ticket": {
    "ticket_id": 16,
    "ticket_number": "WP21-SLA-09C-1797083604042",
    "user_id": 1,
    "assigned_to": null,
    "sla_policy_id": 11,
    "title": "WP21 09C",
    "description": "WP-21 test kaydı",
    "category": "Software",
    "priority": "High",
    "status": "Open",
    "request_type": "Incident",
    "escalation_level": 1,
    "created_at": "2026-12-11T09:59:59.000Z",
    "updated_at": null,
    "first_response_at": null,
    "response_due_at": null,
    "resolution_due_at": null,
    "resolved_at": null,
    "closed_at": null,
    "sla_warning_sent": false,
    "is_escalated": false,
    "escalated_at": null,
    "sla": {
      "ticketId": "WP21-SLA-09C-1797083604042",
      "priority": "High",
      "timeZone": "Europe/Istanbul",
      "slaDeadline": "2026-12-11T13:59:59.000Z",
      "totalMinutes": 240,
      "elapsedMinutes": 300.02,
      "remainingMinutes": 0,
      "percentageElapsed": 100,
      "slaStatus": "ESCALATED",
      "warning": true,
      "escalated": true
    }
  }
}

# 2026-12-12 16:53:28
GET http://localhost:3000/api/sla/alerts
Authorization: Bearer <gizlendi: Technician>
--> HTTP 200
{
  "success": true,
  "count": 6,
  "alerts": [
    {
      "ticket_id": 8,
      "ticket_number": "WP21-SLA-SLA-04-1797083225842",
      "title": "WP-21 SLA-04",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 60,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 75
    },
    {
      "ticket_id": 10,
      "ticket_number": "WP21-SLA-CANARY-1797083228023",
      "title": "WP21 CANARY",
      "priority": "High",
      "status": "Open",
      "sla_status": "WARNING",
      "remaining_minutes": 39.98,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 83.34
    },
    {
      "ticket_id": 14,
      "ticket_number": "WP21-SLA-09A-1797083604032",
      "title": "WP21 09A",
      "priority": "High",
      "status": "Open",
      "sla_status": "ESCALATED",
      "remaining_minutes": 0,
      "escalation_level": 1,
      "resolution_due_at": null,
      "percentage_elapsed": 100
    },
    {
      "ticket_id": 15,
      "ticket_number": "WP21-SLA-09B-1797083604038",
      "title": "WP21 09B",
      "priority": "High",
      "status": "Open",
      "sla_status": "ESCALATED",
      "remaining_minutes": 0,
      "escalation_level": 1,
      "resolution_due_at": null,
      "percentage_elapsed": 100
    },
    {
      "ticket_id": 16,
      "ticket_number": "WP21-SLA-09C-1797083604042",
      "title": "WP21 09C",
      "priority": "High",
      "status": "Open",
      "sla_status": "ESCALATED",
      "remaining_minutes": 0,
      "escalation_level": 1,
      "resolution_due_at": null,
      "percentage_elapsed": 100
    },
    {
      "ticket_id": 17,
      "ticket_number": "WP21-SLA-09K-1797083604051",
      "title": "WP21 09K",
      "priority": "High",
      "status": "Open",
      "sla_status": "ESCALATED",
      "remaining_minutes": 0,
      "escalation_level": 3,
      "resolution_due_at": null,
      "percentage_elapsed": 100
    }
  ]
}
```
#### Audit log
```
SLA-09 - Eksik/geçersiz süreli politika worker tarafından atlanır

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 14 ORDER BY log_id;
(0 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 15 ORDER BY log_id;
(0 satır)

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 16 ORDER BY log_id;
(0 satır)

-- Kontrol ticket'ı:
mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Ticket' AND entity_id = 17 ORDER BY log_id;
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
| log_id | user_id | entity_type | entity_id | action                 | old_value              | new_value                                            | action_timestamp    |
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
| 16     | NULL    | Ticket      | 17        | SLA_WARNING_75_PERCENT | NULL                   | {"percentage_elapsed":250.01,"threshold_percent":75} | 2026-12-12 13:53:25 |
| 17     | NULL    | Ticket      | 17        | SLA_ESCALATED_LEVEL_3  | {"escalation_level":1} | {"escalation_level":3,"percentage_elapsed":250.01}   | 2026-12-12 13:53:25 |
+--------+---------+-------------+-----------+------------------------+------------------------+------------------------------------------------------+---------------------+
(2 satır)
```
#### Worker logu
```
# npm start (DB_NAME=helpdesk_test_db) - 2026-12-12 16:53:24 (Europe/Istanbul)
[2026-12-12 16:53:24] > sds-07-it-service-desk@0.3.0 start
[2026-12-12 16:53:24] > node src/app.js
[2026-12-12 16:53:25] [SLA Worker] Başlatıldı. Kontrol aralığı: 60 saniye.
[2026-12-12 16:53:25] IT Service Desk API http://localhost:3000 adresinde çalışıyor
[2026-12-12 16:53:25] MySQL bağlantısı hazır: helpdesk_test_db
[2026-12-12 16:53:25] [SLA] Politikalar veritabanından yüklendi: 4 öncelik, 0 varsayılan
```

### CSAT-01 - Geçerli puan ve yorum -> 201 — PASS
- Ticket: INC-1028 (id 18)
- SLA policy: -
- Beklenen: HTTP 201; feedback satır sayısı 1
- Gerçek: HTTP 201; feedback satırı 1; feedback_id=1
- Çalıştırma zamanı: 2026-12-12 16:55:13
#### SQL (öncesi / sonrası)
```
CSAT-01 - Geçerli puan ve yorum -> 201

=== TEST ÖNCESİ ===
mysql> SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = 18;
+-----------+---------------+----------+----------+------------------+------------+
| ticket_id | ticket_number | status   | owner_id | owner_email      | owner_role |
+-----------+---------------+----------+----------+------------------+------------+
| 18        | INC-1028      | Resolved | 1        | ahmet@iku.edu.tr | Employee   |
+-----------+---------------+----------+----------+------------------+------------+
(1 satır)

mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 18;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 18;
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
| feedback_id | ticket_id | user_id | satisfaction_rating | comments                      | submitted_at        |
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
| 1           | 18        | 1       | 5                   | WP-21: sorun hızlıca çözüldü. | 2026-12-12 13:55:13 |
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
CSAT-01 - Geçerli puan ve yorum -> 201

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/18/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":5,"comments":"WP-21: sorun hızlıca çözüldü."}
--> HTTP 201
{
  "success": true,
  "feedback": {
    "feedback_id": 1,
    "ticket_id": 18,
    "user_id": 1,
    "satisfaction_rating": 5,
    "comments": "WP-21: sorun hızlıca çözüldü.",
    "submitted_at": "2026-12-12T13:55:13.000Z"
  }
}
```
#### Audit log
```
CSAT-01 - Geçerli puan ve yorum -> 201

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Customer_Feedback' AND entity_id = 1 ORDER BY log_id;
+--------+---------+-------------------+-----------+-----------------------------+-----------+------------------------------------------+---------------------+
| log_id | user_id | entity_type       | entity_id | action                      | old_value | new_value                                | action_timestamp    |
+--------+---------+-------------------+-----------+-----------------------------+-----------+------------------------------------------+---------------------+
| 28     | 1       | Customer_Feedback | 1         | CUSTOMER_FEEDBACK_SUBMITTED | NULL      | {"ticket_id":18,"satisfaction_rating":5} | 2026-12-12 13:55:13 |
+--------+---------+-------------------+-----------+-----------------------------+-----------+------------------------------------------+---------------------+
(1 satır)
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-02 - Puan 0 -> 400 — PASS
- Ticket: INC-1029 (id 19)
- SLA policy: -
- Beklenen: HTTP 400; feedback satır sayısı 0
- Gerçek: HTTP 400; feedback satırı 0; satisfaction_rating 1 ile 5 arasında tam sayı olmalı
- Çalıştırma zamanı: 2026-12-12 16:55:13
#### SQL (öncesi / sonrası)
```
CSAT-02 - Puan 0 -> 400

=== TEST ÖNCESİ ===
mysql> SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = 19;
+-----------+---------------+----------+----------+------------------+------------+
| ticket_id | ticket_number | status   | owner_id | owner_email      | owner_role |
+-----------+---------------+----------+----------+------------------+------------+
| 19        | INC-1029      | Resolved | 1        | ahmet@iku.edu.tr | Employee   |
+-----------+---------------+----------+----------+------------------+------------+
(1 satır)

mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 19;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 19;
(0 satır)
```
#### API istek / yanıt
```
CSAT-02 - Puan 0 -> 400

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/19/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":0}
--> HTTP 400
{
  "success": false,
  "error": {
    "status": 400,
    "message": "satisfaction_rating 1 ile 5 arasında tam sayı olmalı"
  }
}
```
#### Audit log
```
CSAT-02 - Puan 0 -> 400

Bu ticket için feedback satırı yok; dolayısıyla feedback audit kaydı yok.
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-03 - Puan 6 -> 400 — PASS
- Ticket: INC-1029 (id 19)
- SLA policy: -
- Beklenen: HTTP 400; feedback satır sayısı 0
- Gerçek: HTTP 400; feedback satırı 0; satisfaction_rating 1 ile 5 arasında tam sayı olmalı
- Çalıştırma zamanı: 2026-12-12 16:55:13
#### SQL (öncesi / sonrası)
```
CSAT-03 - Puan 6 -> 400

=== TEST ÖNCESİ ===
mysql> SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = 19;
+-----------+---------------+----------+----------+------------------+------------+
| ticket_id | ticket_number | status   | owner_id | owner_email      | owner_role |
+-----------+---------------+----------+----------+------------------+------------+
| 19        | INC-1029      | Resolved | 1        | ahmet@iku.edu.tr | Employee   |
+-----------+---------------+----------+----------+------------------+------------+
(1 satır)

mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 19;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 19;
(0 satır)
```
#### API istek / yanıt
```
CSAT-03 - Puan 6 -> 400

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/19/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":6}
--> HTTP 400
{
  "success": false,
  "error": {
    "status": 400,
    "message": "satisfaction_rating 1 ile 5 arasında tam sayı olmalı"
  }
}
```
#### Audit log
```
CSAT-03 - Puan 6 -> 400

Bu ticket için feedback satırı yok; dolayısıyla feedback audit kaydı yok.
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-04 - Ondalıklı / metin puan -> 400 — PASS
- Ticket: INC-1029 (id 19)
- SLA policy: -
- Beklenen: HTTP 400; feedback satır sayısı 0
- Gerçek: HTTP 400, 400; feedback satırı 0; satisfaction_rating 1 ile 5 arasında tam sayı olmalı
- Çalıştırma zamanı: 2026-12-12 16:55:13
#### SQL (öncesi / sonrası)
```
CSAT-04 - Ondalıklı / metin puan -> 400

=== TEST ÖNCESİ ===
mysql> SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = 19;
+-----------+---------------+----------+----------+------------------+------------+
| ticket_id | ticket_number | status   | owner_id | owner_email      | owner_role |
+-----------+---------------+----------+----------+------------------+------------+
| 19        | INC-1029      | Resolved | 1        | ahmet@iku.edu.tr | Employee   |
+-----------+---------------+----------+----------+------------------+------------+
(1 satır)

mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 19;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 19;
(0 satır)
```
#### API istek / yanıt
```
CSAT-04 - Ondalıklı / metin puan -> 400

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/19/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":4.5}
--> HTTP 400
{
  "success": false,
  "error": {
    "status": 400,
    "message": "satisfaction_rating 1 ile 5 arasında tam sayı olmalı"
  }
}

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/19/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":"5"}
--> HTTP 400
{
  "success": false,
  "error": {
    "status": 400,
    "message": "satisfaction_rating 1 ile 5 arasında tam sayı olmalı"
  }
}
```
#### Audit log
```
CSAT-04 - Ondalıklı / metin puan -> 400

Bu ticket için feedback satırı yok; dolayısıyla feedback audit kaydı yok.
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-05 - Açık ticket -> 409 — PASS
- Ticket: INC-1030 (id 20)
- SLA policy: -
- Beklenen: HTTP 409; feedback satır sayısı 0
- Gerçek: HTTP 409; feedback satırı 0; Geri bildirim yalnızca çözülmüş veya kapatılmış biletler için verilebilir
- Çalıştırma zamanı: 2026-12-12 16:55:13
#### SQL (öncesi / sonrası)
```
CSAT-05 - Açık ticket -> 409

=== TEST ÖNCESİ ===
mysql> SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = 20;
+-----------+---------------+--------+----------+------------------+------------+
| ticket_id | ticket_number | status | owner_id | owner_email      | owner_role |
+-----------+---------------+--------+----------+------------------+------------+
| 20        | INC-1030      | Open   | 1        | ahmet@iku.edu.tr | Employee   |
+-----------+---------------+--------+----------+------------------+------------+
(1 satır)

mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 20;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 20;
(0 satır)
```
#### API istek / yanıt
```
CSAT-05 - Açık ticket -> 409

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/20/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":4}
--> HTTP 409
{
  "success": false,
  "error": {
    "status": 409,
    "message": "Geri bildirim yalnızca çözülmüş veya kapatılmış biletler için verilebilir"
  }
}
```
#### Audit log
```
CSAT-05 - Açık ticket -> 409

Bu ticket için feedback satırı yok; dolayısıyla feedback audit kaydı yok.
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-06 - Başkasının ticket'ı -> 403 — PASS
- Ticket: INC-1031 (id 21)
- SLA policy: -
- Beklenen: HTTP 403; feedback satır sayısı 0
- Gerçek: HTTP 403; feedback satırı 0; Yalnızca kendi açtığınız bilet için geri bildirim verebilirsiniz
- Çalıştırma zamanı: 2026-12-12 16:55:13
#### SQL (öncesi / sonrası)
```
CSAT-06 - Başkasının ticket'ı -> 403

=== TEST ÖNCESİ ===
mysql> SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = 21;
+-----------+---------------+----------+----------+-------------------+------------+
| ticket_id | ticket_number | status   | owner_id | owner_email       | owner_role |
+-----------+---------------+----------+----------+-------------------+------------+
| 21        | INC-1031      | Resolved | 2        | mehmet@iku.edu.tr | Technician |
+-----------+---------------+----------+----------+-------------------+------------+
(1 satır)

mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 21;
(0 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 21;
(0 satır)
```
#### API istek / yanıt
```
CSAT-06 - Başkasının ticket'ı -> 403

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/21/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":4}
--> HTTP 403
{
  "success": false,
  "error": {
    "status": 403,
    "message": "Yalnızca kendi açtığınız bilet için geri bildirim verebilirsiniz"
  }
}
```
#### Audit log
```
CSAT-06 - Başkasının ticket'ı -> 403

Bu ticket için feedback satırı yok; dolayısıyla feedback audit kaydı yok.
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-07 - İkinci geri bildirim -> 409 — PASS
- Ticket: INC-1028 (id 18)
- SLA policy: -
- Beklenen: HTTP 409; feedback satır sayısı 1
- Gerçek: HTTP 409; feedback satırı 1; Bu bilet için daha önce geri bildirim gönderilmiş
- Çalıştırma zamanı: 2026-12-12 16:55:13
#### SQL (öncesi / sonrası)
```
CSAT-07 - İkinci geri bildirim -> 409

=== TEST ÖNCESİ ===
mysql> SELECT t.ticket_id, t.ticket_number, t.status, t.user_id AS owner_id, u.email AS owner_email, u.role AS owner_role FROM Tickets t JOIN Users u ON u.user_id = t.user_id WHERE t.ticket_id = 18;
+-----------+---------------+----------+----------+------------------+------------+
| ticket_id | ticket_number | status   | owner_id | owner_email      | owner_role |
+-----------+---------------+----------+----------+------------------+------------+
| 18        | INC-1028      | Resolved | 1        | ahmet@iku.edu.tr | Employee   |
+-----------+---------------+----------+----------+------------------+------------+
(1 satır)

mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 18;
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
| feedback_id | ticket_id | user_id | satisfaction_rating | comments                      | submitted_at        |
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
| 1           | 18        | 1       | 5                   | WP-21: sorun hızlıca çözüldü. | 2026-12-12 13:55:13 |
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
(1 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating, comments, submitted_at FROM Customer_Feedback WHERE ticket_id = 18;
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
| feedback_id | ticket_id | user_id | satisfaction_rating | comments                      | submitted_at        |
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
| 1           | 18        | 1       | 5                   | WP-21: sorun hızlıca çözüldü. | 2026-12-12 13:55:13 |
+-------------+-----------+---------+---------------------+-------------------------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
CSAT-07 - İkinci geri bildirim -> 409

# 2026-12-12 16:55:13
POST http://localhost:3000/api/tickets/18/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":3,"comments":"ikinci deneme"}
--> HTTP 409
{
  "success": false,
  "error": {
    "status": 409,
    "message": "Bu bilet için daha önce geri bildirim gönderilmiş"
  }
}
```
#### Audit log
```
CSAT-07 - İkinci geri bildirim -> 409

mysql> SELECT log_id, user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Customer_Feedback' AND entity_id = 1 ORDER BY log_id;
+--------+---------+-------------------+-----------+-----------------------------+-----------+------------------------------------------+---------------------+
| log_id | user_id | entity_type       | entity_id | action                      | old_value | new_value                                | action_timestamp    |
+--------+---------+-------------------+-----------+-----------------------------+-----------+------------------------------------------+---------------------+
| 28     | 1       | Customer_Feedback | 1         | CUSTOMER_FEEDBACK_SUBMITTED | NULL      | {"ticket_id":18,"satisfaction_rating":5} | 2026-12-12 13:55:13 |
+--------+---------+-------------------+-----------+-----------------------------+-----------+------------------------------------------+---------------------+
(1 satır)
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-08 - Sonuçlara Administrator / Employee erişimi — PASS
- Ticket: INC-1028 (id 18)
- SLA policy: -
- Beklenen: Administrator 200 ve feedback satırları; Employee 403
- Gerçek: Administrator 200 (1 kayıt, SQL 1); Employee 403; ek bilgi: Technician 403, tokensız 401
- Çalıştırma zamanı: 2026-12-12 16:57:19
#### SQL (öncesi / sonrası)
```
CSAT-08 - Sonuçlara Administrator / Employee erişimi

=== TEST ÖNCESİ ===
mysql> SELECT user_id, email, role, is_active FROM Users ORDER BY user_id;
+---------+-------------------+---------------+-----------+
| user_id | email             | role          | is_active |
+---------+-------------------+---------------+-----------+
| 1       | ahmet@iku.edu.tr  | Employee      | 1         |
| 2       | mehmet@iku.edu.tr | Technician    | 1         |
| 3       | elif@iku.edu.tr   | Administrator | 1         |
+---------+-------------------+---------------+-----------+
(3 satır)

=== TEST SONRASI ===
mysql> SELECT cf.feedback_id, t.ticket_number, cf.user_id, cf.satisfaction_rating, cf.comments, cf.submitted_at FROM Customer_Feedback cf JOIN Tickets t ON t.ticket_id = cf.ticket_id ORDER BY cf.feedback_id;
+-------------+---------------+---------+---------------------+-------------------------------+---------------------+
| feedback_id | ticket_number | user_id | satisfaction_rating | comments                      | submitted_at        |
+-------------+---------------+---------+---------------------+-------------------------------+---------------------+
| 1           | INC-1028      | 1       | 5                   | WP-21: sorun hızlıca çözüldü. | 2026-12-12 13:55:13 |
+-------------+---------------+---------+---------------------+-------------------------------+---------------------+
(1 satır)
```
#### API istek / yanıt
```
CSAT-08 - Sonuçlara Administrator / Employee erişimi

# 2026-12-12 16:57:19
GET http://localhost:3000/api/feedback
Authorization: Bearer <gizlendi: Administrator>
--> HTTP 200
{
  "success": true,
  "count": 1,
  "feedback": [
    {
      "feedback_id": 1,
      "satisfaction_rating": 5,
      "comments": "WP-21: sorun hızlıca çözüldü.",
      "created_at": "2026-12-12T13:55:13.000Z",
      "ticket_number": "INC-1028"
    }
  ]
}

# 2026-12-12 16:57:19
GET http://localhost:3000/api/feedback
Authorization: Bearer <gizlendi: Employee>
--> HTTP 403
{
  "success": false,
  "error": {
    "status": 403,
    "message": "Bu işlem için yetkiniz yok (gerekli rol: Administrator)"
  }
}

# 2026-12-12 16:57:19
GET http://localhost:3000/api/feedback
Authorization: Bearer <gizlendi: Technician>
--> HTTP 403
{
  "success": false,
  "error": {
    "status": 403,
    "message": "Bu işlem için yetkiniz yok (gerekli rol: Administrator)"
  }
}

# 2026-12-12 16:57:19
GET http://localhost:3000/api/feedback
Authorization: (yok)
--> HTTP 401
{
  "success": false,
  "error": {
    "status": 401,
    "message": "Yetkilendirme token'ı gerekli (Authorization: Bearer <token>)"
  }
}
```
#### Audit log
```
CSAT-08 - Sonuçlara Administrator / Employee erişimi

Salt-okunur test; audit kaydı beklenmez.
```
#### Worker logu
Bu test worker davranışını sınamıyor.

### CSAT-09 - KPI total_feedback / average_csat = SQL — PASS
- Ticket: INC-1028 (id 18), INC-1032 (id 22), INC-1033 (id 23)
- SLA policy: -
- Beklenen: API total_feedback ve average_csat = SQL COUNT ve ROUND(AVG,2)
- Gerçek: API 3 / 3.67; SQL 3 / 3.67; puanlar [5, 4, 2]
- Çalıştırma zamanı: 2026-12-12 16:58:25
#### SQL (öncesi / sonrası)
```
CSAT-09 - KPI total_feedback / average_csat = SQL

=== TEST ÖNCESİ ===
mysql> SELECT COUNT(*) AS total_feedback, SUM(satisfaction_rating) AS toplam, ROUND(AVG(satisfaction_rating), 2) AS average_csat FROM Customer_Feedback;
+----------------+--------+--------------+
| total_feedback | toplam | average_csat |
+----------------+--------+--------------+
| 1              | 5      | 5.00         |
+----------------+--------+--------------+
(1 satır)

=== TEST SONRASI ===
mysql> SELECT feedback_id, ticket_id, user_id, satisfaction_rating FROM Customer_Feedback ORDER BY feedback_id;
+-------------+-----------+---------+---------------------+
| feedback_id | ticket_id | user_id | satisfaction_rating |
+-------------+-----------+---------+---------------------+
| 1           | 18        | 1       | 5                   |
| 2           | 22        | 1       | 4                   |
| 3           | 23        | 1       | 2                   |
+-------------+-----------+---------+---------------------+
(3 satır)

mysql> SELECT COUNT(*) AS total_feedback, SUM(satisfaction_rating) AS toplam, ROUND(AVG(satisfaction_rating), 2) AS average_csat FROM Customer_Feedback;
+----------------+--------+--------------+
| total_feedback | toplam | average_csat |
+----------------+--------+--------------+
| 3              | 11     | 3.67         |
+----------------+--------+--------------+
(1 satır)
```
#### API istek / yanıt
```
CSAT-09 - KPI total_feedback / average_csat = SQL

# 2026-12-12 16:58:25
POST http://localhost:3000/api/tickets/22/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":4}
--> HTTP 201
{
  "success": true,
  "feedback": {
    "feedback_id": 2,
    "ticket_id": 22,
    "user_id": 1,
    "satisfaction_rating": 4,
    "comments": null,
    "submitted_at": "2026-12-12T13:58:25.000Z"
  }
}

# 2026-12-12 16:58:25
POST http://localhost:3000/api/tickets/23/feedback
Authorization: Bearer <gizlendi: Employee>
Body: {"satisfaction_rating":2}
--> HTTP 201
{
  "success": true,
  "feedback": {
    "feedback_id": 3,
    "ticket_id": 23,
    "user_id": 1,
    "satisfaction_rating": 2,
    "comments": null,
    "submitted_at": "2026-12-12T13:58:25.000Z"
  }
}

# 2026-12-12 16:58:25
GET http://localhost:3000/api/kpi
Authorization: Bearer <gizlendi: Administrator>
--> HTTP 200
{
  "success": true,
  "kpi": {
    "total_tickets": 23,
    "open_tickets": 17,
    "resolved_tickets": 6,
    "resolved_this_month": 6,
    "sla_compliance_percent": 83.33,
    "mttr_minutes": 33.34,
    "mttr_hours": 0.56,
    "fcr_percent": 83.33,
    "total_feedback": 3,
    "average_csat": 3.67,
    "generated_at": "2026-12-12T13:58:25.062Z"
  }
}
```
#### Audit log
```
CSAT-09 - KPI total_feedback / average_csat = SQL

mysql> SELECT log_id, user_id, entity_type, entity_id, action, new_value, action_timestamp FROM Audit_Logs WHERE entity_type = 'Customer_Feedback' ORDER BY log_id;
+--------+---------+-------------------+-----------+-----------------------------+------------------------------------------+---------------------+
| log_id | user_id | entity_type       | entity_id | action                      | new_value                                | action_timestamp    |
+--------+---------+-------------------+-----------+-----------------------------+------------------------------------------+---------------------+
| 28     | 1       | Customer_Feedback | 1         | CUSTOMER_FEEDBACK_SUBMITTED | {"ticket_id":18,"satisfaction_rating":5} | 2026-12-12 13:55:13 |
| 32     | 1       | Customer_Feedback | 2         | CUSTOMER_FEEDBACK_SUBMITTED | {"ticket_id":22,"satisfaction_rating":4} | 2026-12-12 13:58:25 |
| 36     | 1       | Customer_Feedback | 3         | CUSTOMER_FEEDBACK_SUBMITTED | {"ticket_id":23,"satisfaction_rating":2} | 2026-12-12 13:58:25 |
+--------+---------+-------------------+-----------+-----------------------------+------------------------------------------+---------------------+
(3 satır)
```
#### Worker logu
Bu test worker davranışını sınamıyor.

## 8. Unit test sonuçları (kabul testi değildir)
### npm run test:sla — PASS
```
npm run test:sla
# 2026-12-12 16:59:45

> sds-07-it-service-desk@0.3.0 test:sla
> node scripts/test-sla-policies.js

varsayılan High: 240 50 ON_TRACK
refresh: { loaded: 1, fallback: 3 }
DB High: 120 100 ESCALATED
TÜM SLA POLİTİKA TESTLERİ GEÇTİ
[SLA] SLA_Policies okunamadı, mevcut değerler kullanılıyor: baglanti yok

exit code: 0
```

### npm run test:csat-validation — PASS
```
npm run test:csat-validation
# 2026-12-12 16:59:45

> sds-07-it-service-desk@0.3.0 test:csat-validation
> node scripts/test-csat-validation.js

PASS CSAT rating 1
PASS CSAT rating 2
PASS CSAT rating 3
PASS CSAT rating 4
PASS CSAT rating 5
PASS invalid rating rejected: 0
PASS invalid rating rejected: 6
PASS invalid rating rejected: 1.5
PASS invalid rating rejected: 5
PASS invalid rating rejected: 
PASS invalid rating rejected: null
PASS invalid rating rejected: undefined
PASS invalid rating rejected: NaN
PASS invalid rating rejected: Infinity
PASS comments validation
All CSAT validation unit checks passed.

exit code: 0
```

## 9. PASS / FAIL / NOT RUN gerekçeleri
PASS: beklenen koşulların tamamı SQL, audit ve HTTP sonuçlarında görüldü. FAIL ve NOT RUN olan test yok.

| Test | Gerekçe |
|---|---|
| SLA-01 | Süre %50: worker uyarı/eskalasyon yazmadı, SLA audit kaydı yok. |
| SLA-02 | Süre %75: `sla_warning_sent=1`, tek bir WARNING_75 audit kaydı, eskalasyon yok. |
| SLA-03 | Süre %100: level 2 ve ESCALATED_LEVEL_2 audit kaydı. |
| SLA-04 | Süre %150: level 3 ve ESCALATED_LEVEL_3 audit kaydı. |
| SLA-05 | Level 2 iken Resolved yapıldı; %150 üstüne çekildiği hâlde level 2 kaldı. Aynı taramada kontrol ticket'ı level 3 oldu. |
| SLA-06 | Technician 200, Administrator 200, Employee 403; listede yalnızca WARNING/ESCALATED. |
| SLA-07 | Yeni ticket 60 dk aldı, son tarih doğru; %60 WARNING, %83 ESCALATED. |
| SLA-08 | Kabul kriteri API/worker farkının tespit edilip belgelenmesi; fark tespit edildi (B1). |
| SLA-09 | Geçersiz üç ticket değişmedi; aynı taramada geçerli kontrol ticket'ı eskale oldu. |
| CSAT-01 | 201, tek satır, CUSTOMER_FEEDBACK_SUBMITTED audit kaydı. |
| CSAT-02 | 400, satır oluşmadı. |
| CSAT-03 | 400, satır oluşmadı. |
| CSAT-04 | 4.5 ve "5" için 400, satır oluşmadı. |
| CSAT-05 | Ticket Open: 409, satır oluşmadı. |
| CSAT-06 | Ticket teknisyene ait ve Resolved: çalışana 403, satır oluşmadı. |
| CSAT-07 | İkinci gönderim 409; ticket için hâlâ tek satır. |
| CSAT-08 | Administrator 200 (1 kayıt = SQL); Employee 403. |
| CSAT-09 | API 3 / 3.67 = SQL 3 / 3.67 = (5+4+2)/3. |

## 10. Bulgular, çözülemeyen hatalar ve eksik testler
Çözülemeyen test hatası ve çalıştırılmamış kabul testi yok. Aşağıdakiler testlerde gözlenen uygulama davranışlarıdır; geliştiriciye bildirilmeleri gerekir.

### B1 — API ve worker farklı SLA politikası kullanıyor (önem: yüksek)
- Neden: `slaService.getSlaStatus` süre ve eşikleri öncelik başına ilk aktif politikadan, bellekteki tablodan okur (açılışta ve 5 dakikada bir yenilenir). `slaWorker.js` ticket'a `sla_policy_id` ile bağlı satırı okur.
- SLA-08: INC-1027'nin bağlı Low politikası 960 → 120 dk yapıldı. Worker %83.35'te uyarı yazdı; API yeniden başlatılana kadar ON_TRACK döndürdü.
- SLA-02/03/04: veritabanında uyarılı / level 2 / level 3 olan ticket'lar için API ON_TRACK / ON_TRACK / WARNING döndürdü. Bu üç testte fark, `sla:testdata` betiğinin High önceliğe 120 dk'lık ek aktif politikalar eklemesinden doğuyor (API yine 240 dk'lık ilk politikayı kullandı); normal kullanımdaki tetikleyici politika değişikliğidir (SLA-08).
- Öneri: API de ticket'a bağlı politikayı kullansın ya da hangi kaynağın esas olduğu tanımlansın.

### B2 — `/api/sla/alerts` eskale edilmiş ticket'ı göstermeyebiliyor (önem: yüksek)
- SLA-06: WP21-SLA-SLA-02 (uyarılı) ve WP21-SLA-SLA-03 (level 2) listede yok. SLA-08: worker'ın uyardığı INC-1027 de yenilemeden önce listede yoktu.
- Neden: `slaController.getAlerts` yalnızca API'nin o an hesapladığı duruma göre süzer; `sla_warning_sent` ve `is_escalated` alanlarına bakmaz.
- Etki: teknisyen eskale edilmiş bir işi görmeyebilir.

### B3 — Worker'ın atladığı ticket'lar ESCALATED listeleniyor (önem: orta)
- SLA-09: süresi 0, süresi -30 ve politikasız ticket'lar veritabanında level 1 ve audit kaydı yok; `/api/sla/alerts` üçünü de ESCALATED gösterdi.
- Worker atlama nedenini loglamıyor; geçersiz politika fark edilmeden kalıyor.

### Gözlemler
- Worker başarılı uyarı/eskalasyon için de log yazmıyor. Worker logu kanıtı başlatma satırları ve hata olmamasıdır; eylem kanıtı Audit_Logs kayıtlarıdır.
- SLA-08'de politika değişince kayıtlı `resolution_due_at` yeniden hesaplanmadı. İstenen davranış kabul belgesinde tanımlı değil.

### Bu testlerin kapsamadığı noktalar
- Eşikler gerçek zaman beklenerek değil, `created_at` geriye çekilerek benzetildi.
- Testler cumartesi günü yapıldı; mesai dakikası sayacı ilerlemiyordu. Mesai içinde canlı ilerleme gözlenmedi.
- SLA-07'de politika yenilemesi API yeniden başlatılarak tetiklendi; 5 dakikalık periyodik yenileme beklenmedi.
- Ön yüz (web ekranları) test edilmedi; yalnızca API ve veritabanı.
- `helpdesk_db` bu MySQL sunucusunda bulunmuyor; "ana veritabanına dokunulmadı" sonucu bu sunucu için geçerlidir.

## 11. Kanıt klasörünün içeriği
### Ekran görüntüsü – kanıt eşleştirmesi
| Görüntü | Test | İlgili dosyalar |
|---|---|---|
| backend-health.png | Veritabanı ve health | general/health-check.txt, general/database-setup.sql.txt, logs/worker-stage1.log |
| SLA-01-05-results.png | SLA-01 – 05 | sql, api, audit/SLA-01…05; logs/worker-stage2.log |
| SLA-06-role-access.png | SLA-06 | sql, api, audit/SLA-06; logs/worker-stage3.log |
| SLA-07-09-policy-tests.png | SLA-07 – 09 | sql, api, audit/SLA-07…09; logs/worker-stage4-*.log |
| CSAT-01-07-api-results.png | CSAT-01 – 07 | sql, api, audit/CSAT-01…07; logs/worker-stage5.log |
| CSAT-08-role-access.png | CSAT-08 | sql, api, audit/CSAT-08; logs/worker-stage6.log |
| CSAT-09-kpi-comparison.png | CSAT-09 | sql, api, audit/CSAT-09; logs/worker-stage7.log |
| unit-test-results.png | Unit testler | unit/test-sla.txt, unit/test-csat-validation.txt |

### Dosya listesi
```
CSAT-01-07-api-results.png
CSAT-08-role-access.png
CSAT-09-kpi-comparison.png
Local_Code_Checks.md
SLA-01-05-results.png
SLA-06-role-access.png
SLA-07-09-policy-tests.png
WP-21_Test_Report.md
api/CSAT-01.txt
api/CSAT-02.txt
api/CSAT-03.txt
api/CSAT-04.txt
api/CSAT-05.txt
api/CSAT-06.txt
api/CSAT-07.txt
api/CSAT-08.txt
api/CSAT-09.txt
api/SLA-01.txt
api/SLA-02.txt
api/SLA-03.txt
api/SLA-04.txt
api/SLA-05.txt
api/SLA-06.txt
api/SLA-07.txt
api/SLA-08.txt
api/SLA-09.txt
audit/CSAT-01.txt
audit/CSAT-02.txt
audit/CSAT-03.txt
audit/CSAT-04.txt
audit/CSAT-05.txt
audit/CSAT-06.txt
audit/CSAT-07.txt
audit/CSAT-08.txt
audit/CSAT-09.txt
audit/SLA-01.txt
audit/SLA-02.txt
audit/SLA-03.txt
audit/SLA-04.txt
audit/SLA-05.txt
audit/SLA-06.txt
audit/SLA-07.txt
audit/SLA-08.txt
audit/SLA-09.txt
backend-health.png
general/cleanup.txt
general/database-setup.sql.txt
general/health-check.txt
general/npm-install.txt
general/rapor-capraz-kontrol.txt
general/seed-passwords.txt
general/sla-testdata.txt
logs/worker-stage1.log
logs/worker-stage2.log
logs/worker-stage3.log
logs/worker-stage4-sla07-once.log
logs/worker-stage4-sla07-sonra.log
logs/worker-stage4-sla08-once.log
logs/worker-stage4-sla08-sonra.log
logs/worker-stage4-sla09.log
logs/worker-stage5.log
logs/worker-stage6.log
logs/worker-stage7.log
scripts/wp21-run.js
sql/CSAT-01.txt
sql/CSAT-02.txt
sql/CSAT-03.txt
sql/CSAT-04.txt
sql/CSAT-05.txt
sql/CSAT-06.txt
sql/CSAT-07.txt
sql/CSAT-08.txt
sql/CSAT-09.txt
sql/SLA-01.txt
sql/SLA-02.txt
sql/SLA-03.txt
sql/SLA-04.txt
sql/SLA-05.txt
sql/SLA-06.txt
sql/SLA-07.txt
sql/SLA-08.txt
sql/SLA-09.txt
state.json
unit-test-results.png
unit/test-csat-validation.txt
unit/test-sla.txt
```

## 12. Test verisi değişiklikleri ve temizlik
```
Temizlik - 2026-12-12 17:00:50

Silinen test ticket'ları:
mysql> SELECT ticket_id, ticket_number, title, status, sla_warning_sent, is_escalated, escalation_level FROM Tickets WHERE ticket_number LIKE 'WP21-%' OR title LIKE 'WP21 %' ORDER BY ticket_id;
+-----------+-------------------------------+-----------------------------------------+----------+------------------+--------------+------------------+
| ticket_id | ticket_number                 | title                                   | status   | sla_warning_sent | is_escalated | escalation_level |
+-----------+-------------------------------+-----------------------------------------+----------+------------------+--------------+------------------+
| 5         | WP21-SLA-SLA-01-1797083225824 | WP-21 SLA-01                            | Open     | 0                | 0            | 1                |
| 6         | WP21-SLA-SLA-02-1797083225832 | WP-21 SLA-02                            | Open     | 1                | 0            | 1                |
| 7         | WP21-SLA-SLA-03-1797083225837 | WP-21 SLA-03                            | Open     | 1                | 1            | 2                |
| 8         | WP21-SLA-SLA-04-1797083225842 | WP-21 SLA-04                            | Open     | 1                | 1            | 3                |
| 9         | WP21-SLA-05-1797083225897     | WP21 05                                 | Resolved | 1                | 1            | 2                |
| 10        | WP21-SLA-CANARY-1797083228023 | WP21 CANARY                             | Open     | 1                | 1            | 3                |
| 11        | INC-1025                      | WP21 SLA-07 degisiklik oncesi           | Open     | 0                | 0            | 1                |
| 12        | INC-1026                      | WP21 SLA-07 degisiklik sonrasi          | Open     | 0                | 0            | 1                |
| 13        | INC-1027                      | WP21 SLA-08 mevcut ticket               | Open     | 1                | 0            | 1                |
| 14        | WP21-SLA-09A-1797083604032    | WP21 09A                                | Open     | 0                | 0            | 1                |
| 15        | WP21-SLA-09B-1797083604038    | WP21 09B                                | Open     | 0                | 0            | 1                |
| 16        | WP21-SLA-09C-1797083604042    | WP21 09C                                | Open     | 0                | 0            | 1                |
| 17        | WP21-SLA-09K-1797083604051    | WP21 09K                                | Open     | 1                | 1            | 3                |
| 18        | INC-1028                      | WP21 CSAT-01 sahibi Employee, Resolved  | Resolved | 0                | 0            | 1                |
| 19        | INC-1029                      | WP21 CSAT-02-04 gecersiz puan, Resolved | Resolved | 0                | 0            | 1                |
| 20        | INC-1030                      | WP21 CSAT-05 acik ticket                | Open     | 0                | 0            | 1                |
| 21        | INC-1031                      | WP21 CSAT-06 baska kullanici, Resolved  | Resolved | 0                | 0            | 1                |
| 22        | INC-1032                      | WP21 CSAT-09 puan 4                     | Resolved | 0                | 0            | 1                |
| 23        | INC-1033                      | WP21 CSAT-09 puan 2                     | Resolved | 0                | 0            | 1                |
+-----------+-------------------------------+-----------------------------------------+----------+------------------+--------------+------------------+
(19 satır)

Silinen test politikaları:
mysql> SELECT sla_policy_id, policy_name FROM SLA_Policies WHERE policy_name LIKE 'WP21-%';
+---------------+-------------------+
| sla_policy_id | policy_name       |
+---------------+-------------------+
| 5             | WP21-SLA-SLA-01   |
| 6             | WP21-SLA-SLA-02   |
| 7             | WP21-SLA-SLA-03   |
| 8             | WP21-SLA-SLA-04   |
| 9             | WP21-SLA-SLA-05   |
| 10            | WP21-SLA-09-ZERO  |
| 11            | WP21-SLA-09-NEG   |
| 12            | WP21-SLA-09-VALID |
+---------------+-------------------+
(8 satır)

Kayıt sayıları:
+-------------------+-----------+-----------------+------------------+
| tablo             | baslangic | temizlik_oncesi | temizlik_sonrasi |
+-------------------+-----------+-----------------+------------------+
| Users             | 3         | 3               | 3                |
| SLA_Policies      | 4         | 12              | 4                |
| Tickets           | 4         | 23              | 4                |
| Audit_Logs        | 0         | 36              | 0                |
| Customer_Feedback | 0         | 3               | 0                |
+-------------------+-----------+-----------------+------------------+
(5 satır)

SLA_Policies başlangıçla aynı: true
Kalan ticket'lar başlangıçla aynı (durum/SLA alanları): true
seed:passwords test kullanıcılarının password_hash alanını güncelledi (beklenen; geri alınmadı).
helpdesk_db bu MySQL sunucusunda yok (dokunulacak veritabanı bulunmadı).
Ana DB önce : {"exists":false,"tables":{}}
Ana DB sonra: {"exists":false,"tables":{}}
```

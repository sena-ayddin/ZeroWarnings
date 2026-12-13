# SDS-07 IT Service Desk – Backend API

Node.js / Express + MySQL (`helpdesk_db`). Katmanlı mimari: `routes` → `controllers` → `models` → `config/db.js`.

## Kurulum
```bash
# 1) Veritabanı: schema.sql ve seed.sql'i çalıştırın (bkz. docs/DB_Setup_Guide.md)
cd backend
cp .env.example .env        # JWT_SECRET ve DB_* değerlerini doldurun
npm install
npm run seed:passwords      # seed kullanıcılarına gerçek bcrypt şifresi yazar
npm run dev                 # http://localhost:3000
npm run test:smoke          # (ayrı terminalde) uçtan uca duman testi
npm run test:sla            # SLA politika yükleme birim testi (veritabanı gerekmez)
npm run test:alerts         # SLA uyarı listesi birim testi
```

## Test kullanıcıları (seed:passwords sonrası)
| Rol | E-posta | Şifre |
|---|---|---|
| Employee | ahmet@iku.edu.tr | Emp123! |
| Technician | mehmet@iku.edu.tr | Tech123! |
| Administrator | elif@iku.edu.tr | Admin123! |

## Uç Noktalar
| Metot | Yol | Yetki | Açıklama |
|---|---|---|---|
| POST | /api/auth/login | Herkes | Giriş, JWT döner |
| POST | /api/auth/register | Herkes | Yeni Employee kaydı |
| GET | /api/auth/me | Giriş yapmış | Token sahibinin bilgisi |
| POST | /api/tickets | Tüm roller | Bilet açar, SLA son tarihini hesaplar |
| GET | /api/tickets | Tüm roller | Biletleri SLA durumuyla listeler (Employee: sadece kendi) |
| GET | /api/tickets/:id | Tüm roller | Detay (`INC-1024` veya sayısal `ticket_id`) |
| PATCH | /api/tickets/:id/status | Technician, Administrator | Durum güncelleme / teknisyen atama (Audit_Logs'a yazılır) |
| POST | /api/tickets/:id/feedback | Bilet sahibi | CSAT puanı (1-5) ve yorum; yalnızca Resolved/Closed bilet, bilet başına bir kez |
| POST | /api/change-requests | Tüm roller | Değişiklik talebi açar (CHG-xxxx bileti ile birlikte) |
| GET | /api/change-requests | Tüm roller | Talepleri listeler (Employee: sadece kendi) |
| GET | /api/change-requests/:id | Tüm roller | Talep detayı (`CHG-0872` veya sayısal `change_id`) |
| PATCH | /api/change-requests/:id/status | Technician, Administrator | Onay / ret / uygulama (Audit_Logs'a yazılır) |
| GET | /api/feedback | Administrator | CSAT sonuçları (bilet no, puan, yorum, tarih) |
| GET | /api/sla/alerts | Technician, Administrator | WARNING / ESCALATED durumundaki açık biletler |
| GET | /api/kpi | Administrator | Açık/çözülen sayısı, SLA uyum %, MTTR |
| GET | /api/health | Herkes | Sunucu ve veritabanı durumu |

Korumalı uçlar için başlık: `Authorization: Bearer <token>`

### PATCH /api/tickets/:id/status
```json
{ "status": "In Progress" }              // atanmamış bileti işleme alan teknisyen otomatik üstüne alır
{ "assigned_to": "me" }                  // sadece üstüne al
{ "status": "Resolved" }
{ "assigned_to": 2, "status": "In Progress" }   // Administrator başka teknisyene atayabilir
```
`status`: In Progress, Resolved, Closed. Kapalı bilet güncellenemez (409). Bilet güncellemesi ve audit kaydı tek transaction'dadır.

### Değişiklik Talebi (Change Request)
```json
{ "title": "VPN erişimi", "description": "...", "reason": "Evden çalışma", "impact_level": "Low",
  "risk_level": "Low", "planned_date": "2026-12-20", "category": "Access", "priority": "Medium" }
```
`impact_level` / `risk_level`: Low, Medium, High. `category` ve `priority` isteğe bağlıdır (varsayılan Other / Medium).
Durum akışı: **Pending → Approved | Rejected** (sadece Administrator), **Approved → Implemented | Failed** (Technician veya Administrator). Geçersiz geçiş 409, yetkisiz rol 403 döner.
Bağlı CHG biletinin durumu otomatik güncellenir: Approved → In Progress, Implemented → Resolved, Rejected / Failed → Closed. Talep ve bilet güncellemesi ile audit kayıtları tek transaction'dadır.

### GET /api/kpi
```json
{ "kpi": { "total_tickets": 12, "open_tickets": 5, "resolved_tickets": 7, "resolved_this_month": 7,
           "sla_compliance_percent": 85.71, "mttr_minutes": 190.5, "mttr_hours": 3.18, "fcr_percent": 71.43,
           "total_feedback": 4, "average_csat": 4.5, "generated_at": "..." } }
```
- **SLA Uyum Oranı** = SLA içinde çözülenler / (çözülenler + süresi geçmiş açık biletler) × 100
- **CSAT** = Customer_Feedback.satisfaction_rating ortalaması (`total_feedback`, `average_csat`)
- **FCR** = escalation_level = 1 ile çözülen biletler / çözülen biletler × 100 (çözülen bilet yoksa `null`). Tanım: `docs/KPI_CSAT_Formulas.md`
- **MTTR** = çözülen biletlerin ortalama çözüm süresi (mesai dakikası, `slaService.calculateBusinessMinutes`)

### SLA politikaları (SLA_Policies)
Çözüm süreleri ve uyarı/eskalasyon eşikleri `SLA_Policies` tablosundan okunur: sunucu açılırken ve her 5 dakikada bir `slaService.refreshPolicies()` çalışır, bilet son tarihi (`resolution_due_at`), SLA durumu ve `/api/sla/alerts` bu değerlere göre hesaplanır. Aynı öncelikte birden fazla aktif kayıt varsa ilki geçerlidir. Tablo boşsa, kayıt geçersizse veya veritabanı okunamazsa `slaService.js` içindeki varsayılan süreler (Low 16 s, Medium 8 s, High 4 s, Critical 2 s mesai) kullanılır. Politika değişikliği açık biletlerin anlık SLA durumunu da etkiler; kayıtlı `resolution_due_at` değeri yalnızca bilet açılırken yazılır.

## Otomatik SLA izleyicisi
`services/slaWorker.js` sunucu açılırken başlar ve `SLA_WORKER_INTERVAL_MS` (varsayılan 60 sn) aralığıyla açık biletleri tarar: %75'te `sla_warning_sent`, %100'de `is_escalated` ve `escalation_level = 2`, %150'de seviye 3. Her olay `Audit_Logs`'a yazılır.

### Bilet açma gövdesi
```json
{ "title": "Bilgisayar açılmıyor", "description": "...", "category": "Hardware",
  "priority": "High", "request_type": "Incident" }
```
`category`: Hardware, Software, Network, Access, Email, Other · `priority`: Low, Medium, High, Critical · `request_type`: Incident, Change Request

## Hata biçimi
```json
{ "success": false, "error": { "status": 403, "message": "...", "details": [] } }
```
400 doğrulama · 401 token yok/geçersiz · 403 yetki yok · 404 bulunamadı · 409 çakışma · 503 veritabanı yok · 500 sunucu hatası
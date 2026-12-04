
# DB Performance Notes — Sprint 4 (NFR-02)

## 1. Kapsam ve Ortam

- **Proje:** SDS-07 — ISO 9001 Uyumlu IT Servis Masası ve Süreç Takip Sistemi
- **Ana Veritabanı:** `helpdesk_db`
- **Test Veritabanı:** `helpdesk_test_db`
- **Veritabanı Teknolojisi:** MySQL / InnoDB
- **Karakter Seti:** `utf8mb4_unicode_ci`
- **Zaman Standardı:** `UTC_TIMESTAMP()`
- **Test Aracı:** MySQL Workbench
- **Test Tarihi:** 05.12.2026
- **Test Veri Seti:** `seed.sql` temel kayıtları ve `seed_perf.sql` ile oluşturulan 210 sentetik performans bileti.
- **Toplam Test Bileti:** 214
- **Hedef:** NFR-02 kapsamında 3 saniyenin altındaki uygulama yanıt süresi hedefini desteklemek ve sık kullanılan sorgularda indeks kullanımını doğrulamak.

Performans testleri ana veritabanından bağımsız olarak `helpdesk_test_db` üzerinde gerçekleştirilmiştir.

## 2. Eklenen İndeksler (`schema.sql` & `migrations_sprint4.sql`)

### Tickets

- `idx_tickets_user_id (user_id)` — Kullanıcının kendi biletlerini listeleme ve JOIN işlemleri için.
- `idx_tickets_assigned_to (assigned_to)` — Teknisyen atama listeleri ve iş yükü sorguları için.
- `idx_tickets_created_at (created_at)` — Tarih filtreleri ve zaman sıralı listeleme için.
- Mevcut `idx_status` ve `idx_priority` indeksleri korunmuştur.

### Audit_Logs

- `idx_audit_logs_entity (entity_type, entity_id)` — Belirli bir nesneye ait denetim kayıtlarını getirmek için.
- Mevcut `idx_timestamp` indeksi korunmuştur.

### Customer_Feedback

- `idx_feedback_submitted_rating (submitted_at, satisfaction_rating)` — Tarih bazlı geri bildirim sorguları ve CSAT raporlamaları için.

## 3. EXPLAIN Doğrulama Sorguları

```sql
USE helpdesk_test_db;

-- 1. Kullanıcının kendi biletleri
EXPLAIN
SELECT ticket_id, ticket_number, title, status, created_at
FROM Tickets
WHERE user_id = 1
ORDER BY created_at DESC;

-- 2. Teknisyene atanan biletler
EXPLAIN
SELECT ticket_id, ticket_number, priority, status
FROM Tickets
WHERE assigned_to = 2;

-- 3. Tarih bazlı bilet sorgusu
EXPLAIN
SELECT *
FROM Tickets
WHERE created_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 1 HOUR);

-- 4. Denetim kaydı sorgusu
EXPLAIN
SELECT *
FROM Audit_Logs
WHERE entity_type = 'Ticket' AND entity_id = 1;

-- 5. CSAT analizi
EXPLAIN
SELECT AVG(satisfaction_rating)
FROM Customer_Feedback
WHERE submitted_at >= DATE_SUB(UTC_TIMESTAMP(), INTERVAL 30 DAY);
```

## 4. EXPLAIN Bulguları

Önceki indeks karşılaştırmaları ve güncel indeks doğrulama sonuçları aşağıda verilmiştir.

| Sorgu | Önceki Erişim Planı | Güncel Erişim Tipi | Kullanılan İndeks | Tahmini Satır |
| --- | --- | --- | --- | --- |
| Kullanıcının biletleri | ALL | ref | idx_tickets_user_id | 143 |
| Atanan biletler | ALL | ref | idx_tickets_assigned_to | 108 |
| Tarih bazlı biletler | Ölçülmedi | range | idx_tickets_created_at | 4 |
| Denetim kayıtları | ALL | ref | idx_audit_logs_entity | 1 |
| CSAT analizi | ALL | index | idx_feedback_submitted_rating | 1 |

MySQL InnoDB, yabancı anahtar sütunları için gerekli indeksleri otomatik olarak oluşturabilir. Önceki ölçümlerde ALL erişim tipinin görülmesi, ilgili sütunlarda hiç indeks bulunmadığı anlamına gelmez.

Optimizer, veri dağılımı ve sorgu seçiciliğine göre tam tablo taraması tercih edebilir.

Kullanıcının biletlerini tarih sırasına göre listeleyen sorguda önceki testlerde Using filesort gözlemlenmiştir.

## 5. EXPLAIN ANALYZE Performans Sonuçları

Sorguların gerçek çalışma süreleri EXPLAIN ANALYZE kullanılarak ölçülmüştür.

| Test | Kullanılan İndeks | Ölçülen Süre (ms) |
| --- | --- | ---: |
| Kullanıcının biletleri | idx_tickets_user_id | 0.749 |
| Atanan biletler | idx_tickets_assigned_to | 0.196 |
| Tarih bazlı biletler | idx_tickets_created_at | 0.0375 |
| Denetim kayıtları | idx_audit_logs_entity | 0.202 |
| CSAT analizi | idx_feedback_submitted_rating | 0.0209 |

Beş sorgu başarıyla çalıştırılmış ve indeks kullanımı EXPLAIN ile doğrulanmıştır.

### Ölçüm Sınırlamaları

- Ölçümler yerel MySQL ortamında gerçekleştirilmiştir.
- Audit_Logs ve Customer_Feedback tablolarında dolu veri setiyle yük testi gerçekleştirilmemiştir.
- CSAT sorgusunun EXPLAIN ANALYZE çıktısı kısmen görüntülenmiştir. İndeks kullanımı önceki EXPLAIN çıktısıyla doğrulanmıştır.
- İndeks öncesi ve sonrası gerçek çalışma süreleri karşılaştırılmadığından yüzdesel performans artışı hesaplanmamıştır.
- Ölçümler SQL sorgu sürelerini göstermektedir. API, ağ ve kullanıcı arayüzü sürelerini kapsamamaktadır.
- NFR-02 gereksiniminin tamamen doğrulanması için uygulama seviyesinde yanıt süresi testi yapılmalıdır.

## 6. Performans Veri Seti Doğrulaması

Performans veri seti ana veritabanından bağımsız bir test ortamında oluşturulmuştur.

| Kontrol | Sonuç |
| --- | --- |
| Test veritabanı oluşturulması | Başarılı |
| Temel ticket sayısı | 4 |
| Sentetik performans ticket sayısı | 210 |
| Toplam ticket sayısı | 214 |
| Tekrarlanan performans kayıtları | 0 |
| SLA uyumsuz kayıt sayısı | 0 |
| Güncel seed_perf.sql testi | Başarılı |

## 7. SLA Veri Tutarlılığı

`seed_perf.sql` dosyası güncellenerek yanıt ve çözüm sürelerinin ilgili SLA politikalarından alınması sağlanmıştır.

Kontrol sorgusu:

```sql
USE helpdesk_test_db;

SELECT COUNT(*) AS incorrect_sla_tickets
FROM Tickets t
LEFT JOIN SLA_Policies s
    ON t.sla_policy_id = s.sla_policy_id
WHERE t.ticket_number LIKE 'PERF-%'
AND (
    s.sla_policy_id IS NULL
    OR t.priority <> s.priority
    OR t.response_due_at IS NULL
    OR t.resolution_due_at IS NULL
    OR TIMESTAMPDIFF(MINUTE, t.created_at, t.response_due_at)
        <> s.response_time_minutes
    OR TIMESTAMPDIFF(MINUTE, t.created_at, t.resolution_due_at)
        <> s.resolution_time_minutes
);
```

**Test Sonucu:** 0 uyumsuz kayıt.

210 sentetik performans kaydının öncelik seviyeleri, yanıt süreleri ve çözüm süreleri ilgili SLA politikalarıyla uyumludur.

Bu doğrulama takvim dakikaları üzerinden gerçekleştirilmiştir.

## 8. Veritabanı Yedekleme ve Temizleme

Ana veritabanındaki sentetik performans kayıtlarının dashboard ve KPI sonuçlarını etkilememesi için temizleme işlemi gerçekleştirilmiştir.

- Temizleme öncesinde ana veritabanının yedeği alınmıştır.
- 210 adet PERF kaydı transaction kullanılarak silinmiştir.
- 4 temel ticket kaydı korunmuştur.
- Ana veritabanında PERF kaydı kalmadığı doğrulanmıştır.
- Temizleme sonrasında güncel veritabanı yedeği alınmıştır.
- Performans kayıtları ayrı test veritabanında tutulmuştur.

## 9. Kurulum ve Kullanım Uyarıları

- Eski şemayla kurulmuş veritabanlarında, eksik indeksler için `backend/src/db/migrations_sprint4.sql` kullanılmalıdır.
- Güncel `schema.sql` ile oluşturulan veritabanında migration dosyası tekrar çalıştırılmamalıdır.
- Mevcut indekslerin tekrar oluşturulması Duplicate key name hatasına neden olabilir.
- `seed_perf.sql` yalnızca `helpdesk_test_db` üzerinde çalıştırılmalıdır.
- Test veritabanında güncel şema ve temel seed kayıtları önceden oluşturulmuş olmalıdır.
- Performans seed dosyası tekrar çalıştırılmadan önce eski sentetik kayıtlar kontrollü şekilde temizlenmelidir.
- MTTR sorgusunda kullanılan takvim dakikası hesabı, uygulama tarafındaki 09:00–18:00 mesai saati hesabından farklı sonuç verebilir.

## 10. Genel Değerlendirme

Sprint 4 kapsamında beş performans indeksinin kullanımı doğrulanmış, 210 sentetik performans kaydı oluşturulmuş ve SLA veri tutarlılığı kontrol edilmiştir.

Veritabanı seviyesindeki sorgu testleri başarıyla tamamlanmıştır.

NFR-02 kapsamındaki 3 saniyelik uygulama yanıt süresi hedefinin kesin olarak doğrulanması için API ve uygulama seviyesinde performans testleri gereklidir.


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
SELECT *
FROM Tickets
WHERE user_id = 1;

-- 2. Teknisyene atanan biletler
EXPLAIN
SELECT *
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

Aynı sorgular EXPLAIN ANALYZE kullanılarak tekrar çalıştırılmış ve gerçek çalışma süreleri ölçülmüştür.



## 4. EXPLAIN Bulguları

Güncellenen performans veri seti üzerinde gerçekleştirilen son indeks doğrulama sonuçları aşağıda verilmiştir.

| Sorgu | Erişim Tipi | Kullanılan İndeks | Tahmini Satır | Sonuç | Kanıt |
| --- | --- | --- | ---: | --- | --- |
| Kullanıcının biletleri | ref | idx_tickets_user_id | 143 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_08_Index_User_ID.png) |
| Atanan biletler | ref | idx_tickets_assigned_to | 108 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_09_Index_Assigned_To.png) |
| Tarih bazlı biletler | range | idx_tickets_created_at | 1 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_10_Index_Created_At.png) |
| Denetim kayıtları | ref | idx_audit_logs_entity | 1 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_11_Index_Audit_Logs.png) |
| CSAT analizi | index | idx_feedback_submitted_rating | 1 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_12_Index_Customer_Feedback.png) |

Beş performans indeksinin tamamının MySQL optimizer tarafından kullanıldığı doğrulanmıştır.

EXPLAIN çıktısındaki tahmini satır sayıları, sorgunun gerçekten döndürdüğü kayıt sayısını ifade etmez.

MySQL InnoDB, yabancı anahtar sütunları için gerekli indeksleri otomatik olarak oluşturabilir. Önceki ölçümlerde ALL erişim tipinin görülmesi, ilgili sütunlarda hiç indeks bulunmadığı anlamına gelmez.

Optimizer, veri dağılımı ve sorgu seçiciliğine göre tam tablo taraması tercih edebilir.

Kullanıcının biletlerini tarih sırasına göre listeleyen sorguda önceki testlerde Using filesort gözlemlenmiştir.

Önceki sorgu planları ile güncel sorgular arasında kontrollü ve birebir bir performans karşılaştırması yapılmamıştır.



## 5. EXPLAIN ANALYZE Performans Sonuçları

Performans seed dosyası güncellendikten sonra sorguların gerçek çalışma süreleri EXPLAIN ANALYZE kullanılarak tekrar ölçülmüştür.

Testler 214 bilet içeren helpdesk_test_db veritabanında gerçekleştirilmiştir.

| Test | Kullanılan İndeks | Actual Time (ms) | Çıktı Satırı | Sonuç | Kanıt |
| --- | --- | --- | ---: | --- | --- |
| Kullanıcının biletleri | idx_tickets_user_id | 0.071 - 0.312 | 143 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_13_Analyze_User_ID.png) |
| Atanan biletler | idx_tickets_assigned_to | 0.0258 - 0.174 | 108 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_14_Analyze_Assigned_To.png) |
| Tarih bazlı biletler | idx_tickets_created_at | 0.024 - 0.024 | 0 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_15_Analyze_Created_At.png) |
| Denetim kayıtları | idx_audit_logs_entity | 0.244 - 0.244 | 0 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_16_Analyze_Audit_Logs.png) |
| CSAT analizi | idx_feedback_submitted_rating | 0.212 - 0.212 | 1 | PASS | [Ekran görüntüsü](evidence/Database_Tests/DB_Test_17_Analyze_Customer_Feedback.png) |

### 5.1. Sonuçların Değerlendirilmesi

- Kullanıcı bazlı bilet sorgusunda Index lookup kullanılmıştır.
- Teknisyen bazlı bilet sorgusunda Index lookup kullanılmıştır.
- Tarih bazlı bilet sorgusunda Index range scan kullanılmıştır.
- Denetim kaydı sorgusunda Index lookup kullanılmıştır.
- CSAT sorgusunda Covering index scan kullanılmıştır.
- Beş sorgunun tamamı başarıyla çalıştırılmıştır.
- Ölçülen sorgu planı çalışma süreleri test koşulları altında 1 milisaniyenin altında kalmıştır.

Tarih bazlı sorgu, test anındaki son bir saatlik zaman aralığında eşleşen kayıt bulunmadığı için sıfır satır döndürmüştür.

Denetim kaydı sorgusunda eşleşen kayıt bulunmamıştır.

CSAT sorgusundaki bir çıktı satırı AVG fonksiyonunun ürettiği aggregate sonuç satırıdır. Customer_Feedback tablosunda eşleşen geri bildirim kaydı bulunmamaktadır.

### 5.2. Ölçüm Sınırlamaları

- Ölçümler yerel MySQL ortamında gerçekleştirilmiştir.
- Audit_Logs ve Customer_Feedback tablolarında dolu veri setiyle yük testi gerçekleştirilmemiştir.
- Tarih bazlı sorgunun seçilen zaman aralığında eşleşen bilet bulunmamaktadır.
- İndeks öncesi ve sonrası gerçek çalışma süreleri karşılaştırılmadığından yüzdesel performans artışı hesaplanmamıştır.
- Ölçümler tekil sorgu çalıştırmalarına dayanmaktadır.
- Eş zamanlı kullanıcı ve yoğun trafik testleri gerçekleştirilmemiştir.
- Ölçümler SQL sorgu planı çalışma sürelerini göstermektedir. API, ağ ve kullanıcı arayüzü sürelerini kapsamamaktadır.
- NFR-02 gereksiniminin tamamen doğrulanması için uygulama seviyesinde beklenen kullanım yükü altında performans testi yapılmalıdır.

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

| Test Kategorisi | Gerçekleştirilen | Başarılı |
| --- | ---: | ---: |
| Referans SQL sorguları | 7 | 7 |
| EXPLAIN indeks doğrulaması | 5 | 5 |
| EXPLAIN ANALYZE ölçümleri | 5 | 5 |
| Toplam | 17 | 17 |

Veritabanı seviyesindeki 17 kontrol, tanımlanan test kapsamı içerisinde başarıyla tamamlanmıştır.

Güncel performans veri setinde SLA öncelik ve süre uyumsuzluğu bulunan sentetik kayıt sayısı sıfırdır.

Tüm test sonuçları ve ekran görüntüleri aşağıdaki klasörde belgelenmiştir:

[Database Test Evidence](evidence/Database_Tests/README.md)

Veritabanı seviyesindeki sonuçlar NFR-02 gereksinimini desteklemektedir. Ancak 3 saniyelik uygulama yanıt süresi hedefinin kesin olarak doğrulanması için API ve uygulama seviyesinde beklenen kullanım yükü altında performans testleri gereklidir.

NFR-02 Verification Status: Partially Verified.


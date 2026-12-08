-- NOT: Bu sorgular referans amaçlıdır. 
-- İş mantığı ve mesai saati (09:00 - 18:00) filtreleri nedeniyle 
-- Backend API sonuçlarıyla aralarında küçük farklar bulunabilir.
-- Parametreli INSERT ve UPDATE sorguları backend için şablondur.
-- MySQL Workbench üzerinde sorgular ayrı ayrı çalıştırılmalıdır.
-- Performans testleri için helpdesk_test_db kullanılmalıdır.

USE helpdesk_db;

-- 1. CSAT Average
SELECT
    COUNT(*) AS total_feedback,
    ROUND(AVG(satisfaction_rating), 2) AS average_csat
FROM Customer_Feedback;

-- 2. MTTR (Mean Time to Resolution - Minutes)
-- NOT: Bu sorgu toplam takvim dakikasını (7/24) hesaplar; Backend API ise yalnızca
-- mesai saatleri (09:00 - 18:00) içerisindeki dakikaları saydığı için sonuçlar arasında fark oluşur.
SELECT
    ROUND(AVG(TIMESTAMPDIFF(MINUTE, created_at, resolved_at)), 2)
        AS average_mttr_minutes
FROM Tickets
WHERE status IN ('Resolved', 'Closed')
  AND resolved_at IS NOT NULL;

-- 3. SLA Compliance Percentage (Süresi Geçmiş Açık Biletler Dahil)
-- NOT: Çözülen biletlerin yanı sıra resolution_due_at süresi dolmuş açık biletler de
-- SLA kapsamına (ihlale) dahil edilerek Backend API mantığıyla hizalanmıştır.
SELECT
    COUNT(*) AS total_evaluated_tickets,
    SUM(
        CASE
            WHEN status IN ('Resolved', 'Closed')
                 AND resolved_at IS NOT NULL
                 AND resolved_at <= resolution_due_at
            THEN 1
            ELSE 0
        END
    ) AS sla_compliant_tickets,
    ROUND(
        100.0 * SUM(
            CASE
                WHEN status IN ('Resolved', 'Closed')
                     AND resolved_at IS NOT NULL
                     AND resolved_at <= resolution_due_at
                THEN 1
                ELSE 0
            END
        ) / NULLIF(COUNT(*), 0),
        2
    ) AS sla_compliance_percentage
FROM Tickets
WHERE resolution_due_at IS NOT NULL
  AND (
      (status IN ('Resolved', 'Closed') AND resolved_at IS NOT NULL)
      OR (status NOT IN ('Resolved', 'Closed') AND resolution_due_at < UTC_TIMESTAMP())
  );
  
  -- 4. Audit Logs Insertion
-- NOT: Bu sorgu '?' parametre yer tutucuları içerdiği için doğrudan çalıştırılamayan bir şablondur (backend uygulaması üzerinden değerlerle çalıştırılır).
INSERT INTO Audit_Logs (
    user_id, entity_type, entity_id, action, old_value, new_value, action_timestamp
)
VALUES (?, ?, ?, ?, ?, ?, UTC_TIMESTAMP());

-- 5. Change Requests Listeleme (Tickets ve Users ile JOIN)
-- Çalışan kendi kayıtlarını filtrelemek için
-- WHERE cr.requested_by = ? koşulu eklenebilir.
-- Erişim yetkileri backend tarafından kontrol edilmelidir.
SELECT
    cr.change_id,
    t.ticket_id,
    t.ticket_number,
    t.title AS ticket_title,
    t.status AS ticket_status,
    t.priority,
    t.user_id,
    cr.requested_by,
    u.full_name AS requester_name,
    cr.change_title,
    cr.description,
    cr.reason,
    cr.impact_level,
    cr.risk_level,
    cr.status AS change_status,
    cr.planned_date,
    cr.created_at
FROM Change_Requests cr
LEFT JOIN Tickets t
    ON cr.ticket_id = t.ticket_id
LEFT JOIN Users u
    ON cr.requested_by = u.user_id
ORDER BY cr.created_at DESC;

-- 6. Change Request Durum Güncelleme (Şablon Sorgu - ? Parametreli)
-- NOT: Bu sorgu '?' parametre yer tutucuları içerdiği için doğrudan çalıştırılamayan bir şablondur
-- (backend uygulaması üzerinden değerlerle çalıştırılır; her değişiklik Audit_Logs tablosuna da işlenmelidir).
UPDATE Change_Requests
SET status = ?
WHERE change_id = ?;

-- 7. FCR (First Contact Resolution)
-- NOT: Bu projede FCR için eskalasyon olmadan
-- çözülen biletlerin yüzdesi yaklaşık gösterge olarak kullanılır.
-- Bu hesaplama gerçek ilk temasta çözümü tek başına doğrulamaz.
-- ISO 9001 Madde 9.1.1 kapsamındaki performans
-- değerlendirme çalışmalarını destekler.
SELECT
    COUNT(*) AS total_resolved_tickets,
    SUM(CASE WHEN escalation_level = 1 THEN 1 ELSE 0 END) AS fcr_tickets,
    ROUND(
        100.0 * SUM(CASE WHEN escalation_level = 1 THEN 1 ELSE 0 END)
        / NULLIF(COUNT(*), 0),
        2
    ) AS fcr_percent
FROM Tickets
WHERE status IN ('Resolved', 'Closed');

-- 8. Get active SLA policy by priority
SELECT
    sla_policy_id,
    priority,
    response_time_minutes,
    resolution_time_minutes,
    warning_threshold_percent,
    escalation_threshold_percent
FROM SLA_Policies
WHERE priority = 'High'
AND is_active = 1
ORDER BY sla_policy_id
LIMIT 1;

-- 9. Get assigned SLA details by priority and request type
SELECT DISTINCT
    t.priority,
    t.request_type,
    s.response_time_minutes,
    s.resolution_time_minutes,
    s.warning_threshold_percent,
    s.escalation_threshold_percent
FROM Tickets t
JOIN SLA_Policies s
    ON t.sla_policy_id = s.sla_policy_id
WHERE t.priority = 'High'
AND t.request_type = 'Incident'
AND s.is_active = 1;

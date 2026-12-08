// Sunucu giriş noktası ve global middleware konfigürasyonu
require('dotenv').config();
const express = require('express');
const cors = require('cors');

const { pool, testConnection } = require('./config/db');
const slaService = require('./services/slaService');
const authRoutes = require('./routes/authRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const kpiRoutes = require('./routes/kpiRoutes');
const changeRequestRoutes = require('./routes/changeRequestRoutes');
const slaRoutes = require('./routes/slaRoutes');
const feedbackResultsRoutes = require('./routes/feedbackResultsRoutes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

if (!process.env.JWT_SECRET) {
  console.warn('[UYARI] JWT_SECRET tanımlı değil, geliştirme anahtarı kullanılıyor. .env dosyası oluşturun!');
  process.env.JWT_SECRET = 'dev-only-secret';
}

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*',
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await testConnection();
    res.json({ status: 'ok', database: 'up', time: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'degraded', database: 'down', time: new Date().toISOString() });
  }
});
app.use('/api/auth', authRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/kpi', kpiRoutes);
app.use('/api/change-requests', changeRequestRoutes);
app.use('/api/sla', slaRoutes);
app.use('/api/feedback', feedbackResultsRoutes);
// Gülçin'in CSAT ve otomatik SLA izleme modülleri
require('./services/slaWorker').start();

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
if (require.main === module) {
  testConnection()
    .then((db) => console.log(`MySQL bağlantısı hazır: ${db}`))
    .then(() => slaService.refreshPolicies(pool)) // SLA süreleri/eşikleri SLA_Policies tablosundan (FR-01)
    .then((r) => r && console.log(`[SLA] Politikalar veritabanından yüklendi: ${r.loaded} öncelik, ${r.fallback} varsayılan`))
    .catch((err) => console.error(`[HATA] MySQL'e bağlanılamadı (${err.code || err.message}). .env ayarlarını ve docs/DB_Setup_Guide.md adımlarını kontrol edin.`));
  // Politika değişiklikleri sunucuyu yeniden başlatmadan 5 dakika içinde geçerli olur
  setInterval(() => slaService.refreshPolicies(pool), 5 * 60 * 1000).unref();
  app.listen(PORT, () => console.log(`IT Service Desk API http://localhost:${PORT} adresinde çalışıyor`));
}

module.exports = app;
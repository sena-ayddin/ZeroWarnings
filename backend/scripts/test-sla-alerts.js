// /api/sla/alerts bayrak testi (veritabanı gerekmez): worker'ın uyardığı/yükselttiği bilet listede kalmalı.
const path = require('path');
const slaModelPath = require.resolve('../src/models/slaModel');
const now = new Date();
const minutesAgo = (m) => new Date(now.getTime() - m * 60000); // mesai içi/dışı fark etmeksizin "yeni" bilet
const rows = [
  { ticket_id: 1, ticket_number: 'T-1', title: 'taze', priority: 'High', status: 'Open', created_at: minutesAgo(0), resolution_due_at: now, escalation_level: 1, sla_warning_sent: 0, is_escalated: 0 },
  { ticket_id: 2, ticket_number: 'T-2', title: 'uyarılmış', priority: 'High', status: 'Open', created_at: minutesAgo(0), resolution_due_at: now, escalation_level: 1, sla_warning_sent: 1, is_escalated: 0 },
  { ticket_id: 3, ticket_number: 'T-3', title: 'yükseltilmiş', priority: 'High', status: 'Open', created_at: minutesAgo(0), resolution_due_at: now, escalation_level: 2, sla_warning_sent: 1, is_escalated: 1 }
];
require.cache[slaModelPath] = { id: slaModelPath, filename: slaModelPath, loaded: true, exports: { listOpenTickets: async () => rows } };
const { getAlerts } = require('../src/controllers/slaController');

(async () => {
  let body;
  await getAlerts({}, { json: (b) => { body = b; } }, (e) => { throw e; });
  const byId = Object.fromEntries(body.alerts.map((a) => [a.ticket_id, a.sla_status]));
  const checks = [
    ['taze bilet listede yok', byId[1] === undefined],
    ['uyarılmış bilet WARNING', byId[2] === 'WARNING'],
    ['yükseltilmiş bilet ESCALATED', byId[3] === 'ESCALATED']
  ];
  let fail = 0;
  for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} - ${name}`); if (!ok) fail++; }
  if (fail) process.exit(1);
  console.log('Tüm kontroller geçti.');
})();
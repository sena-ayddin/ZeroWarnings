const slaModel = require('../models/slaModel');
const { getSlaStatus } = require('../services/slaService');

exports.getAlerts = async (req, res, next) => {
  try {
    const tickets = await slaModel.listOpenTickets();
    const alerts = tickets.map((ticket) => {
      // created_at "şimdi"den ileride kalırsa (saat dilimi/yuvarlama) getSlaStatus hata fırlatır; açılış anına göre hesapla
      const created = new Date(ticket.created_at);
      const now = new Date();
      const result = getSlaStatus({
        id: ticket.ticket_id, priority: ticket.priority, createdAt: ticket.created_at
      }, created > now ? created : now);
      // Worker bir bileti uyardıysa/yükselttiyse (veritabanı bayrakları) anlık hesap eşiğin altında kalsa bile listede kalır.
      let slaStatus = result.slaStatus;
      if (Number(ticket.is_escalated)) slaStatus = 'ESCALATED';
      else if (Number(ticket.sla_warning_sent) && slaStatus === 'ON_TRACK') slaStatus = 'WARNING';
      return {
        ticket_id: ticket.ticket_id, ticket_number: ticket.ticket_number,
        title: ticket.title, priority: ticket.priority, status: ticket.status,
        sla_status: slaStatus, remaining_minutes: result.remainingMinutes,
        escalation_level: Number(ticket.escalation_level) || 1,
        resolution_due_at: ticket.resolution_due_at,
        percentage_elapsed: result.percentageElapsed
      };
    }).filter((ticket) => ['WARNING', 'ESCALATED'].includes(ticket.sla_status));
    res.json({ success: true, count: alerts.length, alerts });
  } catch (err) { next(err); }
};
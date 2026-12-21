const { fromDbDate } = require('../../lib/time');

const hearingOut = (h) => h && ({
  id: h.id,
  matterId: h.matterId,
  date: fromDbDate(h.date),
  purpose: h.purpose,
  outcome: h.outcome,
  note: h.note,
  source: h.source,
  createdAt: h.createdAt,
  updatedAt: h.updatedAt,
  ...(h.matter ? { matter: { id: h.matter.id, title: h.matter.title, court: h.matter.court, caseNumber: h.matter.caseNumber, status: h.matter.status } } : {}),
});

const matterOut = (m) => m && ({
  id: m.id,
  title: m.title,
  clientName: m.clientName,
  clientPhone: m.clientPhone,
  court: m.court,
  caseType: m.caseType,
  caseNumber: m.caseNumber,
  cnr: m.cnr,
  stage: m.stage,
  status: m.status,
  notes: m.notes,
  createdAt: m.createdAt,
  updatedAt: m.updatedAt,
  ...(m.hearings ? { hearings: m.hearings.map(hearingOut) } : {}),
});

module.exports = { hearingOut, matterOut };

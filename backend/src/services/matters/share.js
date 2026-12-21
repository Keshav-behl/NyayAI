const { formatDate, fromDbDate } = require('../../lib/time');
const { normaliseIndianMobile } = require('../../lib/phone');

// "<title>: next date <D Mon YYYY> before <court>. Purpose: <purpose>. – Adv. <name>"
function buildShareText(matter, hearing, advocateName) {
  const parts = [`${matter.title}: next date ${formatDate(fromDbDate(hearing.date))} before ${matter.court}.`];
  if (hearing.purpose) parts.push(`Purpose: ${hearing.purpose}.`);
  if (advocateName) parts.push(`– Adv. ${advocateName}`);
  return parts.join(' ');
}

// We only build a link; the advocate sends the message from their own WhatsApp.
function whatsappUrl(text, phone) {
  const number = normaliseIndianMobile(phone);
  const encoded = encodeURIComponent(text);
  return number ? `https://wa.me/${number}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

function share(matter, hearing, advocateName) {
  const text = buildShareText(matter, hearing, advocateName);
  return { text, whatsappUrl: whatsappUrl(text, matter.clientPhone) };
}

module.exports = { buildShareText, whatsappUrl, share };

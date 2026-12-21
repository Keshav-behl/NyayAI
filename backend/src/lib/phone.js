// Normalises an Indian mobile number to 91XXXXXXXXXX, or returns null.
function normaliseIndianMobile(input) {
  if (!input) return null;
  let digits = String(input).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `91${digits}`;
  if (digits.length === 12 && /^91[6-9]/.test(digits)) return digits;
  return null;
}

module.exports = { normaliseIndianMobile };

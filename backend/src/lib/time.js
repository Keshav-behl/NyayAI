// Court dates are calendar days in India Standard Time. They travel through the
// API as "YYYY-MM-DD" strings and are stored in Postgres DATE columns.
const TZ = 'Asia/Kolkata';
const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const pad = (n) => String(n).padStart(2, '0');

function isValidYmd(s) {
  if (typeof s !== 'string') return false;
  const m = YMD.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

function todayIST(now = new Date()) {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

function addDays(ymd, days) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

const toDbDate = (ymd) => new Date(`${ymd}T00:00:00.000Z`);
const fromDbDate = (date) => (date instanceof Date ? date.toISOString().slice(0, 10) : date);

// "2027-01-22" → "22 Jan 2027"
function formatDate(ymd) {
  if (!isValidYmd(ymd)) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// Accepts what Indian diaries and spreadsheets contain: a JS Date (Excel),
// YYYY-MM-DD, or day-first DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY (2-digit years = 20xx).
function parseLooseDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    // exceljs gives dates at UTC midnight for date-only cells.
    return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}`;
  }
  if (typeof value !== 'string') return null;
  const s = value.trim();
  if (isValidYmd(s)) return s;
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(s);
  if (!m) return null;
  const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  const ymd = `${year}-${pad(m[2])}-${pad(m[1])}`;
  return isValidYmd(ymd) ? ymd : null;
}

module.exports = { TZ, isValidYmd, todayIST, addDays, toDbDate, fromDbDate, formatDate, parseLooseDate };

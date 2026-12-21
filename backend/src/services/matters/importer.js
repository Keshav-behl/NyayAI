const ExcelJS = require('exceljs');
const { parse: parseCsv } = require('csv-parse/sync');
const { prisma } = require('../../utils/prisma');
const { parseLooseDate, todayIST, toDbDate, addDays } = require('../../lib/time');
const { normaliseCnr, CNR, BadRequestError } = require('./matters');

const MAX_ROWS = 2000;
const MAX_COLUMNS = 50;
const MAX_CELL = 1000;
const FIELDS = ['title', 'clientName', 'clientPhone', 'court', 'caseNumber', 'cnr', 'nextDate', 'purpose'];
const SYNONYMS = {
  title: ['title', 'matter', 'case title', 'parties', 'case name', 'name of parties'],
  clientName: ['client', 'client name', 'party name'],
  clientPhone: ['phone', 'mobile', 'client phone', 'contact', 'mobile no', 'phone no'],
  court: ['court', 'court name', 'forum', 'court no'],
  caseNumber: ['case no', 'case number', 'case no.', 'case', 'number'],
  cnr: ['cnr', 'cnr no', 'cnr number', 'cnr no.'],
  nextDate: ['next date', 'ndoh', 'next hearing', 'hearing date', 'date'],
  purpose: ['purpose', 'stage', 'for', 'listed for'],
};

const clean = (s) => String(s).replace(/\s+/g, ' ').trim().slice(0, MAX_CELL);

// Turns an exceljs cell value into plain text or a Date. Formulas are never
// evaluated: the formula itself is kept as text.
function cellValue(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return v;
  if (typeof v === 'object') {
    if (v.formula !== undefined || v.sharedFormula !== undefined) return `=${v.formula || v.sharedFormula}`;
    if (Array.isArray(v.richText)) return clean(v.richText.map((r) => r.text).join(''));
    if (v.text !== undefined) return clean(typeof v.text === 'object' ? (v.text.richText || []).map((r) => r.text).join('') : v.text);
    if (v.error) return '';
    return '';
  }
  return clean(v);
}

async function readXlsx(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  const ws = wb.worksheets[0];
  if (!ws) throw new BadRequestError('The workbook has no sheets');
  if (ws.rowCount - 1 > MAX_ROWS) throw new BadRequestError(`At most ${MAX_ROWS} rows can be imported at once`);
  const header = [];
  ws.getRow(1).eachCell({ includeEmpty: true }, (cell, col) => { header[col - 1] = cellValue(cell.value); });
  const columns = header.map((h, i) => (h instanceof Date ? `Column ${i + 1}` : h || `Column ${i + 1}`)).slice(0, MAX_COLUMNS);
  const rows = [];
  ws.eachRow({ includeEmpty: false }, (row, n) => {
    if (n === 1) return;
    const obj = {};
    columns.forEach((c, i) => { obj[c] = cellValue(row.getCell(i + 1).value); });
    if (Object.values(obj).some((v) => v !== '')) rows.push(obj);
  });
  return { columns, rows };
}

function readCsv(buffer) {
  const records = parseCsv(buffer, { bom: true, skip_empty_lines: true, relax_column_count: true, trim: true, to: MAX_ROWS + 2 });
  if (!records.length) throw new BadRequestError('The file is empty');
  const columns = records[0].map((h, i) => clean(h) || `Column ${i + 1}`).slice(0, MAX_COLUMNS);
  const body = records.slice(1);
  if (body.length > MAX_ROWS) throw new BadRequestError(`At most ${MAX_ROWS} rows can be imported at once`);
  const rows = body.map((r) => Object.fromEntries(columns.map((c, i) => [c, clean(r[i] ?? '')])));
  return { columns, rows };
}

async function readFile(file) {
  if (!file || !file.buffer) throw new BadRequestError('Upload an .xlsx or .csv file');
  const name = (file.originalname || '').toLowerCase();
  if (name.endsWith('.xlsx')) return readXlsx(file.buffer);
  if (name.endsWith('.csv')) return readCsv(file.buffer);
  throw new BadRequestError('Only .xlsx and .csv files are supported');
}

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

function suggestMapping(columns) {
  const mapping = {};
  const used = new Set();
  for (const field of FIELDS) {
    const options = SYNONYMS[field].map(norm);
    const hit = columns.find((c) => !used.has(c) && options.includes(norm(c)))
      || columns.find((c) => !used.has(c) && options.some((o) => o.length > 3 && norm(c).includes(o)));
    if (hit) { mapping[field] = hit; used.add(hit); }
  }
  return mapping;
}

async function preview(file) {
  const { columns, rows } = await readFile(file);
  return { columns, rowCount: rows.length, sampleRows: rows.slice(0, 5), suggestedMapping: suggestMapping(columns) };
}

function validateMapping(mapping, columns) {
  if (!mapping || typeof mapping !== 'object') throw new BadRequestError('mapping is required');
  for (const [field, col] of Object.entries(mapping)) {
    if (!FIELDS.includes(field)) throw new BadRequestError(`Unknown field: ${field}`);
    if (col && !columns.includes(col)) throw new BadRequestError(`Column not found: ${col}`);
  }
  if (!mapping.title || !mapping.court) throw new BadRequestError('Map at least the title and court columns');
}

function rowToMatter(row, mapping, today) {
  const get = (f) => {
    const v = mapping[f] ? row[mapping[f]] : '';
    return v instanceof Date ? v : String(v ?? '').trim();
  };
  const errors = [];
  const title = get('title');
  const court = get('court');
  if (!title) errors.push('title is empty');
  if (!court) errors.push('court is empty');
  const cnr = normaliseCnr(get('cnr'));
  if (cnr && !CNR.test(cnr)) errors.push('CNR is not 4 letters + 12 digits');
  let nextDate = null;
  const rawDate = get('nextDate');
  if (rawDate) {
    nextDate = parseLooseDate(rawDate);
    if (!nextDate) errors.push('next date is not a valid date (use DD/MM/YYYY)');
    else if (nextDate < today) errors.push('next date is in the past');
    else if (nextDate > addDays(today, 730)) errors.push('next date is more than 2 years away');
  }
  const text = (f) => (get(f) instanceof Date ? '' : get(f)) || null;
  return {
    errors,
    matter: { title: text('title'), court: text('court'), clientName: text('clientName'), clientPhone: text('clientPhone'), caseNumber: text('caseNumber'), cnr },
    nextDate,
    purpose: text('purpose'),
  };
}

// Creates every valid row in one transaction; rows with problems are skipped
// and reported with their spreadsheet row number.
async function commit(ownerId, file, mapping, { today = todayIST() } = {}) {
  const { columns, rows } = await readFile(file);
  validateMapping(mapping, columns);

  const existing = new Set((await prisma.matter.findMany({ where: { ownerId, cnr: { not: null } }, select: { cnr: true } })).map((m) => m.cnr));
  const seen = new Set();
  const errors = [];
  const valid = [];
  rows.forEach((row, i) => {
    const r = rowToMatter(row, mapping, today);
    if (r.matter.cnr) {
      if (existing.has(r.matter.cnr)) r.errors.push('you already have a matter with this CNR');
      else if (seen.has(r.matter.cnr)) r.errors.push('this CNR appears twice in the file');
      seen.add(r.matter.cnr);
    }
    if (r.errors.length) errors.push({ row: i + 2, errors: r.errors });
    else valid.push(r);
  });

  await prisma.$transaction(async (tx) => {
    for (const r of valid) {
      await tx.matter.create({
        data: {
          ...r.matter,
          ownerId,
          stage: r.purpose,
          ...(r.nextDate ? { hearings: { create: { ownerId, date: toDbDate(r.nextDate), purpose: r.purpose, source: 'IMPORT' } } } : {}),
        },
      });
    }
  }, { timeout: 60000 });

  return { created: valid.length, skipped: errors.length, errors };
}

module.exports = { preview, commit, suggestMapping, cellValue, readCsv, readXlsx, rowToMatter, MAX_ROWS };

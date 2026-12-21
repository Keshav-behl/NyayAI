jest.mock('../utils/prisma', () => ({ prisma: {} }));
const ExcelJS = require('exceljs');
const { readCsv, readXlsx, suggestMapping, cellValue, rowToMatter, preview } = require('../services/matters/importer');

describe('import parsing', () => {
  it('reads CSV with a BOM and suggests a mapping', () => {
    const { columns, rows } = readCsv(Buffer.from('\uFEFFCase Title,Court,CNR No,NDOH,Purpose,Mobile\nA v B,JMIC Karnal,HRKR010012342024,05/02/2027,Evidence,98765 43210\n'));
    expect(columns).toEqual(['Case Title', 'Court', 'CNR No', 'NDOH', 'Purpose', 'Mobile']);
    expect(rows[0].Court).toBe('JMIC Karnal');
    expect(suggestMapping(columns)).toEqual({
      title: 'Case Title', clientPhone: 'Mobile', court: 'Court', cnr: 'CNR No', nextDate: 'NDOH', purpose: 'Purpose',
    });
  });

  it('rejects more than 2,000 rows', () => {
    const csv = `Title,Court\n${'a,b\n'.repeat(2001)}`;
    expect(() => readCsv(Buffer.from(csv))).toThrow(/2000/);
  });

  it('keeps formulas as text and never evaluates them', () => {
    expect(cellValue({ formula: 'HYPERLINK("http://evil","click")', result: 'click' })).toBe('=HYPERLINK("http://evil","click")');
    expect(cellValue({ richText: [{ text: 'A ' }, { text: 'v B' }] })).toBe('A v B');
    expect(cellValue({ text: 'link', hyperlink: 'http://x' })).toBe('link');
  });

  it('reads an .xlsx built with exceljs, including date cells', async () => {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Diary');
    ws.addRow(['Title', 'Court', 'Next Date']);
    ws.addRow(['A v B', 'JMIC Karnal', new Date(Date.UTC(2027, 1, 5))]);
    ws.addRow(['C v D', { formula: 'HYPERLINK("x","y")', result: 'y' }, '06/02/2027']);
    const buf = await wb.xlsx.writeBuffer();
    const { columns, rows } = await readXlsx(Buffer.from(buf));
    expect(columns).toEqual(['Title', 'Court', 'Next Date']);
    expect(rows).toHaveLength(2);
    expect(rows[1].Court).toBe('=HYPERLINK("x","y")');
    const res = await preview({ buffer: Buffer.from(buf), originalname: 'diary.XLSX' });
    expect(res.rowCount).toBe(2);
    expect(res.suggestedMapping).toMatchObject({ title: 'Title', court: 'Court', nextDate: 'Next Date' });
  });

  it('refuses other file types', async () => {
    await expect(preview({ buffer: Buffer.from('x'), originalname: 'diary.xls' })).rejects.toThrow(/xlsx and \.csv/);
  });

  describe('row validation', () => {
    const mapping = { title: 'T', court: 'C', cnr: 'N', nextDate: 'D' };
    const today = '2027-01-10';
    it('accepts a good row', () => {
      const r = rowToMatter({ T: 'A v B', C: 'JMIC', N: 'hrkr 010012342024', D: '05/02/2027' }, mapping, today);
      expect(r.errors).toEqual([]);
      expect(r.matter.cnr).toBe('HRKR010012342024');
      expect(r.nextDate).toBe('2027-02-05');
    });
    it('reports every problem in a bad row', () => {
      const r = rowToMatter({ T: '', C: '', N: 'BAD', D: '01/01/2027' }, mapping, today);
      expect(r.errors).toEqual(['title is empty', 'court is empty', 'CNR is not 4 letters + 12 digits', 'next date is in the past']);
    });
  });
});

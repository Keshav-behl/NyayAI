const t = require('../lib/time');

describe('IST date helpers', () => {
  it('uses the Indian date, not UTC', () => {
    // 20:00 UTC on 21 Dec is 01:30 IST on 22 Dec.
    expect(t.todayIST(new Date('2026-12-21T20:00:00Z'))).toBe('2026-12-22');
    expect(t.todayIST(new Date('2026-12-21T18:00:00Z'))).toBe('2026-12-21');
  });

  it('adds days across months and leap years', () => {
    expect(t.addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(t.addDays('2028-02-28', 1)).toBe('2028-02-29');
  });

  it('validates real calendar dates', () => {
    expect(t.isValidYmd('2027-02-29')).toBe(false);
    expect(t.isValidYmd('2028-02-29')).toBe(true);
    expect(t.isValidYmd('22-01-2027')).toBe(false);
  });

  it('formats as "22 Jan 2027"', () => {
    expect(t.formatDate('2027-01-22')).toBe('22 Jan 2027');
    expect(t.formatDate('2027-11-05')).toBe('5 Nov 2027');
  });

  it('round-trips through the database representation', () => {
    expect(t.fromDbDate(t.toDbDate('2027-01-22'))).toBe('2027-01-22');
  });

  it.each([
    ['05/02/2027', '2027-02-05'],
    ['5-2-27', '2027-02-05'],
    ['05.02.2027', '2027-02-05'],
    ['2027-02-05', '2027-02-05'],
    ['31/02/2027', null],
    ['02/31/2027', null],
    ['tomorrow', null],
  ])('parses %s day-first', (input, out) => {
    expect(t.parseLooseDate(input)).toBe(out);
  });

  it('reads Excel dates at UTC midnight', () => {
    expect(t.parseLooseDate(new Date(Date.UTC(2027, 1, 5)))).toBe('2027-02-05');
  });
});

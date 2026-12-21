const { buildShareText, whatsappUrl, share } = require('../services/matters/share');
const { normaliseIndianMobile } = require('../lib/phone');

const matter = { title: 'Sharma v. Sharma', court: 'Civil Judge (Jr. Div.), Karnal', clientPhone: '98765 43210' };
const hearing = { date: new Date('2027-01-22T00:00:00Z'), purpose: 'Evidence' };

describe('share text', () => {
  it('matches the agreed format', () => {
    expect(buildShareText(matter, hearing, 'Kabeer Behl'))
      .toBe('Sharma v. Sharma: next date 22 Jan 2027 before Civil Judge (Jr. Div.), Karnal. Purpose: Evidence. – Adv. Kabeer Behl');
  });

  it('leaves out a missing purpose or name', () => {
    expect(buildShareText(matter, { ...hearing, purpose: null }, null))
      .toBe('Sharma v. Sharma: next date 22 Jan 2027 before Civil Judge (Jr. Div.), Karnal.');
  });

  it('addresses the client when the phone is a valid Indian mobile', () => {
    const { whatsappUrl: url, text } = share(matter, hearing, 'X');
    expect(url).toBe(`https://wa.me/919876543210?text=${encodeURIComponent(text)}`);
  });

  it('falls back to a contact picker for missing or invalid numbers', () => {
    expect(whatsappUrl('hi', '12345')).toBe('https://wa.me/?text=hi');
    expect(whatsappUrl('hi', null)).toBe('https://wa.me/?text=hi');
  });

  it.each([
    ['+91 98765-43210', '919876543210'],
    ['09876543210', '919876543210'],
    ['919876543210', '919876543210'],
    ['5876543210', null],
    ['', null],
  ])('normalises %s', (input, out) => expect(normaliseIndianMobile(input)).toBe(out));
});

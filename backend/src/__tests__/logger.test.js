const logger = require('../utils/logger');

describe('log redaction', () => {
  it('redacts emails, Indian phone numbers and bearer tokens in strings', () => {
    const out = logger.scrub('login a.b@example.com from +91 98765 43210 with Bearer abc.def.ghi');
    expect(out).not.toContain('a.b@example.com');
    expect(out).not.toContain('98765');
    expect(out).not.toContain('abc.def.ghi');
  });

  it('redacts sensitive keys in objects', () => {
    const out = logger.scrub({ headers: { authorization: 'Bearer x', cookie: 'nyay_rt=1', 'set-cookie': ['a'] }, ok: 1 });
    expect(out.headers).toEqual({ authorization: '[REDACTED]', cookie: '[REDACTED]', 'set-cookie': '[REDACTED]' });
    expect(out.ok).toBe(1);
  });
});

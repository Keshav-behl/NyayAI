const tokens = require('../lib/tokens');

describe('refresh token hashing', () => {
  const OLD = process.env.REFRESH_TOKEN_PEPPER;
  afterEach(() => { process.env.REFRESH_TOKEN_PEPPER = OLD; });

  it('produces a stable sha256 hex digest that is not the token', () => {
    process.env.REFRESH_TOKEN_PEPPER = 'pepper-1';
    const t = tokens.newRefreshToken();
    const h = tokens.hashRefreshToken(t);
    expect(h).toMatch(/^[a-f0-9]{64}$/);
    expect(h).toBe(tokens.hashRefreshToken(t));
    expect(h).not.toContain(t);
  });

  it('depends on the pepper', () => {
    const t = tokens.newRefreshToken();
    process.env.REFRESH_TOKEN_PEPPER = 'pepper-1';
    const a = tokens.hashRefreshToken(t);
    process.env.REFRESH_TOKEN_PEPPER = 'pepper-2';
    expect(tokens.hashRefreshToken(t)).not.toBe(a);
  });

  it('generates long random tokens', () => {
    const a = tokens.newRefreshToken();
    expect(a.length).toBeGreaterThanOrEqual(43);
    expect(a).not.toBe(tokens.newRefreshToken());
  });

  it('refuses to run without a pepper in production', () => {
    const env = process.env.NODE_ENV;
    delete process.env.REFRESH_TOKEN_PEPPER;
    process.env.NODE_ENV = 'production';
    expect(() => tokens.hashRefreshToken('x')).toThrow(/REFRESH_TOKEN_PEPPER/);
    process.env.NODE_ENV = env;
  });

  it('cookie options are httpOnly, strict and scoped to the auth path', () => {
    const o = tokens.refreshCookieOptions();
    expect(o).toMatchObject({ httpOnly: true, sameSite: 'strict', path: '/api/v1/auth' });
  });

  it('SameSite=None always comes with Secure', () => {
    process.env.REFRESH_COOKIE_SAMESITE = 'none';
    expect(tokens.refreshCookieOptions()).toMatchObject({ sameSite: 'none', secure: true });
    delete process.env.REFRESH_COOKIE_SAMESITE;
  });

  it('access tokens carry the token version and default to 15 minutes', () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'unit-test-secret';
    const jwt = require('jsonwebtoken');
    const decoded = jwt.decode(tokens.signAccessToken({ id: 'u1', role: 'CLIENT', tokenVersion: 3 }));
    expect(decoded.tv).toBe(3);
    expect(decoded.exp - decoded.iat).toBe(15 * 60);
  });
});

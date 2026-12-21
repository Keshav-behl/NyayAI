const { validateEnv, assertEnv } = require('../config/env');

describe('environment validation', () => {
  const full = {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://user:supersecret@db:5432/x',
    JWT_SECRET: 'a',
    REFRESH_TOKEN_PEPPER: 'b',
    FRONTEND_URL: 'https://example.com',
  };

  it('passes when every production variable is set', () => {
    expect(validateEnv(full)).toEqual({ ok: true, missing: [] });
  });

  it('names the missing variables in production', () => {
    const { ok, missing } = validateEnv({ ...full, REFRESH_TOKEN_PEPPER: undefined, FRONTEND_URL: '  ' });
    expect(ok).toBe(false);
    expect(missing).toEqual(['FRONTEND_URL', 'REFRESH_TOKEN_PEPPER']);
  });

  it('only needs DATABASE_URL and JWT_SECRET outside production', () => {
    expect(validateEnv({ NODE_ENV: 'development', DATABASE_URL: 'x', JWT_SECRET: 'y' }).ok).toBe(true);
  });

  it('exits with code 1 and never prints a value', () => {
    const exit = jest.fn();
    const log = jest.fn();
    assertEnv({ ...full, JWT_SECRET: '' }, { exit, log });
    expect(exit).toHaveBeenCalledWith(1);
    const printed = log.mock.calls.flat().join(' ');
    expect(printed).toContain('JWT_SECRET');
    expect(printed).not.toContain('supersecret');
  });
});

const request = require('supertest');
const { describeDb, loadApp, createUser, refreshCookie, cookiePair, cleanup, PASSWORD } = require('./helpers');

describeDb('refresh tokens: cookie only, rotation and reuse detection', () => {
  let ctx; let user;
  const CSRF = { 'X-Requested-With': 'nyayai' };

  beforeAll(async () => {
    ctx = loadApp();
    user = await createUser(ctx.prisma, { label: 'rotation' });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [user]);
  });

  const login = () => request(ctx.app).post('/api/v1/auth/login').send({ email: user.email, password: PASSWORD });

  it('login sets an httpOnly, SameSite=Strict cookie on the auth path and no refresh token in JSON', async () => {
    const res = await login();
    expect(res.status).toBe(200);
    const cookie = refreshCookie(res);
    expect(cookie).toBeTruthy();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(Object.keys(res.body.data).sort()).toEqual(['accessToken', 'user']);
    expect(JSON.stringify(res.body)).not.toMatch(/refreshToken|tokenHash/);
  });

  it('stores only a hash of the refresh token', async () => {
    const res = await login();
    const raw = decodeURIComponent(cookiePair(refreshCookie(res)).split('=')[1]);
    const rows = await ctx.prisma.refreshToken.findMany({ where: { userId: user.id } });
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.tokenHash).not.toBe(raw);
    expect(rows.some((r) => r.tokenHash === ctx.tokens.hashRefreshToken(raw))).toBe(true);
  });

  it('refresh without X-Requested-With is refused with 403', async () => {
    const first = cookiePair(refreshCookie(await login()));
    const res = await request(ctx.app).post('/api/v1/auth/refresh').set('Cookie', first);
    expect(res.status).toBe(403);
  });

  it('refresh rotates; reusing the old cookie is 401 and revokes the newest token too', async () => {
    const first = cookiePair(refreshCookie(await login()));

    const rotated = await request(ctx.app).post('/api/v1/auth/refresh').set(CSRF).set('Cookie', first);
    expect(rotated.status).toBe(200);
    expect(rotated.body.data.accessToken).toBeTruthy();
    const second = cookiePair(refreshCookie(rotated));
    expect(second).toBeTruthy();
    expect(second).not.toBe(first);

    const reuse = await request(ctx.app).post('/api/v1/auth/refresh').set(CSRF).set('Cookie', first);
    expect(reuse.status).toBe(401);

    const newest = await request(ctx.app).post('/api/v1/auth/refresh').set(CSRF).set('Cookie', second);
    expect(newest.status).toBe(401);
  });

  it('logout revokes the family and clears the cookie', async () => {
    const cookie = cookiePair(refreshCookie(await login()));
    const out = await request(ctx.app).post('/api/v1/auth/logout').set(CSRF).set('Cookie', cookie);
    expect(out.status).toBe(200);
    expect(refreshCookie(out)).toMatch(/nyay_rt=;/);

    const after = await request(ctx.app).post('/api/v1/auth/refresh').set(CSRF).set('Cookie', cookie);
    expect(after.status).toBe(401);
  });
});

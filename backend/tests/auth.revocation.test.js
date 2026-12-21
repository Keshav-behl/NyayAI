const request = require('supertest');
const { describeDb, loadApp, createUser, bearer, cleanup } = require('./helpers');

describeDb('access tokens stop working when a user is deactivated or revoked', () => {
  let ctx; let user; let admin;

  beforeAll(async () => {
    ctx = loadApp({ AUTH_USER_CACHE_MS: '0' });
    user = await createUser(ctx.prisma, { label: 'revoke' });
    admin = await createUser(ctx.prisma, { label: 'admin', role: 'SUPER_ADMIN' });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [user, admin]);
  });

  const me = (token) => request(ctx.app).get('/api/v1/auth/me').set('Authorization', token);

  it('a valid token works', async () => {
    expect((await me(bearer(ctx.tokens, user))).status).toBe(200);
  });

  it('bumping tokenVersion invalidates existing tokens', async () => {
    const token = bearer(ctx.tokens, user);
    await ctx.prisma.user.update({ where: { id: user.id }, data: { tokenVersion: { increment: 1 } } });
    expect((await me(token)).status).toBe(401);
    user = await ctx.prisma.user.findUnique({ where: { id: user.id }, select: { id: true, email: true, role: true, tokenVersion: true } });
    expect((await me(bearer(ctx.tokens, user))).status).toBe(200);
  });

  it('the admin deactivate action signs the user out', async () => {
    const token = bearer(ctx.tokens, user);
    const res = await request(ctx.app).patch(`/api/v1/admin/users/${user.id}/deactivate`)
      .set('Authorization', bearer(ctx.tokens, admin));
    expect(res.status).toBe(200);
    expect((await me(token)).status).toBe(401);
  });

  it('a deactivated user is refused even with a token at the current version', async () => {
    const current = await ctx.prisma.user.findUnique({ where: { id: user.id }, select: { id: true, role: true, tokenVersion: true, isActive: true } });
    expect(current.isActive).toBe(false);
    expect((await me(bearer(ctx.tokens, current))).status).toBe(401);
  });

  it('non-admins cannot deactivate anyone', async () => {
    const other = await createUser(ctx.prisma, { label: 'other' });
    const res = await request(ctx.app).patch(`/api/v1/admin/users/${admin.id}/deactivate`)
      .set('Authorization', bearer(ctx.tokens, other));
    expect(res.status).toBe(403);
    await ctx.prisma.user.delete({ where: { id: other.id } });
  });
});

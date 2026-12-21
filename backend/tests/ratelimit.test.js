const request = require('supertest');
const { describeDb, loadApp, createUser, bearer, cleanup } = require('./helpers');

describeDb('rate limits behind the proxy', () => {
  let ctx; let A; let B;
  const SHARED_IP = '198.51.100.7';

  beforeAll(async () => {
    ctx = loadApp({ API_RATE_LIMIT_MAX: '5', AUTH_RATE_LIMIT_MAX: '2' });
    A = await createUser(ctx.prisma, { label: 'rl-a' });
    B = await createUser(ctx.prisma, { label: 'rl-b' });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [A, B]);
  });

  const list = (user) => request(ctx.app).get('/api/v1/chat/conversations')
    .set('X-Forwarded-For', SHARED_IP).set('Authorization', bearer(ctx.tokens, user));

  it('two users behind the same IP have separate API buckets', async () => {
    for (let i = 0; i < 5; i += 1) expect((await list(A)).status).toBe(200);
    expect((await list(A)).status).toBe(429);
    expect((await list(B)).status).toBe(200);
  });

  it('login is limited per IP', async () => {
    const attempt = (ip) => request(ctx.app).post('/api/v1/auth/login').set('X-Forwarded-For', ip)
      .send({ email: 'nobody@test.nyayai.local', password: 'wrong-password' });
    expect((await attempt('203.0.113.50')).status).toBe(401);
    expect((await attempt('203.0.113.50')).status).toBe(401);
    expect((await attempt('203.0.113.50')).status).toBe(429);
    // a different client IP is unaffected
    expect((await attempt('203.0.113.51')).status).toBe(401);
  });
});

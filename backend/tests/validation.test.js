const request = require('supertest');
const { describeDb, loadApp, createUser, bearer, cleanup } = require('./helpers');

describeDb('non-UUID ids are rejected with 400', () => {
  let ctx; let user; let admin;

  beforeAll(async () => {
    ctx = loadApp({ FEATURE_MARKETPLACE: 'true', FEATURE_ORGS: 'true' });
    user = await createUser(ctx.prisma, { label: 'valid' });
    admin = await createUser(ctx.prisma, { label: 'valid-admin', role: 'SUPER_ADMIN' });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [user, admin]);
  });

  const BAD = 'not-a-uuid';
  const routes = [
    ['get', `/api/v1/chat/history/${BAD}`, 'user'],
    ['get', `/api/v1/documents/${BAD}/analyses`, 'user'],
    ['post', `/api/v1/documents/${BAD}/analyze`, 'user', { analysisType: 'DOCUMENT_SUMMARY' }],
    ['delete', `/api/v1/documents/${BAD}`, 'user'],
    ['get', `/api/v1/lawyers/${BAD}`, null],
    ['patch', `/api/v1/consultations/${BAD}/status`, 'user', { status: 'CANCELLED' }],
    ['get', `/api/v1/organizations/${BAD}`, 'user'],
    ['put', `/api/v1/organizations/${BAD}`, 'user', { name: 'Chambers' }],
    ['post', `/api/v1/organizations/${BAD}/regenerate-key`, 'user'],
    ['patch', `/api/v1/admin/users/${BAD}/deactivate`, 'admin'],
  ];

  // Pad every row to four values: a three-value row would make Jest pass
  // its done callback as the fourth argument.
  it.each(routes.map((r) => [r[0], r[1], r[2], r[3] || null]))('%s %s → 400', async (method, path, who, body) => {
    let req = request(ctx.app)[method](path);
    if (who) req = req.set('Authorization', bearer(ctx.tokens, who === 'admin' ? admin : user));
    const res = await (body ? req.send(body) : req);
    expect(res.status).toBe(400);
  });

  it('rejects chat messages over 4,000 characters', async () => {
    const res = await request(ctx.app).post('/api/v1/chat/stream')
      .set('Authorization', bearer(ctx.tokens, user))
      .send({ query: 'x'.repeat(4001) });
    expect(res.status).toBe(400);
  });
});

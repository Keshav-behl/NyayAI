const request = require('supertest');
const { describeDb, loadApp, createUser, bearer, cleanup } = require('./helpers');

describeDb('feature flags: unfinished areas are not mounted by default', () => {
  let ctx; let user;

  beforeAll(async () => {
    ctx = loadApp({ FEATURE_MARKETPLACE: 'false', FEATURE_ORGS: 'false' });
    user = await createUser(ctx.prisma, { label: 'flags' });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [user]);
  });

  it.each(['/api/v1/lawyers', '/api/v1/consultations', '/api/v1/organizations/mine'])('%s returns 404', async (path) => {
    const res = await request(ctx.app).get(path).set('Authorization', bearer(ctx.tokens, user));
    expect(res.status).toBe(404);
  });
});

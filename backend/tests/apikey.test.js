const request = require('supertest');
const { describeDb, loadApp } = require('./helpers');

describeDb('organization API keys are disabled', () => {
  let ctx;
  beforeAll(() => { ctx = loadApp(); });
  afterAll(async () => { ctx.restoreEnv(); await ctx.prisma.$disconnect(); });

  it('a nyay_ key is rejected like any invalid token', async () => {
    const res = await request(ctx.app).get('/api/v1/auth/me').set('Authorization', 'Bearer nyay_anything');
    expect(res.status).toBe(401);
  });
});

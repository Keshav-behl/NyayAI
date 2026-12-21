const request = require('supertest');
const crypto = require('crypto');
const { describeDb, loadApp, createUser, cleanup } = require('./helpers');

describeDb('public lawyer data never includes contact details', () => {
  let ctx; let lawyer; let profile;

  beforeAll(async () => {
    ctx = loadApp({ FEATURE_MARKETPLACE: 'true' });
    lawyer = await createUser(ctx.prisma, { label: 'lawyer', role: 'LAWYER' });
    profile = await ctx.prisma.lawyerProfile.create({
      data: {
        userId: lawyer.id,
        fullName: 'Test Advocate',
        barCouncilNumber: `P/${crypto.randomBytes(4).toString('hex')}`,
        enrollmentState: 'Punjab',
        specializations: ['Criminal'],
        languages: ['Hindi'],
        city: 'Karnal',
        state: 'Haryana',
        consultationFee: 500,
        isVerified: true,
      },
    });
    await ctx.prisma.clientProfile.create({ data: { userId: lawyer.id, fullName: 'Test Advocate', phone: '9876543210' } });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [lawyer]);
  });

  it('list and detail responses contain no email or phone', async () => {
    const list = await request(ctx.app).get('/api/v1/lawyers?city=Karnal');
    expect(list.status).toBe(200);
    const detail = await request(ctx.app).get(`/api/v1/lawyers/${profile.id}`);
    expect(detail.status).toBe(200);
    for (const res of [list, detail]) {
      const body = JSON.stringify(res.body);
      expect(body).not.toContain(lawyer.email);
      expect(body).not.toContain('9876543210');
      expect(body).not.toMatch(/"email"|"phone"/);
    }
  });
});

const request = require('supertest');
const { describeDb, loadApp, createUser, bearer, cleanup } = require('./helpers');

describeDb('matters and hearings', () => {
  let ctx; let A; let B; let time;
  const as = (u) => ({ Authorization: bearer(ctx.tokens, u) });

  beforeAll(async () => {
    ctx = loadApp();
    time = require('../src/lib/time');
    A = await createUser(ctx.prisma, { label: 'matters-a', role: 'LAWYER' });
    B = await createUser(ctx.prisma, { label: 'matters-b', role: 'LAWYER' });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [A, B]);
  });

  it('runs the daily flow: add matter → hearing tomorrow → next date → moves', async () => {
    const tomorrow = time.addDays(time.todayIST(), 1);
    const created = await request(ctx.app).post('/api/v1/matters').set(as(A))
      .send({ title: 'Sharma v. Sharma', court: 'JMIC Karnal', clientPhone: '9876543210', cnr: 'hrkr010012342024' });
    expect(created.status).toBe(201);
    const matter = created.body.data.matter;
    expect(matter.cnr).toBe('HRKR010012342024');

    const h = await request(ctx.app).post(`/api/v1/matters/${matter.id}/hearings`).set(as(A))
      .send({ date: tomorrow, purpose: 'Evidence' });
    expect(h.status).toBe(201);
    expect(h.body.data.hearing.date).toBe(tomorrow);

    const board = await request(ctx.app).get('/api/v1/hearings').set(as(A));
    expect(board.status).toBe(200);
    expect(board.body.data.hearings.map((x) => x.id)).toContain(h.body.data.hearing.id);
    expect(board.body.data.hearings[0].matter.title).toBe('Sharma v. Sharma');

    const nextDate = time.addDays(tomorrow, 30);
    const next = await request(ctx.app).post(`/api/v1/hearings/${h.body.data.hearing.id}/next`).set(as(A))
      .send({ outcome: 'Adjourned', nextDate, purpose: 'Arguments' });
    expect(next.status).toBe(200);
    expect(next.body.data.next.date).toBe(nextDate);

    // Retrying the same request does not create a duplicate.
    await request(ctx.app).post(`/api/v1/hearings/${h.body.data.hearing.id}/next`).set(as(A))
      .send({ outcome: 'Adjourned', nextDate, purpose: 'Arguments' });
    expect(await ctx.prisma.hearing.count({ where: { matterId: matter.id } })).toBe(2);

    const shareRes = await request(ctx.app).get(`/api/v1/hearings/${next.body.data.next.id}/share`).set(as(A));
    expect(shareRes.status).toBe(200);
    expect(shareRes.body.data.whatsappUrl).toMatch(/^https:\/\/wa\.me\/919876543210\?text=/);
    expect(shareRes.body.data.text).toContain('Purpose: Arguments.');

    const dup = await request(ctx.app).post('/api/v1/matters').set(as(A))
      .send({ title: 'Other', court: 'JMIC Karnal', cnr: 'HRKR010012342024' });
    expect(dup.status).toBe(409);
  });

  it('user B cannot see or change user A\'s matters and hearings', async () => {
    const m = await ctx.prisma.matter.create({ data: { ownerId: A.id, title: 'Private of A', court: 'CJ Karnal' } });
    const h = await ctx.prisma.hearing.create({
      data: { matterId: m.id, ownerId: A.id, date: time.toDbDate(time.addDays(time.todayIST(), 2)) },
    });
    const tryAll = [
      request(ctx.app).get(`/api/v1/matters/${m.id}`).set(as(B)),
      request(ctx.app).patch(`/api/v1/matters/${m.id}`).set(as(B)).send({ title: 'hijacked' }),
      request(ctx.app).delete(`/api/v1/matters/${m.id}`).set(as(B)),
      request(ctx.app).post(`/api/v1/matters/${m.id}/hearings`).set(as(B)).send({ date: time.todayIST() }),
      request(ctx.app).patch(`/api/v1/hearings/${h.id}`).set(as(B)).send({ purpose: 'x' }),
      request(ctx.app).delete(`/api/v1/hearings/${h.id}`).set(as(B)),
      request(ctx.app).post(`/api/v1/hearings/${h.id}/next`).set(as(B)).send({ outcome: 'Disposed' }),
      request(ctx.app).get(`/api/v1/hearings/${h.id}/share`).set(as(B)),
    ];
    for (const res of await Promise.all(tryAll)) expect(res.status).toBe(404);

    const list = await request(ctx.app).get('/api/v1/matters').set(as(B));
    expect(list.body.data.matters.map((x) => x.id)).not.toContain(m.id);
    const board = await request(ctx.app).get('/api/v1/hearings').set(as(B));
    expect(board.body.data.hearings.map((x) => x.id)).not.toContain(h.id);

    const still = await ctx.prisma.matter.findUnique({ where: { id: m.id } });
    expect(still.title).toBe('Private of A');
    expect(still.status).toBe('ACTIVE');
  });

  it('rejects past next dates', async () => {
    const m = await ctx.prisma.matter.create({ data: { ownerId: A.id, title: 'Past', court: 'CJ' } });
    const h = await ctx.prisma.hearing.create({ data: { matterId: m.id, ownerId: A.id, date: time.toDbDate(time.todayIST()) } });
    const res = await request(ctx.app).post(`/api/v1/hearings/${h.id}/next`).set(as(A))
      .send({ outcome: 'Adjourned', nextDate: time.addDays(time.todayIST(), -1) });
    expect(res.status).toBe(400);
  });

  it('imports a CSV for the signed-in user only and reports bad rows', async () => {
    const future = time.addDays(time.todayIST(), 10).split('-').reverse().join('/');
    const csv = `Case Title,Court,NDOH,Purpose\nImported A,JMIC Karnal,${future},Evidence\n,No title court,${future},x\nBad date,JMIC,32/13/2027,x\n`;
    const preview = await request(ctx.app).post('/api/v1/matters/import/preview').set(as(A))
      .attach('file', Buffer.from(csv), 'diary.csv');
    expect(preview.status).toBe(200);
    expect(preview.body.data.suggestedMapping).toMatchObject({ title: 'Case Title', court: 'Court', nextDate: 'NDOH' });

    const commit = await request(ctx.app).post('/api/v1/matters/import/commit').set(as(A))
      .field('mapping', JSON.stringify(preview.body.data.suggestedMapping))
      .attach('file', Buffer.from(csv), 'diary.csv');
    expect(commit.status).toBe(200);
    expect(commit.body.data).toMatchObject({ created: 1, skipped: 2 });
    expect(commit.body.data.errors.map((e) => e.row)).toEqual([3, 4]);

    const imported = await ctx.prisma.matter.findFirst({ where: { title: 'Imported A' }, include: { hearings: true } });
    expect(imported.ownerId).toBe(A.id);
    expect(imported.hearings[0].source).toBe('IMPORT');
  });

  it('rejects a 2,001-row file and files over 2 MB', async () => {
    const big = `Title,Court\n${'a,b\n'.repeat(2001)}`;
    const tooMany = await request(ctx.app).post('/api/v1/matters/import/preview').set(as(A))
      .attach('file', Buffer.from(big), 'big.csv');
    expect(tooMany.status).toBe(400);
    const huge = await request(ctx.app).post('/api/v1/matters/import/preview').set(as(A))
      .attach('file', Buffer.alloc(2 * 1024 * 1024 + 10, 'a'), 'huge.csv');
    expect(huge.status).toBe(400);
  });
});

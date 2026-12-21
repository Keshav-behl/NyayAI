const request = require('supertest');
const { describeDb, loadApp, createUser, bearer, cleanup } = require('./helpers');

describeDb('ownership: users cannot reach each other\'s data', () => {
  let ctx; let A; let B; let convA; let docA;

  beforeAll(async () => {
    ctx = loadApp();
    A = await createUser(ctx.prisma, { label: 'owner-a' });
    B = await createUser(ctx.prisma, { label: 'owner-b' });
    convA = await ctx.prisma.conversation.create({ data: { userId: A.id, title: 'A private matter' } });
    await ctx.prisma.chatMessage.create({ data: { conversationId: convA.id, role: 'USER', content: 'secret of A' } });
    docA = await ctx.prisma.document.create({
      data: { userId: A.id, title: 'A deed', category: 'DEED', status: 'UPLOADED' },
    });
  });

  afterAll(async () => {
    ctx.restoreEnv();
    await cleanup(ctx.prisma, [A, B]);
  });

  const asB = () => ({ Authorization: bearer(ctx.tokens, B) });

  it('B cannot append to A\'s conversation through the chat stream', async () => {
    const res = await request(ctx.app).post('/api/v1/chat/stream').set(asB())
      .send({ query: 'append this to A please', conversationId: convA.id });
    expect(res.status).toBe(404);
    const count = await ctx.prisma.chatMessage.count({ where: { conversationId: convA.id } });
    expect(count).toBe(1);
  });

  it('B gets 404 reading A\'s conversation history', async () => {
    const res = await request(ctx.app).get(`/api/v1/chat/history/${convA.id}`).set(asB());
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain('secret of A');
  });

  it('A\'s conversations never appear in B\'s list', async () => {
    const res = await request(ctx.app).get('/api/v1/chat/conversations').set(asB());
    expect(res.status).toBe(200);
    expect(res.body.data.conversations.map((c) => c.id)).not.toContain(convA.id);
  });

  it('A\'s documents never appear in B\'s list', async () => {
    const res = await request(ctx.app).get('/api/v1/documents').set(asB());
    expect(res.status).toBe(200);
    expect(res.body.data.documents.map((d) => d.id)).not.toContain(docA.id);
  });

  it('B gets 404 for A\'s document analyses, analyze and delete', async () => {
    const analyses = await request(ctx.app).get(`/api/v1/documents/${docA.id}/analyses`).set(asB());
    expect(analyses.status).toBe(404);

    const analyze = await request(ctx.app).post(`/api/v1/documents/${docA.id}/analyze`).set(asB())
      .send({ analysisType: 'DOCUMENT_SUMMARY' });
    expect(analyze.status).toBe(404);

    const del = await request(ctx.app).delete(`/api/v1/documents/${docA.id}`).set(asB());
    expect(del.status).toBe(404);

    const still = await ctx.prisma.document.findUnique({ where: { id: docA.id } });
    expect(still).not.toBeNull();
    expect(still.status).toBe('UPLOADED');
  });

  it('A can still read their own history', async () => {
    const res = await request(ctx.app).get(`/api/v1/chat/history/${convA.id}`)
      .set({ Authorization: bearer(ctx.tokens, A) });
    expect(res.status).toBe(200);
    expect(res.body.data.messages).toHaveLength(1);
  });
});

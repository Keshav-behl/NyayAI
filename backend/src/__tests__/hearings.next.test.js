jest.mock('../utils/prisma', () => ({ prisma: {} }));
const hearings = require('../services/matters/hearings');

function fakeDb({ current = { id: 'h1', matterId: 'm1' }, existing = null } = {}) {
  const tx = {
    hearing: {
      findFirst: jest.fn()
        .mockResolvedValueOnce(current)
        .mockResolvedValueOnce(existing),
      update: jest.fn(async ({ where, data }) => ({ id: where.id, ...data })),
      create: jest.fn(async ({ data }) => ({ id: 'h2', ...data })),
    },
    matter: { update: jest.fn(async () => ({})) },
  };
  return { tx, db: { $transaction: (fn) => fn(tx) } };
}

const today = '2027-01-10';

describe('hearings.next', () => {
  it('records the outcome and creates the next hearing in one transaction', async () => {
    const { tx, db } = fakeDb();
    const r = await hearings.next('u1', 'h1', { outcome: 'Adjourned', nextDate: '2027-02-05', purpose: 'Evidence' }, { db, today });
    expect(tx.hearing.findFirst.mock.calls[0][0].where).toEqual({ id: 'h1', ownerId: 'u1' });
    expect(tx.hearing.update.mock.calls[0][0].data.outcome).toBe('Adjourned');
    expect(tx.hearing.create).toHaveBeenCalledTimes(1);
    expect(tx.hearing.create.mock.calls[0][0].data).toMatchObject({ matterId: 'm1', ownerId: 'u1', purpose: 'Evidence' });
    expect(r.next.id).toBe('h2');
  });

  it('reuses an existing hearing on the same date instead of duplicating (retry-safe)', async () => {
    const { tx, db } = fakeDb({ existing: { id: 'h9', purpose: null, note: null } });
    await hearings.next('u1', 'h1', { outcome: 'Adjourned', nextDate: '2027-02-05' }, { db, today });
    expect(tx.hearing.create).not.toHaveBeenCalled();
  });

  it('marks the matter disposed and creates no next hearing', async () => {
    const { tx, db } = fakeDb();
    const r = await hearings.next('u1', 'h1', { outcome: 'Disposed' }, { db, today });
    expect(tx.matter.update).toHaveBeenCalledWith({ where: { id: 'm1' }, data: { status: 'DISPOSED' } });
    expect(tx.hearing.create).not.toHaveBeenCalled();
    expect(r.next).toBeNull();
  });

  it('returns 404 for another user\'s hearing', async () => {
    const { db } = fakeDb({ current: null });
    await expect(hearings.next('u2', 'h1', { outcome: 'Adjourned', nextDate: '2027-02-05' }, { db, today }))
      .rejects.toMatchObject({ status: 404 });
  });

  it.each([
    ['2027-01-09', /past/],
    ['2029-01-11', /2 years/],
    [undefined, /YYYY-MM-DD/],
  ])('rejects next date %s before touching the database', async (nextDate, msg) => {
    const { tx, db } = fakeDb();
    await expect(hearings.next('u1', 'h1', { outcome: 'Adjourned', nextDate }, { db, today })).rejects.toThrow(msg);
    expect(tx.hearing.findFirst).not.toHaveBeenCalled();
  });

  it('allows today as the next date', async () => {
    const { db } = fakeDb();
    await expect(hearings.next('u1', 'h1', { outcome: 'Adjourned', nextDate: today }, { db, today })).resolves.toBeTruthy();
  });
});

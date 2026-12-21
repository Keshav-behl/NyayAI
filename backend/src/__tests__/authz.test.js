const { assertOwner, NotFoundError } = require('../lib/authz');

describe('assertOwner', () => {
  it('returns the record for its owner', () => {
    const rec = { id: '1', userId: 'u1' };
    expect(assertOwner(rec, 'u1')).toBe(rec);
  });

  it.each([
    ['someone else', { id: '1', userId: 'u2' }, 'u1'],
    ['a missing record', null, 'u1'],
    ['no user', { id: '1', userId: 'u1' }, undefined],
  ])('throws a 404 for %s', (_, rec, userId) => {
    expect(() => assertOwner(rec, userId)).toThrow(NotFoundError);
    try { assertOwner(rec, userId); } catch (e) { expect(e.status).toBe(404); }
  });

  it('supports another owner field', () => {
    expect(assertOwner({ clientId: 'u1' }, 'u1', 'clientId')).toBeTruthy();
  });
});

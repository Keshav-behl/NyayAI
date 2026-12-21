const { prisma } = require('../../utils/prisma');
const { NotFoundError } = require('../../lib/authz');

const CNR = /^[A-Z]{4}\d{12}$/;
const FIELDS = ['title', 'clientName', 'clientPhone', 'court', 'caseType', 'caseNumber', 'cnr', 'stage', 'status', 'notes'];

class ConflictError extends Error {
  constructor(message) { super(message); this.status = 409; this.code = 'CONFLICT'; }
}
class BadRequestError extends Error {
  constructor(message) { super(message); this.status = 400; this.code = 'BAD_REQUEST'; }
}

const normaliseCnr = (cnr) => (cnr ? String(cnr).replace(/\s+/g, '').toUpperCase() : null);

function pick(input) {
  const data = {};
  for (const f of FIELDS) {
    if (input[f] !== undefined) data[f] = typeof input[f] === 'string' ? input[f].trim() || null : input[f];
  }
  if ('cnr' in data) {
    data.cnr = normaliseCnr(data.cnr);
    if (data.cnr && !CNR.test(data.cnr)) throw new BadRequestError('CNR must be 4 letters followed by 12 digits');
  }
  return data;
}

async function assertCnrFree(db, ownerId, cnr, exceptId) {
  if (!cnr) return;
  const clash = await db.matter.findFirst({ where: { ownerId, cnr, ...(exceptId ? { NOT: { id: exceptId } } : {}) }, select: { id: true } });
  if (clash) throw new ConflictError('You already have a matter with this CNR');
}

async function list(ownerId, { status, q, cursor, limit = 50 } = {}) {
  const take = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const where = { ownerId };
  if (status) where.status = status;
  if (q) {
    const contains = { contains: q, mode: 'insensitive' };
    where.OR = [{ title: contains }, { clientName: contains }, { court: contains }, { caseNumber: contains }, { cnr: contains }];
  }
  const rows = await prisma.matter.findMany({
    where,
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
    take: take + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  const hasMore = rows.length > take;
  const items = hasMore ? rows.slice(0, take) : rows;
  return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
}

async function get(ownerId, id) {
  const matter = await prisma.matter.findFirst({
    where: { id, ownerId },
    include: { hearings: { orderBy: { date: 'asc' } } },
  });
  if (!matter) throw new NotFoundError();
  return matter;
}

async function create(ownerId, input) {
  const data = pick(input);
  await assertCnrFree(prisma, ownerId, data.cnr);
  return prisma.matter.create({ data: { ...data, ownerId } });
}

async function update(ownerId, id, input) {
  const data = pick(input);
  const existing = await prisma.matter.findFirst({ where: { id, ownerId }, select: { id: true } });
  if (!existing) throw new NotFoundError();
  if (data.cnr) await assertCnrFree(prisma, ownerId, data.cnr, id);
  return prisma.matter.update({ where: { id }, data });
}

async function remove(ownerId, id) {
  const { count } = await prisma.matter.deleteMany({ where: { id, ownerId } });
  if (count !== 1) throw new NotFoundError();
}

module.exports = { list, get, create, update, remove, pick, normaliseCnr, CNR, ConflictError, BadRequestError };

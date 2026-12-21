const { prisma } = require('../../utils/prisma');
const { NotFoundError } = require('../../lib/authz');
const { todayIST, addDays, toDbDate, isValidYmd } = require('../../lib/time');
const { BadRequestError } = require('./matters');

const MAX_RANGE_DAYS = 92;
const MAX_AHEAD_DAYS = 730;

function checkFutureDate(ymd, today = todayIST()) {
  if (!isValidYmd(ymd)) throw new BadRequestError('Date must be YYYY-MM-DD');
  if (ymd < today) throw new BadRequestError('The next date cannot be in the past');
  if (ymd > addDays(today, MAX_AHEAD_DAYS)) throw new BadRequestError('The next date must be within 2 years');
}

const withMatter = { matter: { select: { id: true, title: true, court: true, caseNumber: true, status: true } } };

async function list(ownerId, { from, to } = {}) {
  const start = from || todayIST();
  const end = to || addDays(start, 7);
  if (!isValidYmd(start) || !isValidYmd(end)) throw new BadRequestError('from and to must be YYYY-MM-DD');
  if (end < start) throw new BadRequestError('to must not be before from');
  if (end > addDays(start, MAX_RANGE_DAYS)) throw new BadRequestError(`Range can be at most ${MAX_RANGE_DAYS} days`);
  return prisma.hearing.findMany({
    where: { ownerId, date: { gte: toDbDate(start), lte: toDbDate(end) }, matter: { status: { not: 'ARCHIVED' } } },
    include: withMatter,
    orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
  });
}

async function create(ownerId, matterId, { date, purpose, note }) {
  if (!isValidYmd(date)) throw new BadRequestError('Date must be YYYY-MM-DD');
  const matter = await prisma.matter.findFirst({ where: { id: matterId, ownerId }, select: { id: true } });
  if (!matter) throw new NotFoundError();
  return prisma.hearing.create({
    data: { matterId, ownerId, date: toDbDate(date), purpose: purpose || null, note: note || null },
    include: withMatter,
  });
}

async function update(ownerId, id, { date, purpose, outcome, note }) {
  const existing = await prisma.hearing.findFirst({ where: { id, ownerId }, select: { id: true } });
  if (!existing) throw new NotFoundError();
  const data = {};
  if (date !== undefined) {
    if (!isValidYmd(date)) throw new BadRequestError('Date must be YYYY-MM-DD');
    data.date = toDbDate(date);
  }
  if (purpose !== undefined) data.purpose = purpose || null;
  if (outcome !== undefined) data.outcome = outcome || null;
  if (note !== undefined) data.note = note || null;
  return prisma.hearing.update({ where: { id }, data, include: withMatter });
}

async function remove(ownerId, id) {
  const { count } = await prisma.hearing.deleteMany({ where: { id, ownerId } });
  if (count !== 1) throw new NotFoundError();
}

const isDisposed = (outcome) => String(outcome || '').trim().toLowerCase() === 'disposed';

// Records what happened at a hearing and the next date, in one transaction.
// Retrying the same request (e.g. after a dropped connection) does not create
// a second hearing on the same date.
async function next(ownerId, hearingId, { outcome, nextDate, purpose, note }, { db = prisma, today = todayIST() } = {}) {
  const disposed = isDisposed(outcome);
  if (!disposed) checkFutureDate(nextDate, today);

  return db.$transaction(async (tx) => {
    const current = await tx.hearing.findFirst({ where: { id: hearingId, ownerId }, select: { id: true, matterId: true } });
    if (!current) throw new NotFoundError();

    const updated = await tx.hearing.update({
      where: { id: current.id },
      data: { outcome: outcome || null, ...(note !== undefined && disposed ? { note: note || null } : {}) },
      include: withMatter,
    });

    if (disposed) {
      await tx.matter.update({ where: { id: current.matterId }, data: { status: 'DISPOSED' } });
      return { hearing: updated, next: null };
    }

    const existing = await tx.hearing.findFirst({
      where: { matterId: current.matterId, ownerId, date: toDbDate(nextDate) },
    });
    const nextHearing = existing
      ? await tx.hearing.update({
        where: { id: existing.id },
        data: { purpose: purpose || existing.purpose, note: note || existing.note },
        include: withMatter,
      })
      : await tx.hearing.create({
        data: { matterId: current.matterId, ownerId, date: toDbDate(nextDate), purpose: purpose || null, note: note || null },
        include: withMatter,
      });
    await tx.matter.update({ where: { id: current.matterId }, data: { stage: purpose || undefined } });
    return { hearing: updated, next: nextHearing };
  });
}

module.exports = { list, create, update, remove, next, checkFutureDate, isDisposed };

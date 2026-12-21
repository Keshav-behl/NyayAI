const matters = require('../services/matters/matters');
const hearings = require('../services/matters/hearings');
const importer = require('../services/matters/importer');
const { share } = require('../services/matters/share');
const { matterOut, hearingOut } = require('../services/matters/serialize');
const { prisma } = require('../utils/prisma');
const { NotFoundError } = require('../lib/authz');

// Thin controllers: every service call is scoped to req.user.id.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

exports.listMatters = wrap(async (req, res) => {
  const { items, nextCursor } = await matters.list(req.user.id, req.query);
  res.json({ success: true, data: { matters: items.map(matterOut), nextCursor } });
});

exports.createMatter = wrap(async (req, res) => {
  const matter = await matters.create(req.user.id, req.body);
  res.status(201).json({ success: true, data: { matter: matterOut(matter) } });
});

exports.getMatter = wrap(async (req, res) => {
  res.json({ success: true, data: { matter: matterOut(await matters.get(req.user.id, req.params.id)) } });
});

exports.updateMatter = wrap(async (req, res) => {
  res.json({ success: true, data: { matter: matterOut(await matters.update(req.user.id, req.params.id, req.body)) } });
});

exports.deleteMatter = wrap(async (req, res) => {
  await matters.remove(req.user.id, req.params.id);
  res.status(204).end();
});

exports.listHearings = wrap(async (req, res) => {
  const rows = await hearings.list(req.user.id, req.query);
  res.json({ success: true, data: { hearings: rows.map(hearingOut) } });
});

exports.createHearing = wrap(async (req, res) => {
  const h = await hearings.create(req.user.id, req.params.id, req.body);
  res.status(201).json({ success: true, data: { hearing: hearingOut(h) } });
});

exports.updateHearing = wrap(async (req, res) => {
  res.json({ success: true, data: { hearing: hearingOut(await hearings.update(req.user.id, req.params.id, req.body)) } });
});

exports.deleteHearing = wrap(async (req, res) => {
  await hearings.remove(req.user.id, req.params.id);
  res.status(204).end();
});

exports.nextDate = wrap(async (req, res) => {
  const result = await hearings.next(req.user.id, req.params.id, req.body);
  res.json({ success: true, data: { hearing: hearingOut(result.hearing), next: hearingOut(result.next) } });
});

exports.shareHearing = wrap(async (req, res) => {
  const hearing = await prisma.hearing.findFirst({
    where: { id: req.params.id, ownerId: req.user.id },
    include: { matter: true },
  });
  if (!hearing) throw new NotFoundError();
  const me = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { lawyerProfile: { select: { fullName: true } }, profile: { select: { fullName: true } } },
  });
  const name = me?.lawyerProfile?.fullName || me?.profile?.fullName || null;
  res.json({ success: true, data: share(hearing.matter, hearing, name) });
});

exports.importPreview = wrap(async (req, res) => {
  res.json({ success: true, data: await importer.preview(req.file) });
});

exports.importCommit = wrap(async (req, res) => {
  let mapping = req.body.mapping;
  if (typeof mapping === 'string') {
    try { mapping = JSON.parse(mapping); } catch { mapping = null; }
  }
  res.json({ success: true, data: await importer.commit(req.user.id, req.file, mapping) });
});

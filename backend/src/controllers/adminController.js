const { prisma } = require('../utils/prisma');

exports.getIngestionStatus = async (req, res, next) => {
  try {
    const acts = await prisma.ingestionStatus.findMany({
      orderBy: [{ namespace: 'asc' }, { shortTitle: 'asc' }],
    });

    const actsIngested = acts.filter((a) => a.stage === 'INGESTED').length;
    const sectionsIngested = acts.reduce((sum, a) => sum + a.sectionsIngested, 0);
    const sectionsTargetKnown = acts.every((a) => a.sectionsTarget != null);
    const sectionsTarget = sectionsTargetKnown
      ? acts.reduce((sum, a) => sum + (a.sectionsTarget || 0), 0)
      : null;

    res.json({
      success: true,
      data: {
        acts,
        summary: {
          actsTotal: acts.length,
          actsIngested,
          sectionsIngested,
          sectionsTarget,
          mvpReady: acts.length > 0 && actsIngested === acts.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const { invalidateUserCache } = require('../middleware/authenticate');

// Deactivation bumps tokenVersion (kills every access token) and revokes every
// refresh token, so the user is signed out on all devices at once.
exports.deactivateUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate yourself', error: { code: 'BAD_REQUEST', message: 'You cannot deactivate yourself' } });
    }
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: req.params.id },
        data: { isActive: false, tokenVersion: { increment: 1 } },
        select: { id: true, isActive: true },
      });
      await tx.refreshToken.updateMany({
        where: { userId: req.params.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await tx.auditLog.create({
        data: { userId: req.user.id, action: 'USER_DEACTIVATED', entity: 'User', entityId: req.params.id },
      });
      return updated;
    });
    invalidateUserCache(user.id);
    return res.json({ success: true, data: { user } });
  } catch (error) {
    return next(error);
  }
};

exports.activateUser = async (req, res, next) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: true },
      select: { id: true, isActive: true },
    });
    invalidateUserCache(user.id);
    return res.json({ success: true, data: { user } });
  } catch (error) {
    return next(error);
  }
};

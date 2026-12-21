const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { prisma } = require('../utils/prisma');
const logger = require('../utils/logger');
const {
  REFRESH_COOKIE,
  CSRF_HEADER,
  CSRF_VALUE,
  newRefreshToken,
  hashRefreshToken,
  refreshExpiry,
  signAccessToken,
  refreshCookieOptions,
  clearCookieOptions,
} = require('../lib/tokens');

// Only CLIENT and LAWYER are self-serve roles. ORG_ADMIN comes from
// organization membership and SUPER_ADMIN is created out of band
// (backend/prisma/createAdminUser.js).
const SELF_SERVE_ROLES = ['CLIENT', 'LAWYER'];

const fail = (res, status, code, message) =>
  res.status(status).json({ success: false, message, error: { code, message } });

// Creates a refresh token row and sets the cookie. The raw token is never stored
// and never returned in a response body.
async function issueRefreshToken(res, userId, familyId = uuidv4(), db = prisma) {
  const raw = newRefreshToken();
  const row = await db.refreshToken.create({
    data: { tokenHash: hashRefreshToken(raw), familyId, userId, expiresAt: refreshExpiry() },
  });
  res.cookie(REFRESH_COOKIE, raw, refreshCookieOptions());
  return row;
}

async function revokeFamily(familyId) {
  await prisma.refreshToken.updateMany({
    where: { familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

function requireCsrfHeader(req, res) {
  if (req.get(CSRF_HEADER) !== CSRF_VALUE) {
    fail(res, 403, 'CSRF', 'Missing X-Requested-With header');
    return false;
  }
  return true;
}

exports.register = async (req, res, next) => {
  try {
    const { email, password, role = 'CLIENT' } = req.body;
    if (!SELF_SERVE_ROLES.includes(role)) return fail(res, 400, 'INVALID_ROLE', 'Invalid role');

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return fail(res, 409, 'EMAIL_TAKEN', 'Email already registered');

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, role },
      select: { id: true, email: true, role: true, tokenVersion: true, createdAt: true },
    });

    await issueRefreshToken(res, user.id);
    logger.info(`New user registered: ${user.id} (${role})`);

    const { tokenVersion, ...safeUser } = user;
    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: { user: safeUser, accessToken: signAccessToken(user) },
    });
  } catch (error) {
    return next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, role: true, passwordHash: true, isActive: true, tokenVersion: true },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Invalid credentials');
    }
    if (!user.isActive) return fail(res, 403, 'ACCOUNT_DEACTIVATED', 'Account is deactivated');

    await issueRefreshToken(res, user.id);
    logger.info(`User logged in: ${user.id}`);

    const { passwordHash, tokenVersion, ...safeUser } = user;
    return res.json({
      success: true,
      message: 'Login successful',
      data: { user: safeUser, accessToken: signAccessToken(user) },
    });
  } catch (error) {
    return next(error);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    if (!requireCsrfHeader(req, res)) return undefined;

    const raw = req.cookies && req.cookies[REFRESH_COOKIE];
    if (!raw) return fail(res, 401, 'NO_REFRESH_TOKEN', 'Not signed in');

    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash: hashRefreshToken(raw) },
      include: { user: { select: { id: true, email: true, role: true, isActive: true, tokenVersion: true } } },
    });

    const reject = () => {
      res.clearCookie(REFRESH_COOKIE, clearCookieOptions());
      return fail(res, 401, 'INVALID_REFRESH_TOKEN', 'Invalid or expired session');
    };

    if (!stored) return reject();

    // A revoked token being presented again means it was stolen or replayed:
    // revoke every token in the family, including the newest one.
    if (stored.revokedAt) {
      await revokeFamily(stored.familyId);
      logger.warn(`Refresh token reuse detected for user ${stored.userId}; family revoked`);
      return reject();
    }
    if (stored.expiresAt < new Date() || !stored.user.isActive) {
      await revokeFamily(stored.familyId);
      return reject();
    }

    // Rotate. The conditional update makes two concurrent refreshes with the
    // same token count as reuse instead of both succeeding.
    const rotated = await prisma.$transaction(async (tx) => {
      const claimed = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      if (claimed.count !== 1) return null;
      const fresh = await issueRefreshToken(res, stored.userId, stored.familyId, tx);
      await tx.refreshToken.update({ where: { id: stored.id }, data: { replacedById: fresh.id } });
      return fresh;
    });

    if (!rotated) {
      await revokeFamily(stored.familyId);
      return reject();
    }

    const { tokenVersion, isActive, ...safeUser } = stored.user;
    return res.json({ success: true, data: { user: safeUser, accessToken: signAccessToken(stored.user) } });
  } catch (error) {
    return next(error);
  }
};

exports.logout = async (req, res, next) => {
  try {
    if (!requireCsrfHeader(req, res)) return undefined;
    const raw = req.cookies && req.cookies[REFRESH_COOKIE];
    if (raw) {
      const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashRefreshToken(raw) } });
      if (stored) await revokeFamily(stored.familyId);
    }
    res.clearCookie(REFRESH_COOKIE, clearCookieOptions());
    return res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    return next(error);
  }
};

exports.me = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        role: true,
        isVerified: true,
        isActive: true,
        createdAt: true,
        profile: true,
        lawyerProfile: true,
      },
    });
    return res.json({ success: true, data: { user } });
  } catch (error) {
    return next(error);
  }
};

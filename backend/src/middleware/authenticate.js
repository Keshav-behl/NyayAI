const jwt = require('jsonwebtoken');
const { prisma } = require('../utils/prisma');

// Short cache so every request doesn't hit the database. Deactivation calls
// invalidateUserCache, so it takes effect immediately on this instance.
const cache = new Map();
const cacheMs = () => {
  const v = parseInt(process.env.AUTH_USER_CACHE_MS, 10);
  return Number.isFinite(v) && v >= 0 ? v : 30000;
};

async function loadUser(id) {
  const ttl = cacheMs();
  const hit = cache.get(id);
  if (ttl > 0 && hit && hit.expires > Date.now()) return hit.user;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true, role: true, isActive: true, tokenVersion: true },
  });
  if (ttl > 0) cache.set(id, { user, expires: Date.now() + ttl });
  return user;
}

function invalidateUserCache(id) {
  if (id) cache.delete(id);
  else cache.clear();
}

const unauthorized = (res, message = 'Invalid or expired token') =>
  res.status(401).json({ success: false, message, error: { code: 'UNAUTHORIZED', message } });

async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return unauthorized(res, 'No token provided');

  let decoded;
  try {
    decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch (err) {
    return unauthorized(res);
  }
  if (!decoded || typeof decoded.userId !== 'string') return unauthorized(res);

  try {
    const user = await loadUser(decoded.userId);
    if (!user || !user.isActive || (user.tokenVersion || 0) !== (decoded.tv || 0)) {
      return unauthorized(res);
    }
    req.user = { id: user.id, role: user.role };
    return next();
  } catch (err) {
    return next(err);
  }
}

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    const message = 'Insufficient permissions';
    return res.status(403).json({ success: false, message, error: { code: 'FORBIDDEN', message } });
  }
  return next();
};

module.exports = { authenticate, authorize, invalidateUserCache };

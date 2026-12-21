const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const num = (name, fallback) => {
  const v = parseInt(process.env[name], 10);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

// IPv6 clients get one bucket per /64, since they usually control the whole block.
function ipKey(req) {
  const ip = req.ip || 'unknown';
  if (ip.includes(':') && !ip.startsWith('::ffff:')) {
    return `ip6:${ip.split(':').slice(0, 4).join(':')}`;
  }
  return `ip:${ip.replace(/^::ffff:/, '')}`;
}

// The limiter runs before authenticate, so read the user id from a valid
// access token here. Invalid or missing tokens fall back to the IP.
function userOrIpKey(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(header.slice(7), process.env.JWT_SECRET);
      if (decoded && decoded.userId) return `user:${decoded.userId}`;
    } catch (err) {
      // fall through to IP
    }
  }
  return ipKey(req);
}

const tooMany = {
  success: false,
  message: 'Too many requests, please try again later.',
  error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later.' },
};

function createAuthLimiter() {
  return rateLimit({
    windowMs: num('AUTH_RATE_LIMIT_WINDOW_MS', 60 * 1000),
    limit: num('AUTH_RATE_LIMIT_MAX', 10),
    keyGenerator: ipKey,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: tooMany,
  });
}

function createApiLimiter() {
  return rateLimit({
    windowMs: num('API_RATE_LIMIT_WINDOW_MS', 60 * 1000),
    limit: num('API_RATE_LIMIT_MAX', 120),
    keyGenerator: userOrIpKey,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: tooMany,
  });
}

module.exports = { createAuthLimiter, createApiLimiter, ipKey, userOrIpKey };

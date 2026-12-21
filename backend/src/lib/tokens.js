const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const REFRESH_COOKIE = 'nyay_rt';
const REFRESH_TTL_DAYS = 30;
const CSRF_HEADER = 'x-requested-with';
const CSRF_VALUE = 'nyayai';

function pepper() {
  const value = process.env.REFRESH_TOKEN_PEPPER;
  if (value) return value;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('REFRESH_TOKEN_PEPPER is not set');
  }
  return 'dev-only-refresh-pepper';
}

function newRefreshToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashRefreshToken(token) {
  return crypto.createHash('sha256').update(`${token}${pepper()}`).digest('hex');
}

function refreshExpiry(from = new Date()) {
  return new Date(from.getTime() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000);
}

function signAccessToken(user) {
  return jwt.sign(
    { userId: user.id, role: user.role, tv: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    // Deliberately not JWT_EXPIRES_IN: older configs set it to 7d.
    { expiresIn: process.env.ACCESS_TOKEN_TTL || '15m' },
  );
}

// Strict by default. While the site (vercel.app) and the API (onrender.com) are
// on different sites, browsers only send the cookie with SameSite=None, so
// production sets REFRESH_COOKIE_SAMESITE=none until both share one domain (P18).
// The X-Requested-With header plus the CORS allow-list still blocks CSRF.
function sameSite() {
  const v = String(process.env.REFRESH_COOKIE_SAMESITE || 'strict').toLowerCase();
  return ['strict', 'lax', 'none'].includes(v) ? v : 'strict';
}

function refreshCookieOptions() {
  const site = sameSite();
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || site === 'none',
    sameSite: site,
    path: '/api/v1/auth',
    maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  };
}

function clearCookieOptions() {
  const { maxAge, ...rest } = refreshCookieOptions();
  return rest;
}

module.exports = {
  REFRESH_COOKIE,
  CSRF_HEADER,
  CSRF_VALUE,
  newRefreshToken,
  hashRefreshToken,
  refreshExpiry,
  signAccessToken,
  refreshCookieOptions,
  clearCookieOptions,
};

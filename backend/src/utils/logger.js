const winston = require('winston');

const SENSITIVE_KEYS = new Set(['authorization', 'cookie', 'set-cookie', 'password', 'passwordhash', 'token', 'accesstoken', 'refreshtoken', 'apikey']);
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// Indian mobile numbers, with or without +91 / spaces / dashes.
const PHONE = /(?:\+?91[-\s]?)?\b[6-9]\d{4}[-\s]?\d{5}\b/g;
const BEARER = /Bearer\s+[A-Za-z0-9._~+/=-]+/g;

function scrubString(s) {
  return s.replace(BEARER, 'Bearer [REDACTED]').replace(EMAIL, '[EMAIL]').replace(PHONE, '[PHONE]');
}

function scrub(value, depth = 0) {
  if (typeof value === 'string') return scrubString(value);
  if (!value || typeof value !== 'object' || depth > 5) return value;
  if (Array.isArray(value)) return value.map((v) => scrub(v, depth + 1));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] = SENSITIVE_KEYS.has(k.toLowerCase()) ? '[REDACTED]' : scrub(v, depth + 1);
  }
  return out;
}

const redact = winston.format((info) => {
  for (const key of Object.keys(info)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) info[key] = '[REDACTED]';
    else info[key] = scrub(info[key]);
  }
  return info;
});

const transports = [new winston.transports.Console({ silent: process.env.NODE_ENV === 'test' && !process.env.LOG_IN_TESTS })];
if (process.env.NODE_ENV !== 'test') {
  transports.push(
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.errors({ stack: true }),
    redact(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    process.env.NODE_ENV === 'development'
      ? winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, stack }) => `${timestamp} [${level}]: ${stack || message}`),
      )
      : winston.format.json(),
  ),
  transports,
});

logger.scrub = scrub;
module.exports = logger;

const logger = require('../utils/logger');

const CODES = { 400: 'BAD_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT', 413: 'PAYLOAD_TOO_LARGE', 429: 'RATE_LIMITED' };

// Responses carry {error: {code, message}} (plus the older success/message
// fields the frontend still reads). Stacks are logged, never returned.
exports.errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let code = typeof err.code === 'string' && !/^P\d{4}$/.test(err.code) ? err.code : CODES[status];
  let message = err.expose || status < 500 ? err.message : 'Internal server error';

  if (err.code === 'P2002') { status = 409; code = 'CONFLICT'; message = 'Resource already exists'; }
  if (err.code === 'P2025') { status = 404; code = 'NOT_FOUND'; message = 'Not found'; }
  if (err.type === 'entity.parse.failed') { status = 400; code = 'BAD_JSON'; message = 'Malformed JSON'; }
  if (err.type === 'entity.too.large') { status = 413; code = 'PAYLOAD_TOO_LARGE'; message = 'Request too large'; }

  if (status >= 500) {
    logger.error({ message: err.message, stack: err.stack, url: req.originalUrl, method: req.method });
  }

  if (res.headersSent) return next(err);
  return res.status(status).json({
    success: false,
    message,
    error: { code: code || 'INTERNAL', message },
  });
};

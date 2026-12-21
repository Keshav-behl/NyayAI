const { validationResult } = require('express-validator');

exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const details = errors.array().map((e) => ({ field: e.path, message: e.msg }));
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: details,
      error: { code: 'VALIDATION_FAILED', message: 'Validation failed', details },
    });
  }
  return next();
};

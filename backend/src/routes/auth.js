const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/authenticate');
const { validate } = require('../middleware/validate');

// authLimiter is applied to login, register and refresh (per IP).
module.exports = function authRoutes(authLimiter) {
  const router = express.Router();

  router.post('/register', authLimiter, [
    body('email').isEmail().normalizeEmail().isLength({ max: 254 }),
    body('password').isLength({ min: 8, max: 128 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/),
    body('role').optional().isIn(['CLIENT', 'LAWYER']),
    validate,
  ], authController.register);

  router.post('/login', authLimiter, [
    body('email').isEmail().normalizeEmail().isLength({ max: 254 }),
    body('password').notEmpty().isLength({ max: 128 }),
    validate,
  ], authController.login);

  router.post('/refresh', authLimiter, authController.refresh);
  router.post('/logout', authController.logout);
  router.get('/me', authenticate, authController.me);

  return router;
};

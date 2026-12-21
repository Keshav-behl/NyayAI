const express = require('express');
const { query, param } = require('express-validator');
const { validate } = require('../middleware/validate');
const lawyerController = require('../controllers/lawyerController');

const router = express.Router();

// GET /api/v1/lawyers
router.get('/', [
  query('city').optional().isString().isLength({ max: 100 }),
  query('state').optional().isString().isLength({ max: 100 }),
  query('specialization').optional().isString().isLength({ max: 100 }),
  query('language').optional().isString().isLength({ max: 50 }),
  query('minFee').optional().isFloat({ min: 0 }),
  query('maxFee').optional().isFloat({ min: 0 }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  validate,
], lawyerController.listLawyers);

// GET /api/v1/lawyers/:id
router.get('/:id', [param('id').isUUID(), validate], lawyerController.getLawyer);

module.exports = router;
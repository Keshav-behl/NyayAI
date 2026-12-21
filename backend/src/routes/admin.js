const express = require('express');
const { param } = require('express-validator');
const { authenticate, authorize } = require('../middleware/authenticate');
const { validate } = require('../middleware/validate');
const adminController = require('../controllers/adminController');

const router = express.Router();
const adminOnly = [authenticate, authorize('SUPER_ADMIN')];
const userIdParam = [param('id').isUUID(), validate];

// GET /api/v1/admin/ingestion-status
router.get('/ingestion-status', adminOnly, adminController.getIngestionStatus);

// PATCH /api/v1/admin/users/:id/deactivate — signs the user out everywhere.
router.patch('/users/:id/deactivate', adminOnly, userIdParam, adminController.deactivateUser);

// PATCH /api/v1/admin/users/:id/activate
router.patch('/users/:id/activate', adminOnly, userIdParam, adminController.activateUser);

module.exports = router;

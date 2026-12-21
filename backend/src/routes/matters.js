const express = require('express');
const multer = require('multer');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/authenticate');
const { validate } = require('../middleware/validate');
const c = require('../controllers/mattersController');

// Imports stay in memory and are never written to disk.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
const singleFile = (req, res, next) => upload.single('file')(req, res, (err) => {
  if (!err) return next();
  const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is larger than 2 MB' : 'Upload failed';
  return res.status(400).json({ success: false, message, error: { code: 'BAD_UPLOAD', message } });
});

const STATUS = ['ACTIVE', 'DISPOSED', 'ARCHIVED'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const id = param('id').isUUID();
const opt = (name, max) => body(name).optional({ values: 'null' }).isString().trim().isLength({ max });
const matterFields = [
  opt('clientName', 200), opt('clientPhone', 20), opt('caseType', 200), opt('caseNumber', 100),
  opt('cnr', 20), opt('stage', 200), opt('notes', 5000),
  body('status').optional().isIn(STATUS),
];
const hearingFields = [opt('purpose', 200), opt('outcome', 100), opt('note', 5000)];

const matters = express.Router();
matters.use(authenticate);

matters.get('/', [
  query('status').optional().isIn(STATUS),
  query('q').optional().isString().isLength({ max: 100 }),
  query('cursor').optional().isUUID(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  validate,
], c.listMatters);
matters.post('/', [
  body('title').isString().trim().isLength({ min: 1, max: 200 }),
  body('court').isString().trim().isLength({ min: 1, max: 200 }),
  ...matterFields, validate,
], c.createMatter);
matters.post('/import/preview', singleFile, c.importPreview);
matters.post('/import/commit', singleFile, c.importCommit);
matters.get('/:id', [id, validate], c.getMatter);
matters.patch('/:id', [
  id,
  body('title').optional().isString().trim().isLength({ min: 1, max: 200 }),
  body('court').optional().isString().trim().isLength({ min: 1, max: 200 }),
  ...matterFields, validate,
], c.updateMatter);
matters.delete('/:id', [id, validate], c.deleteMatter);
matters.post('/:id/hearings', [id, body('date').matches(DATE), ...hearingFields, validate], c.createHearing);

const hearings = express.Router();
hearings.use(authenticate);
hearings.get('/', [query('from').optional().matches(DATE), query('to').optional().matches(DATE), validate], c.listHearings);
hearings.patch('/:id', [id, body('date').optional().matches(DATE), ...hearingFields, validate], c.updateHearing);
hearings.delete('/:id', [id, validate], c.deleteHearing);
hearings.post('/:id/next', [
  id,
  body('outcome').isString().trim().isLength({ min: 1, max: 100 }),
  body('nextDate').optional({ values: 'null' }).matches(DATE),
  opt('purpose', 200), opt('note', 5000), validate,
], c.nextDate);
hearings.get('/:id/share', [id, validate], c.shareHearing);

module.exports = { matters, hearings };

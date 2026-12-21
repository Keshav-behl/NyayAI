const express = require('express');
const { prisma } = require('../utils/prisma');

const router = express.Router();
const READY_TIMEOUT_MS = 2000;

// Liveness: used by Render. Says nothing about the environment.
router.get('/', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Readiness: used by the uptime monitor. Checks the database only.
router.get('/ready', async (req, res) => {
  let timer;
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), READY_TIMEOUT_MS);
      }),
    ]);
    res.status(200).json({ db: 'ok' });
  } catch (err) {
    res.status(503).json({ db: 'down' });
  } finally {
    clearTimeout(timer);
  }
});

module.exports = router;

require('dotenv').config();
const { assertEnv } = require('./config/env');

assertEnv();

const app = require('./app');
const logger = require('./utils/logger');
const { prisma } = require('./utils/prisma');

const PORT = process.env.PORT || 5000;
const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 16000];
const DB_FAIL_MESSAGE = 'DATABASE UNREACHABLE: see RUNBOOK.md#database-unreachable';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Never log the error object itself: Prisma errors can include the host from DATABASE_URL.
async function connectWithRetry() {
  for (let attempt = 1; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      await prisma.$connect();
      logger.info('Database connected');
      return;
    } catch (error) {
      const code = error && error.errorCode ? error.errorCode : 'unknown';
      logger.error(`Database connection attempt ${attempt}/${RETRY_DELAYS_MS.length} failed (code ${code})`);
      if (attempt < RETRY_DELAYS_MS.length) await sleep(RETRY_DELAYS_MS[attempt - 1]);
    }
  }
  throw new Error(DB_FAIL_MESSAGE);
}

async function startServer() {
  try {
    await connectWithRetry();
  } catch (error) {
    logger.error(DB_FAIL_MESSAGE);
    process.exit(1);
  }
  app.listen(PORT, () => {
    logger.info(`NyayAI server running on port ${PORT}`);
  });
}

process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled promise rejection: ${reason && reason.message ? reason.message : 'unknown'}`);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error(`Uncaught exception: ${error && error.message ? error.message : 'unknown'}`);
  process.exit(1);
});

const shutdown = (signal) => async () => {
  logger.info(`${signal} received, shutting down`);
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown('SIGINT'));
process.on('SIGTERM', shutdown('SIGTERM'));

startServer();

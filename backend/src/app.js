const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const healthRouter = require('./routes/health');
const authRoutes = require('./routes/auth');
const usersRouter = require('./routes/users');
const documentsRouter = require('./routes/documents');
const lawyersRouter = require('./routes/lawyers');
const consultationsRouter = require('./routes/consultations');
const legalRouter = require('./routes/legal');
const organizationsRouter = require('./routes/organizations');
const chatRouter = require('./routes/chat');
const adminRouter = require('./routes/admin');
const { matters: mattersRouter, hearings: hearingsRouter } = require('./routes/matters');
const { errorHandler } = require('./middleware/errorHandler');
const { notFound } = require('./middleware/notFound');
const { createAuthLimiter, createApiLimiter } = require('./middleware/rateLimits');
const { readFlags } = require('./config/flags');
const logger = require('./utils/logger');

const flags = readFlags();
const app = express();

// Render puts one proxy in front of the app; without this every user shares
// the proxy's IP for rate limiting.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// This is a JSON API: nothing it returns should load scripts, styles or frames.
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
  },
  crossOriginResourcePolicy: { policy: 'same-site' },
}));
app.use(compression());

// FRONTEND_URL is a comma-separated allow-list, e.g.
// "http://localhost:5173,https://nyay-ai-delta.vercel.app".
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else if (process.env.NODE_ENV !== 'test') {
  // ':url' can carry query strings but never tokens: tokens travel in headers and cookies.
  app.use(morgan(':remote-addr :method :url :status :res[content-length] - :response-time ms', {
    stream: { write: (message) => logger.info(message.trim()) },
  }));
}

const authLimiter = createAuthLimiter();
const apiLimiter = createApiLimiter();

app.use('/health', healthRouter);
app.use('/api/', apiLimiter);
app.use('/api/v1/auth', authRoutes(authLimiter));
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/documents', documentsRouter);
app.use('/api/v1/legal', legalRouter);
app.use('/api/v1/chat', chatRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/matters', mattersRouter);
app.use('/api/v1/hearings', hearingsRouter);
if (flags.marketplace) {
  app.use('/api/v1/lawyers', lawyersRouter);
  app.use('/api/v1/consultations', consultationsRouter);
}
if (flags.orgs) {
  app.use('/api/v1/organizations', organizationsRouter);
}

app.get('/api/v1', (req, res) => {
  res.json({
    name: 'NyayAI API',
    version: '1.0.0',
    description: 'Research and drafting aid for advocates in India',
    endpoints: {
      health: '/health',
      auth: '/api/v1/auth',
      users: '/api/v1/users',
      documents: '/api/v1/documents',
      legal: '/api/v1/legal',
      chat: '/api/v1/chat',
      matters: '/api/v1/matters',
      hearings: '/api/v1/hearings',
    },
  });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const { createRateLimiter } = require('./middleware/rateLimit');

const authRoutes = require('./routes/authRoutes');
const billRoutes = require('./routes/billRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const auditRoutes = require('./routes/auditRoutes');
const noteRoutes = require('./routes/noteRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const ruleRoutes = require('./routes/ruleRoutes');
const reportRoutes = require('./routes/reportRoutes');

const app = express();

// Security and standard middlewares (SRS NFR2, NFR3, Appendix B)
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (same-origin, curl, mobile apps, Supertest)
    if (!origin) return callback(null, true);
    const allowedOrigins = [env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'];
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('tiny'));
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'MedAudit API',
    disclaimer: 'Flagged means an exception under configured rules, not a legal, clinical, or fraud determination.',
  });
});

// Rate limit auth routes
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: 'Too many authentication attempts. Please try again later.',
});

// Mount routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/bills', billRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api', auditRoutes);
app.use('/api', noteRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/reports', reportRoutes);

// 404 JSON fallback
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found', details: `${req.method} ${req.originalUrl}` });
});

// Central error handler
app.use(errorHandler);

module.exports = app;

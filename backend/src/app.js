const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const sanitizeMiddleware = require('./middleware/sanitize');
const xssSanitize = require('./middleware/xssSanitize');
const hppSanitize = require('./middleware/hppSanitize');
const compression = require('compression');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
app.set('trust proxy', 1); // Allow rate limiting behind reverse proxy/load balancer

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // Allow inline for some client frameworks
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "blob:", "http://localhost:5000", "https://res.cloudinary.com", "https://maps.google.com", "http://maps.google.com", "https:"],
      connectSrc: ["'self'", "https://maps.googleapis.com", "https:", "wss:"]
    }
  },
  crossOriginEmbedderPolicy: false, // Allows Cloudinary/Google maps images
  crossOriginResourcePolicy: { policy: 'cross-origin' } // Allows frontend (5173) to load /uploads images from backend (5000)
}));
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Strict CORS to prevent CSRF (supports FRONTEND_URL, CLIENT_URL, comma-separated origins, Vercel previews, and Capacitor/mobile WebView origins)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'ionic://localhost',
];
const envOriginSources = [process.env.FRONTEND_URL, process.env.CLIENT_URL].filter(Boolean);
for (const rawList of envOriginSources) {
  for (const item of rawList.split(',')) {
    const cleanUrl = item.trim().replace(/\/$/, '');
    if (cleanUrl && !allowedOrigins.includes(cleanUrl)) {
      allowedOrigins.push(cleanUrl);
    }
  }
}

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/$/, '');
    const isAllowedVercel = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized);
    if (allowedOrigins.includes(normalized) || isAllowedVercel) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200
}));

const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use(express.json({ limit: '15mb' })); // Increased for base64 image uploads (Crop Doctor / AI)
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Data Sanitization against NoSQL query injection
// Custom middleware recursively removes $ and . from keys
app.use(sanitizeMiddleware);

// Data Sanitization against XSS (Express 5 safe)
app.use(xssSanitize);

// Protect against HTTP Parameter Pollution (Express 5 safe)
app.use(hppSanitize);

// Global Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per `window` (here, per 15 minutes)
  message: { message: 'Too many requests from this IP, please try again after 15 minutes' },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req, res) => process.env.NODE_ENV !== 'production',
});
app.use('/api', limiter);
app.use(express.urlencoded({ extended: true }));

const logger = require('./utils/logger');

// Basic routes (root probe + health check)
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'GramSathi API' });
});
app.get('/api/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    message: 'GramSathi API is running',
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    timestamp: new Date()
  });
});

// Import Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/tractor', require('./routes/tractorRoutes'));
app.use('/api/jcb', require('./routes/jcbRoutes'));
app.use('/api/labour', require('./routes/labourRoutes'));
app.use('/api/electrician', require('./routes/electricianRoutes'));
app.use('/api/plumber', require('./routes/plumberRoutes'));
app.use('/api/dynamic-services', require('./routes/dynamicServiceRoutes'));
app.use('/api/schemes', require('./routes/schemeRoutes'));
app.use('/api/emergency', require('./routes/emergencyRoutes'));
app.use('/api/booking', require('./routes/bookingRoutes'));
app.use('/api', require('./routes/reviewRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/upload', require('./routes/uploadRoutes'));
app.use('/api/lost-found', require('./routes/lostFoundRoutes'));
app.use('/api/fcm', require('./routes/fcmRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/provider', require('./routes/providerRoutes'));
app.use('/api/search', require('./routes/searchRoutes'));
app.use('/api/locations', require('./routes/locationRoutes'));
app.use('/api/cms', require('./routes/cmsRoutes'));
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/marketplace', require('./routes/marketplaceRoutes'));
app.use('/api/admin/backups', require('./routes/backupRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/fuel', require('./routes/fuelRoutes'));
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/mandi-alerts', require('./routes/mandiAlertRoutes'));
app.use('/api/businesses', require('./routes/businessRoutes'));
app.use('/api/emergency', require('./routes/sosRoutes'));
app.use('/api/crop-advisory', require('./routes/cropAdvisoryRoutes'));
app.use('/api/news', require('./routes/newsRoutes'));
app.use('/api/complaints', require('./routes/complaintRoutes'));
app.use('/api/khata', require('./routes/khataRoutes'));
app.use('/api/support', require('./routes/supportRoutes'));

// Initialize Automated Backup Scheduler
const { initBackupScheduler } = require('./utils/backupManager');
initBackupScheduler();

// Initialize Automated Dashboard Schedulers
const { initDashboardSchedulers } = require('./utils/dashboardScheduler');
initDashboardSchedulers();

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(`${err.status || 500} - ${err.message} - ${req.originalUrl} - ${req.method} - ${req.ip}`);
  logger.error(err.stack);

  res.status(err.status || 500).json({
    message: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
  });
});

module.exports = app;

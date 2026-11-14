const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const services = require('./config/services');
const rateLimiter = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const healthRoutes = require('./routes/healthRoutes');
const proxyRoutes = require('./routes/proxyRoutes');

const app = express();

// Security Headers
app.use(helmet({
  crossOriginResourcePolicy: false,
}));

// CORS
const allowedOrigins = process.env.CLIENT_URL ? [process.env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175', 'http://localhost:3000'] : '*';
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Request Logging
app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));

// Global Rate Limiting
app.use(rateLimiter);

// Gateway Info / Welcome
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'Gym SaaS API Gateway',
    version: '1.0.0',
    status: 'ACTIVE',
    port: process.env.PORT || 5050,
    services: {
      authService: {
        target: services.auth.url,
        routes: ['/api/auth/*'],
      },
      superAdminService: {
        target: services.superAdmin.url,
        routes: ['/api/admin/*', '/api/public/*'],
      },
      gymOwnerService: {
        target: services.gymOwner.url,
        routes: ['/api/owner/*'],
      },
    },
    endpoints: {
      health: '/health',
      docs: '/api/docs (if enabled)',
    },
  });
});

// Health Checks
app.use('/', healthRoutes);
app.use('/api', healthRoutes);

// Reverse Proxy Routes to Downstream Services
// NOTE: Must be mounted BEFORE body parsers like express.json() to prevent stream body locking during proxying
app.use(proxyRoutes);

// 404 Route Not Found in Gateway
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API Route '${req.method} ${req.originalUrl}' not found on API Gateway`,
  });
});

// Centralized Error Handling
app.use(errorHandler);

const PORT = process.env.PORT || 5050;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🚀 API Gateway running on port ${PORT}`);
    console.log(`👉 Auth Service Proxy:        ${services.auth.url}`);
    console.log(`👉 Super Admin Service Proxy: ${services.superAdmin.url}`);
    console.log(`👉 Gym Owner Service Proxy:   ${services.gymOwner.url}`);
    console.log(`=========================================`);
  });
}

module.exports = app;

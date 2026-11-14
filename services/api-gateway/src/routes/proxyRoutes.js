const express = require('express');
const { createProxyMiddleware, fixRequestBody } = require('http-proxy-middleware');
const services = require('../config/services');

const router = express.Router();

const createServiceProxy = (pathFilter, target, serviceName) => {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathFilter,
    on: {
      proxyReq: (proxyReq, req, res) => {
        proxyReq.setHeader('X-Forwarded-Host', req.headers.host || '');
        proxyReq.setHeader('X-Gateway-Request', 'true');
        if (typeof fixRequestBody === 'function') {
          fixRequestBody(proxyReq, req);
        }
      },
      error: (err, req, res) => {
        console.error(`[Gateway Proxy Error] ${serviceName} (${target}):`, err.message);
        if (!res.headersSent) {
          res.status(503).json({
            success: false,
            message: `Service Unavailable: ${serviceName} is unreachable`,
            error: err.code || err.message,
          });
        }
      },
    },
  });
};

// 1. Auth Service Routes -> /api/auth/**
router.use(createServiceProxy('/api/auth/**', services.auth.url, services.auth.name));

// 2. Super Admin Service Routes -> /api/admin/**, /api/public/**
router.use(createServiceProxy(['/api/admin/**', '/api/public/**'], services.superAdmin.url, services.superAdmin.name));

// 3. Gym Owner Service Routes -> /api/owner/**
router.use(createServiceProxy('/api/owner/**', services.gymOwner.url, services.gymOwner.name));

module.exports = router;

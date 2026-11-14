const express = require('express');
const axios = require('axios');
const services = require('../config/services');

const router = express.Router();

router.get('/health', async (req, res) => {
  const serviceStatuses = {};

  const checks = Object.entries(services).map(async ([key, service]) => {
    const startTime = Date.now();
    try {
      // Try /health or fallback to /
      const response = await axios.get(`${service.url}/health`, { timeout: 3000 }).catch(async () => {
        return await axios.get(`${service.url}/`, { timeout: 3000 });
      });

      const responseTime = `${Date.now() - startTime}ms`;
      serviceStatuses[key] = {
        name: service.name,
        url: service.url,
        status: 'UP',
        statusCode: response.status,
        responseTime,
      };
    } catch (error) {
      serviceStatuses[key] = {
        name: service.name,
        url: service.url,
        status: 'DOWN',
        error: error.message,
      };
    }
  });

  await Promise.all(checks);

  const allUp = Object.values(serviceStatuses).every((s) => s.status === 'UP');

  res.status(allUp ? 200 : 207).json({
    status: allUp ? 'HEALTHY' : 'DEGRADED',
    gateway: {
      uptime: `${process.uptime().toFixed(2)}s`,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      port: process.env.PORT || 5050,
    },
    services: serviceStatuses,
  });
});

module.exports = router;

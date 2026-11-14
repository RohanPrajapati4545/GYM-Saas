const services = {
  auth: {
    name: 'Auth Service',
    url: process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
    routes: ['/api/auth'],
    healthCheck: '/health',
  },
  superAdmin: {
    name: 'Super Admin Service',
    url: process.env.SUPER_ADMIN_SERVICE_URL || 'http://localhost:5002',
    routes: ['/api/admin', '/api/public'],
    healthCheck: '/health',
  },
  gymOwner: {
    name: 'Gym Owner Service',
    url: process.env.GYM_OWNER_SERVICE_URL || 'http://localhost:5003',
    routes: ['/api/owner'],
    healthCheck: '/health',
  },
};

module.exports = services;

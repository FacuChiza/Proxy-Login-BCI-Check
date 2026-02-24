const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  const target = 'http://localhost:3001';
  app.use('/api', createProxyMiddleware({ target, changeOrigin: true }));
  app.use('/assets', createProxyMiddleware({ target, changeOrigin: true }));
};

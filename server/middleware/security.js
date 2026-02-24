const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

/**
 * Configuración de Helmet para seguridad HTTP
 */
const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
});

/**
 * Rate limiting específico para login (más restrictivo)
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // máximo 5 intentos de login por IP
  message: {
    success: false,
    error: 'Demasiados intentos de login. Por favor intenta nuevamente en 15 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // No contar requests exitosos
});

/**
 * Rate limiting general para API
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // máximo 100 requests por IP
  message: {
    success: false,
    error: 'Demasiadas solicitudes. Por favor intenta nuevamente más tarde.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * Validar origen de la petición
 */
const validateOrigin = (req, res, next) => {
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
  const origin = req.headers.origin || req.headers.host;

  // En desarrollo o localhost, permitir siempre
  if (process.env.NODE_ENV === 'development') {
    return next();
  }
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return next();
  }

  // Verificar si el origen está permitido
  if (allowedOrigins.length > 0 && origin) {
    const isAllowed = allowedOrigins.some(allowed => {
      if (allowed.includes('*')) {
        const pattern = allowed.replace('*', '.*');
        return new RegExp(`^${pattern}$`).test(origin);
      }
      return origin.includes(allowed);
    });

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        error: 'Origen no permitido'
      });
    }
  }

  next();
};

module.exports = {
  helmetConfig,
  loginLimiter,
  apiLimiter,
  validateOrigin
};






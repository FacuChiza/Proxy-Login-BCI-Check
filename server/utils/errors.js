const logger = require('./logger');

/**
 * Clase personalizada para errores de la aplicación
 */
class AppError extends Error {
  constructor(message, statusCode = 500, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Manejo centralizado de errores
 */
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log del error
  logger.error('Error:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('user-agent')
  });

  // Error de validación
  if (err.name === 'ValidationError') {
    const message = 'Error de validación';
    error = new AppError(message, 400);
  }

  // Error de axios (conexión con Moodle)
  if (err.isAxiosError) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') {
      error = new AppError(
        'No se pudo conectar con el servidor de autenticación',
        503
      );
    } else if (err.response) {
      error = new AppError(
        'Error en el servidor de autenticación',
        err.response.status || 500
      );
    } else {
      error = new AppError(
        'Error de conexión con el servidor',
        503
      );
    }
  }

  // Error de AppError personalizado
  if (err instanceof AppError) {
    error = err;
  }

  // Respuesta al cliente
  res.status(error.statusCode || 500).json({
    success: false,
    error: error.message || 'Error interno del servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
};

/**
 * Manejar rutas no encontradas
 */
const notFoundHandler = (req, res, next) => {
  const error = new AppError(`Ruta no encontrada: ${req.originalUrl}`, 404);
  next(error);
};

module.exports = {
  AppError,
  errorHandler,
  notFoundHandler
};






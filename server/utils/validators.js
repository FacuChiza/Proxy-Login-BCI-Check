const { body, validationResult } = require('express-validator');

/**
 * Validaciones para el endpoint de login
 */
const loginValidation = [
  body('username')
    .trim()
    .notEmpty()
    .withMessage('El usuario es requerido')
    .isLength({ min: 1, max: 100 })
    .withMessage('El usuario debe tener entre 1 y 100 caracteres')
    .matches(/^[a-zA-Z0-9._-]+$/)
    .withMessage('El usuario contiene caracteres inválidos'),
  
  body('password')
    .notEmpty()
    .withMessage('La contraseña es requerida')
    .isLength({ min: 1, max: 200 })
    .withMessage('La contraseña debe tener entre 1 y 200 caracteres'),
  
  body('clientId')
    .optional()
    .trim()
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('El clientId contiene caracteres inválidos')
];

/**
 * Middleware para manejar resultados de validación
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'Datos de entrada inválidos',
      details: errors.array()
    });
  }
  next();
};

/**
 * Sanitizar entrada de usuario
 */
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  return input
    .trim()
    .replace(/[<>]/g, '') // Remover < y >
    .substring(0, 200); // Limitar longitud
};

const DEFAULT_THEME = {
  primaryColor: '#007bff',
  secondaryColor: '#6c757d',
  backgroundColor: '#f8f9fa',
  textColor: '#212529',
  logo: null,
  backgroundImage: null,
  fontFamily: 'Arial, sans-serif',
  borderRadius: '8px',
  boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
};

const DEFAULT_TEXTS = {
  title: 'Ingresar a Campus Virtual',
  subtitle: 'Accede con tu cuenta institucional',
  usernameLabel: 'Usuario',
  passwordLabel: 'Contraseña',
  loginButton: 'Iniciar sesión',
  forgotPassword: '¿Ha extraviado la contraseña?',
  contactSupport: 'Ponerse en contacto con soporte del sitio',
  footerNote: 'Si tienes problemas para ingresar, comunicate con soporte.'
};

const DEFAULT_FEATURES = {
  showForgotPassword: true,
  showContactSupport: true,
  showRememberMe: false
};

/**
 * Normalizar configuración de cliente con defaults
 */
const normalizeClientConfig = (config = {}) => ({
  ...config,
  theme: { ...DEFAULT_THEME, ...(config.theme || {}) },
  texts: { ...DEFAULT_TEXTS, ...(config.texts || {}) },
  features: { ...DEFAULT_FEATURES, ...(config.features || {}) }
});

/**
 * Validar configuración de cliente
 */
const validateClientConfig = (config) => {
  const errors = [];

  if (!config.clientId || typeof config.clientId !== 'string') {
    errors.push('clientId es requerido y debe ser un string');
  }

  if (!config.moodleUrl || typeof config.moodleUrl !== 'string') {
    errors.push('moodleUrl es requerido y debe ser un string');
  }

  // Validar URL de Moodle
  try {
    new URL(config.moodleUrl);
  } catch (e) {
    errors.push('moodleUrl debe ser una URL válida');
  }

  // Validar colores hexadecimales
  const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
  if (config.theme) {
    if (config.theme.primaryColor && !colorRegex.test(config.theme.primaryColor)) {
      errors.push('primaryColor debe ser un color hexadecimal válido');
    }
    if (config.theme.secondaryColor && !colorRegex.test(config.theme.secondaryColor)) {
      errors.push('secondaryColor debe ser un color hexadecimal válido');
    }
    if (config.theme.backgroundColor && !colorRegex.test(config.theme.backgroundColor)) {
      errors.push('backgroundColor debe ser un color hexadecimal válido');
    }
    if (config.theme.textColor && !colorRegex.test(config.theme.textColor)) {
      errors.push('textColor debe ser un color hexadecimal válido');
    }
    if (config.theme.boxBackgroundColor && !colorRegex.test(config.theme.boxBackgroundColor)) {
      errors.push('boxBackgroundColor debe ser un color hexadecimal válido');
    }
  }

  return errors;
};

module.exports = {
  loginValidation,
  handleValidationErrors,
  sanitizeInput,
  validateClientConfig,
  normalizeClientConfig
};






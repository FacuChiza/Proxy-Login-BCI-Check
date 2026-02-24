const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const logger = require('../utils/logger');
const { validateClientConfig, normalizeClientConfig } = require('../utils/validators');
const { AppError } = require('../utils/errors');

const CONFIG_DIR = path.join(__dirname, '../../config/clients');
const configCache = new Map();

const loadConfigFile = async (configPath) => {
  const stats = await fs.promises.stat(configPath);
  const cached = configCache.get(configPath);

  if (cached && cached.mtimeMs === stats.mtimeMs) {
    return cached.data;
  }

  const raw = await fs.promises.readFile(configPath, 'utf8');
  const parsed = JSON.parse(raw);
  const normalized = normalizeClientConfig(parsed);
  const validationErrors = validateClientConfig(normalized);

  if (validationErrors.length > 0) {
    const error = new AppError('Configuración inválida', 500);
    error.details = validationErrors;
    throw error;
  }

  configCache.set(configPath, { mtimeMs: stats.mtimeMs, data: normalized });
  return normalized;
};

/**
 * Obtener configuración de un cliente específico
 * GET /api/config/:clientId
 */
router.get('/:clientId', async (req, res, next) => {
  try {
    const { clientId } = req.params;
    
    // Validar clientId
    if (!/^[a-zA-Z0-9_-]+$/.test(clientId)) {
      return next(new AppError('ID de cliente inválido', 400));
    }

    const configPath = path.join(CONFIG_DIR, `${clientId}.json`);

    if (!fs.existsSync(configPath)) {
      logger.warn('Configuración no encontrada:', { clientId });
      return res.status(404).json({
        success: false,
        error: `Configuración no encontrada para cliente: ${clientId}`
      });
    }

    const config = await loadConfigFile(configPath);

    logger.debug('Configuración cargada:', { clientId });
    res.json(config);
  } catch (error) {
    logger.error('Error leyendo configuración:', {
      clientId: req.params.clientId,
      error: error.message
    });
    if (error.details) {
      return res.status(500).json({
        success: false,
        error: error.message || 'Configuración inválida',
        details: error.details
      });
    }
    next(new AppError('Error al leer configuración', 500));
  }
});

/**
 * Obtener configuración basada en el dominio/host
 * GET /api/config/by-domain/:domain
 */
router.get('/by-domain/:domain', async (req, res, next) => {
  try {
    const { domain } = req.params;
    const hostname = req.headers.host || domain;
    
    // Buscar en todos los archivos de configuración
    if (!fs.existsSync(CONFIG_DIR)) {
      logger.warn('Directorio de configuración no existe');
      return next(new AppError('Directorio de configuración no encontrado', 500));
    }

    const files = await fs.promises.readdir(CONFIG_DIR);
    
    for (const file of files) {
      if (file.endsWith('.json')) {
        try {
          const configPath = path.join(CONFIG_DIR, file);
          const config = await loadConfigFile(configPath);
          
          // Comparar dominio exacto o subdominio
          if (config.domain === domain || 
              config.domain === hostname ||
              hostname.includes(config.domain)) {
            logger.debug('Configuración encontrada por dominio:', { domain, clientId: config.clientId });
            return res.json(config);
          }
        } catch (parseError) {
          logger.warn('Error parseando configuración:', { file, error: parseError.message });
          continue;
        }
      }
    }

    // Configuración por defecto si no se encuentra
    logger.info('Usando configuración por defecto:', { domain });
    res.json({
      clientId: 'default',
      domain: domain,
      moodleUrl: process.env.MOODLE_URL || 'https://campusvirtual.site',
      theme: {
        primaryColor: '#007bff',
        secondaryColor: '#6c757d',
        backgroundColor: '#f8f9fa',
        textColor: '#212529',
        logo: null,
        backgroundImage: null,
        fontFamily: 'Arial, sans-serif',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
      },
      texts: {
        title: 'Ingresar a Campus Virtual',
        usernameLabel: 'Usuario',
        passwordLabel: 'Contraseña',
        loginButton: 'Iniciar sesión',
        forgotPassword: '¿Ha extraviado la contraseña?',
        contactSupport: 'Ponerse en contacto con soporte del sitio'
      },
      features: {
        showForgotPassword: true,
        showContactSupport: true,
        showRememberMe: false
      }
    });
  } catch (error) {
    logger.error('Error buscando configuración:', {
      domain,
      error: error.message
    });
    next(new AppError('Error al buscar configuración', 500));
  }
});

/**
 * Listar todos los clientes disponibles
 * GET /api/config
 */
router.get('/', async (req, res, next) => {
  try {
    if (!fs.existsSync(CONFIG_DIR)) {
      return res.json({ clients: [] });
    }

    const files = await fs.promises.readdir(CONFIG_DIR);
    const clients = [];

    for (const file of files) {
      if (!file.endsWith('.json')) {
        continue;
      }

      try {
        const configPath = path.join(CONFIG_DIR, file);
        const config = await loadConfigFile(configPath);
        clients.push({
          clientId: config.clientId,
          domain: config.domain,
          name: config.name || config.clientId
        });
      } catch (parseError) {
        logger.warn('Error parseando archivo de cliente:', { file, error: parseError.message });
      }
    }

    logger.debug('Listando clientes:', { count: clients.length });
    res.json({ clients });
  } catch (error) {
    logger.error('Error listando clientes:', { error: error.message });
    next(new AppError('Error al listar clientes', 500));
  }
});

module.exports = router;






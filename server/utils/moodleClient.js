const axios = require('axios');
const logger = require('./logger');

// Configuración de axios para conexiones con Moodle
const MOODLE_URL = process.env.MOODLE_URL || 'https://campusvirtual.site';
const MOODLE_TIMEOUT = parseInt(process.env.MOODLE_TIMEOUT || '10000'); // 10 segundos
const MOODLE_MAX_RETRIES = parseInt(process.env.MOODLE_MAX_RETRIES || '2');

/**
 * Cliente HTTP configurado para Moodle con timeout y retries
 */
const moodleClient = axios.create({
  baseURL: MOODLE_URL,
  timeout: MOODLE_TIMEOUT,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  },
  maxRedirects: 0,
  validateStatus: (status) => status >= 200 && status < 400
});

/**
 * Interceptor para logging de requests
 */
moodleClient.interceptors.request.use(
  (config) => {
    logger.debug('Request a Moodle:', {
      method: config.method,
      url: config.url,
      timeout: config.timeout
    });
    return config;
  },
  (error) => {
    logger.error('Error en request a Moodle:', error.message);
    return Promise.reject(error);
  }
);

/**
 * Interceptor para logging de responses
 */
moodleClient.interceptors.response.use(
  (response) => {
    logger.debug('Response de Moodle:', {
      status: response.status,
      url: response.config.url,
      hasLocation: !!response.headers.location
    });
    return response;
  },
  (error) => {
    logger.error('Error en response de Moodle:', {
      message: error.message,
      code: error.code,
      status: error.response?.status,
      url: error.config?.url
    });
    return Promise.reject(error);
  }
);

/**
 * Obtener token CSRF de Moodle con retry
 */
const getMoodleCSRFToken = async (retries = MOODLE_MAX_RETRIES) => {
  for (let i = 0; i <= retries; i++) {
    try {
      const response = await moodleClient.get('/login/index.php');
      const tokenMatch = response.data.match(/name="logintoken"\s+value="([^"]+)"/);
      
      if (tokenMatch && tokenMatch[1]) {
        logger.debug('Token CSRF obtenido exitosamente');
        return tokenMatch[1];
      }
      
      logger.warn('No se encontró token CSRF en la respuesta de Moodle');
      return null;
    } catch (error) {
      if (i === retries) {
        logger.error('Error obteniendo token CSRF después de reintentos:', error.message);
        throw error;
      }
      logger.warn(`Reintento ${i + 1}/${retries} para obtener token CSRF`);
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1))); // Backoff exponencial
    }
  }
  return null;
};

/**
 * Realizar login en Moodle con retry
 */
const performMoodleLogin = async (username, password, loginToken, retries = MOODLE_MAX_RETRIES) => {
  const formData = new URLSearchParams();
  formData.append('username', username);
  formData.append('password', password);
  if (loginToken) {
    formData.append('logintoken', loginToken);
  }

  for (let i = 0; i <= retries; i++) {
    try {
      const response = await moodleClient.post(
        '/login/index.php',
        formData.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );

      return {
        success: true,
        response,
        location: response.headers.location || '',
        cookies: response.headers['set-cookie'] || []
      };
    } catch (error) {
      if (i === retries) {
        logger.error('Error en login después de reintentos:', error.message);
        throw error;
      }
      
      // No reintentar si es error 401 (credenciales inválidas)
      if (error.response && error.response.status === 401) {
        throw error;
      }

      logger.warn(`Reintento ${i + 1}/${retries} para login`);
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
};

module.exports = {
  moodleClient,
  getMoodleCSRFToken,
  performMoodleLogin,
  MOODLE_URL
};






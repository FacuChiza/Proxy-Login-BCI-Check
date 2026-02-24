const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const logger = require('../utils/logger');
const { loginValidation, handleValidationErrors, sanitizeInput } = require('../utils/validators');
const { getMoodleCSRFToken, performMoodleLogin, MOODLE_URL } = require('../utils/moodleClient');
const { AppError } = require('../utils/errors');

const escapeHtml = (value = '') =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Endpoint para realizar login en Moodle
 * POST /api/login
 * Body: { username, password, clientId }
 */
router.post('/', 
  loginValidation,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { username, password, clientId } = req.body;

      // Sanitizar inputs
      const sanitizedUsername = sanitizeInput(username);
      const sanitizedPassword = password; // No sanitizar password para no afectar caracteres especiales

      logger.info('Intento de login:', {
        username: sanitizedUsername,
        clientId: clientId || 'default',
        ip: req.ip
      });

      // Obtener token CSRF de Moodle
      let loginToken;
      try {
        loginToken = await getMoodleCSRFToken();
      } catch (error) {
        logger.error('Error obteniendo token CSRF:', error.message);
        // Continuar sin token si no se puede obtener (algunos Moodle no lo requieren)
      }

      // Realizar login en Moodle
      const loginResult = await performMoodleLogin(
        sanitizedUsername,
        sanitizedPassword,
        loginToken
      );

      const { response: loginResponse, location, cookies } = loginResult;

      // Verificar si el login fue exitoso
      // Moodle redirige a /my/ o /login/index.php?testsession=... si es exitoso
      const loginSuccess = location.includes('/my/') || 
                          location.includes('testsession') ||
                          location.includes('/course/');

      if (loginSuccess) {
        // Construir URL de redirección completa
        let redirectUrl = location;
        if (!redirectUrl.startsWith('http')) {
          redirectUrl = `${MOODLE_URL}${redirectUrl.startsWith('/') ? '' : '/'}${redirectUrl}`;
        }

        // Extraer cookies de sesión de Moodle
        const moodleCookies = cookies
          .filter(cookie => 
            cookie.includes('MoodleSession') || 
            cookie.includes('MOODLEID1_') ||
            cookie.includes('MoodleSessionTest')
          );

        logger.info('Login exitoso:', {
          username: sanitizedUsername,
          clientId: clientId || 'default',
          redirectUrl,
          cookiesCount: moodleCookies.length
        });

        // IMPORTANTE: Las cookies de Moodle son de otro dominio y no se pueden establecer
        // desde nuestro servidor directamente. La solución es crear un formulario HTML
        // que se envíe automáticamente a Moodle, simulando exactamente lo que haría el usuario.
        
        // Obtener el token CSRF nuevamente para el formulario (si es necesario)
        let formToken = loginToken || '';
        const nonce = crypto.randomBytes(16).toString('base64');
        
        // Crear página HTML con formulario que se envía automáticamente a Moodle
        // Esto permite que Moodle establezca las cookies en su dominio
        const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Iniciando sesión...</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: #f5f5f5;
    }
    .loading {
      text-align: center;
      padding: 20px;
    }
    .spinner {
      border: 4px solid #f3f3f3;
      border-top: 4px solid #007bff;
      border-radius: 50%;
      width: 40px;
      height: 40px;
      animation: spin 1s linear infinite;
      margin: 0 auto 20px;
    }
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  </style>
</head>
<body>
  <div class="loading">
    <div class="spinner"></div>
    <p>Iniciando sesión en Campus Virtual...</p>
  </div>
  
  <!-- Formulario oculto que se envía automáticamente a Moodle -->
  <form id="moodleLoginForm" method="POST" action="${MOODLE_URL}/login/index.php" style="display: none;">
    <input type="hidden" name="username" value="${escapeHtml(sanitizedUsername)}">
    <input type="hidden" name="password" value="${escapeHtml(sanitizedPassword)}">
    ${formToken ? `<input type="hidden" name="logintoken" value="${escapeHtml(formToken)}">` : ''}
  </form>
  
  <script nonce="${nonce}">
    // Enviar formulario automáticamente
    document.getElementById('moodleLoginForm').submit();
  </script>
</body>
</html>`;

        // Devolver página HTML con formulario auto-enviado
        res.setHeader(
          'Content-Security-Policy',
          [
            "default-src 'self'",
            "style-src 'self' 'unsafe-inline'",
            `script-src 'self' 'nonce-${nonce}'`,
            "img-src 'self' data: https:",
            "connect-src 'self'",
            "font-src 'self' data:",
            "object-src 'none'",
            "media-src 'self'",
            "frame-src 'none'"
          ].join('; ')
        );
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        return res.send(html);
      } else {
        // Verificar si hay mensaje de error en el HTML
        let errorMessage = 'Credenciales inválidas';
        
        if (loginResponse.data) {
          // Buscar mensajes de error comunes en Moodle
          const errorPatterns = [
            /<div[^>]*class="[^"]*error[^"]*"[^>]*>([^<]+)</i,
            /<div[^>]*class="[^"]*alert[^"]*"[^>]*>([^<]+)</i,
            /<p[^>]*class="[^"]*error[^"]*"[^>]*>([^<]+)</i
          ];

          for (const pattern of errorPatterns) {
            const match = loginResponse.data.match(pattern);
            if (match && match[1]) {
              errorMessage = match[1].trim().replace(/&nbsp;/g, ' ');
              break;
            }
          }
        }

        logger.warn('Login fallido:', {
          username: sanitizedUsername,
          clientId: clientId || 'default',
          ip: req.ip,
          reason: errorMessage
        });

        return res.status(401).json({
          success: false,
          error: errorMessage
        });
      }
    } catch (error) {
      logger.error('Error en proceso de login:', {
        message: error.message,
        stack: error.stack,
        username: req.body?.username,
        ip: req.ip
      });

      // Si es un error de conexión con Moodle
      if (error.isAxiosError) {
        if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
          return next(new AppError(
            'No se pudo conectar con el servidor de autenticación. Por favor intenta nuevamente.',
            503
          ));
        }
      }

      return next(error);
    }
  }
);

/**
 * Endpoint para verificar estado de sesión
 * GET /api/login/status
 */
router.get('/status', async (req, res) => {
  res.json({ 
    authenticated: false,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;


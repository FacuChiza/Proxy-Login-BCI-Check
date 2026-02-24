import React, { useState } from 'react';
import { login } from '../services/authService';
import './LoginForm.css';

const LoginForm = ({ config }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Hacer login - el backend redirigirá automáticamente a Moodle
      const response = await login({
        username,
        password,
        clientId: config.clientId
      });

      // Si el backend devuelve HTML (página de redirección), mostrarlo
      if (typeof response === 'string' && response.includes('<!DOCTYPE html>')) {
        // El backend ya envió la página de redirección
        // No necesitamos hacer nada más, el navegador redirigirá automáticamente
        return;
      }

      // Si devuelve JSON (fallback), manejar redirección manual
      if (response.success && response.redirectUrl) {
        window.location.href = response.redirectUrl;
      }
    } catch (err) {
      // Si el error es una redirección HTML, no es un error real
      if (err.response && err.response.data && typeof err.response.data === 'string' && err.response.data.includes('<!DOCTYPE html>')) {
        // El backend envió HTML de redirección, mostrar en el navegador
        document.open();
        document.write(err.response.data);
        document.close();
        return;
      }
      
      setError(err.response?.data?.error || 'Error al iniciar sesión. Verifica tus credenciales.');
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    const forgotPasswordUrl = `${config.moodleUrl}/login/forgot_password.php`;
    window.open(forgotPasswordUrl, '_blank');
  };

  const handleContactSupport = () => {
    const supportUrl = `${config.moodleUrl}/login/contact.php`;
    window.open(supportUrl, '_blank');
  };

  const texts = config.texts || {};
  const features = config.features || {};
  const subtitle = texts.subtitle || '';
  const footerNote = texts.footerNote || '';

  const hasLogo = config.theme?.logo;
  const hasLogoIcon = config.theme?.logoIcon;
  const clientClass = config.clientId ? `login-client-${config.clientId}` : '';

  return (
    <div className={`login-container ${clientClass}`}>
      <div className="login-box">
        {(hasLogo || hasLogoIcon) && (
          <div className="login-logo-wrapper">
            {hasLogoIcon && (
              <img src={config.theme.logoIcon} alt="" className="login-logo-icon" aria-hidden />
            )}
            {hasLogo && (
              <div className="login-logo">
                <img src={config.theme.logo} alt={texts.title || 'Logo'} />
              </div>
            )}
          </div>
        )}
        
        <h1 className="login-title">Campus Virtual</h1>
        {subtitle ? <p className="login-subtitle">{subtitle}</p> : null}
        
        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="username">
              {texts.usernameLabel || 'Usuario'}
            </label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              {texts.passwordLabel || 'Contraseña'}
            </label>
            <div className="password-input-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                disabled={loading}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                disabled={loading}
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {features.showRememberMe && (
            <div className="form-group checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  disabled={loading}
                />
                Recordarme
              </label>
            </div>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Iniciando sesión...' : (texts.loginButton || 'Iniciar sesión')}
          </button>
        </form>

        <div className="login-footer">
          {footerNote ? (
            <p className="login-footer-note">{footerNote}</p>
          ) : null}
          {features.showForgotPassword && (
            <button
              type="button"
              onClick={handleForgotPassword}
              className="forgot-password-link"
            >
              {texts.forgotPassword || '¿Ha extraviado la contraseña?'}
            </button>
          )}

          {features.showContactSupport && (
            <button
              type="button"
              onClick={handleContactSupport}
              className="support-link"
            >
              {texts.contactSupport || 'Ponerse en contacto con soporte del sitio'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginForm;


import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, Link, useLocation, useParams } from 'react-router-dom';
import LoginForm from './components/LoginForm';
import { getClientConfig, getClientsList, getConfigByDomain, prefetchClientConfig } from './services/configService';
import './App.css';

const ClientsIndex = () => {
  const brandName = process.env.REACT_APP_BRAND_NAME || 'BCI Check Login Portal';
  const brandLogo = process.env.REACT_APP_BRAND_LOGO || '/assets/clients/bcicheck/BCI-color.png';
  const supportUrl = process.env.REACT_APP_SUPPORT_URL || '';
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadClients = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getClientsList();
        setClients(data.clients || []);
      } catch (err) {
        console.error('Error cargando clientes:', err);
        setError('No se pudo cargar la lista de clientes');
      } finally {
        setLoading(false);
      }
    };

    loadClients();
  }, []);

  if (loading) {
    return (
      <div className="portal-loading">
        <div className="portal-spinner"></div>
        <p className="portal-loading-text">Loading clients...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="portal-error">
        <div className="portal-error-icon">!</div>
        <p className="portal-error-title">Unable to load clients</p>
        <p className="portal-error-message">{error}</p>
      </div>
    );
  }

  return (
    <div className="portal-dashboard">
      <header className="portal-nav">
        <div className="portal-nav-inner">
          <div className="portal-nav-logo-wrap">
            <img className="portal-nav-logo" src={brandLogo} alt="BCI Check" />
          </div>
          <div className="portal-nav-brand">
            <h1 className="portal-nav-title">{brandName}</h1>
            <p className="portal-nav-subtitle">Login Dashboard</p>
          </div>
        </div>
      </header>

      <main className="portal-content">
        <div className="portal-card portal-card-animate">
          <div className="portal-card-header">
            <h2 className="portal-section-title">Select a client</h2>
            <p className="portal-section-desc">Choose a client to access the login page</p>
          </div>

          {clients.length === 0 ? (
            <div className="portal-empty portal-empty-animate">
              <p className="portal-empty-title">No clients configured</p>
              <p className="portal-empty-text">
                Use the path <code>/login/client-id</code> when clients are available.
              </p>
            </div>
          ) : (
            <ul className="portal-list">
              {clients.map((client, index) => (
                <li
                  key={client.clientId}
                  className="portal-list-item"
                  style={{ animationDelay: `${index * 0.12}s` }}
                >
                  <Link
                    className="portal-link"
                    to={`/login/${client.clientId}`}
                    onMouseEnter={() => prefetchClientConfig(client.clientId)}
                    onFocus={() => prefetchClientConfig(client.clientId)}
                  >
                    <span className="portal-link-icon">
                      <img
                        src={`/assets/clients/${client.clientId}/icon.png`}
                        alt=""
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextElementSibling?.classList.add('portal-link-icon-fallback');
                        }}
                      />
                      <svg className="portal-link-icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                        <polyline points="10 17 15 12 10 7" />
                        <line x1="15" y1="12" x2="3" y2="12" />
                      </svg>
                    </span>
                    <span className="portal-link-name">{client.name || client.clientId}</span>
                    {client.domain ? (
                      <span className="portal-link-domain">{client.domain}</span>
                    ) : null}
                    <span className="portal-link-arrow">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {supportUrl ? (
            <footer className="portal-footer">
              <a href={supportUrl} target="_blank" rel="noreferrer" className="portal-support">
                Support
              </a>
            </footer>
          ) : (
            <footer className="portal-footer portal-footer-brand">
              <span className="portal-brand">Powered by BCI Check</span>
            </footer>
          )}
        </div>
      </main>
    </div>
  );
};

const LoginPage = () => {
  const { clientId: routeClientId } = useParams();
  const location = useLocation();
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const hostname = window.location.hostname;
    const urlParams = new URLSearchParams(window.location.search);
    const pathname = window.location.pathname;
    const pathMatch = pathname.match(/^\/login\/([^/]+)/i);

    const clientId =
      routeClientId ||
      pathMatch?.[1] ||
      urlParams.get('client') ||
      hostname.split('.')[0] ||
      null;

    if (clientId) {
      loadConfig(clientId);
    } else {
      loadConfigByDomain();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadConfig/loadConfigByDomain definidos abajo, deps intencionales
  }, [routeClientId, location.search]);

  const loadConfig = async (clientId) => {
    try {
      setLoading(true);
      const clientConfig = await getClientConfig(clientId);
      setConfig(clientConfig);
      
      // Aplicar tema dinámicamente
      applyTheme(clientConfig.theme);
    } catch (err) {
      console.error('Error cargando configuración:', err);
      setError('Error al cargar la configuración del cliente');
      // Cargar configuración por defecto
      try {
        const defaultConfig = await getClientConfig('default');
        setConfig(defaultConfig);
        applyTheme(defaultConfig.theme);
      } catch (defaultErr) {
        console.error('Error cargando configuración por defecto:', defaultErr);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadConfigByDomain = async () => {
    try {
      setLoading(true);
      const clientConfig = await getConfigByDomain();
      setConfig(clientConfig);
      applyTheme(clientConfig.theme);
    } catch (err) {
      console.error('Error cargando configuración por dominio:', err);
      setError('Error al cargar la configuración del cliente');
    } finally {
      setLoading(false);
    }
  };

  const applyTheme = (theme) => {
    const root = document.documentElement;
    if (theme.favicon) {
      let link = document.querySelector('link[rel*="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = theme.favicon;
      link.type = theme.favicon.endsWith('.ico') ? 'image/x-icon' : 'image/png';
    }
    root.style.setProperty('--primary-color', theme.primaryColor);
    root.style.setProperty('--secondary-color', theme.secondaryColor);
    root.style.setProperty('--background-color', theme.boxBackgroundColor || theme.backgroundColor);
    root.style.setProperty('--body-background-color', theme.backgroundColor);
    root.style.setProperty('--text-color', theme.textColor);
    root.style.setProperty('--font-family', theme.fontFamily);
    root.style.setProperty('--border-radius', theme.borderRadius);
    root.style.setProperty('--box-shadow', theme.boxShadow);

    if (theme.backgroundImage) {
      document.body.style.backgroundImage = `url(${theme.backgroundImage})`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.classList.add('has-bg');
    } else {
      document.body.style.backgroundColor = theme.backgroundColor;
      document.body.style.backgroundImage = 'none';
      document.body.classList.remove('has-bg');
    }
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>Cargando...</p>
      </div>
    );
  }

  if (error && !config) {
    return (
      <div className="app-error">
        <p>{error}</p>
      </div>
    );
  }

  return (
    <div className="App">
      <LoginForm config={config} />
    </div>
  );
};

const LoginIndexRoute = () => {
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const clientParam = urlParams.get('client');

  if (clientParam) {
    return <Navigate to={`/login/${clientParam}`} replace />;
  }

  return <ClientsIndex />;
};

function App() {
  return (
    <Routes>
      <Route path="/login/:clientId" element={<LoginPage />} />
      <Route path="/login" element={<LoginIndexRoute />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;






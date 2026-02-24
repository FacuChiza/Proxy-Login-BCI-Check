import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
const configCache = new Map();

/**
 * Obtener configuración de un cliente específico
 */
export const getClientConfig = async (clientId) => {
  try {
    if (configCache.has(clientId)) {
      return configCache.get(clientId);
    }
    const response = await axios.get(`${API_BASE_URL}/config/${clientId}`);
    configCache.set(clientId, response.data);
    return response.data;
  } catch (error) {
    console.error('Error obteniendo configuración:', error);
    throw error;
  }
};

/**
 * Obtener configuración basada en el dominio actual
 */
export const getConfigByDomain = async () => {
  try {
    const domain = window.location.hostname;
    const response = await axios.get(`${API_BASE_URL}/config/by-domain/${domain}`);
    return response.data;
  } catch (error) {
    console.error('Error obteniendo configuración por dominio:', error);
    throw error;
  }
};

/**
 * Listar clientes disponibles
 */
export const getClientsList = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/config`);
    return response.data;
  } catch (error) {
    console.error('Error listando clientes:', error);
    throw error;
  }
};

/**
 * Prefetch de configuración para mejorar el tiempo de carga
 */
export const prefetchClientConfig = async (clientId) => {
  try {
    if (!clientId || configCache.has(clientId)) {
      return;
    }
    await getClientConfig(clientId);
  } catch (error) {
    // Prefetch silencioso
  }
};






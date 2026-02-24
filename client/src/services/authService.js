import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

/**
 * Realizar login
 */
export const login = async (credentials) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/login`, credentials, {
      // Permitir redirecciones y respuestas HTML
      maxRedirects: 0,
      validateStatus: (status) => status >= 200 && status < 400,
      responseType: 'text' // Cambiar a 'text' para recibir HTML si el backend lo envía
    });
    
    // Si la respuesta es HTML (redirección), devolverla tal cual
    if (typeof response.data === 'string' && response.data.includes('<!DOCTYPE html>')) {
      return response.data;
    }
    
    // Si es JSON, parsearlo
    try {
      return JSON.parse(response.data);
    } catch {
      return response.data;
    }
  } catch (error) {
    // Si el error contiene HTML (redirección), devolverlo
    if (error.response && error.response.data && typeof error.response.data === 'string' && error.response.data.includes('<!DOCTYPE html>')) {
      return error.response.data;
    }
    
    if (error.response) {
      throw error;
    }
    throw new Error('Error de conexión');
  }
};

/**
 * Verificar estado de sesión
 */
export const checkSession = async () => {
  try {
    const response = await axios.get(`${API_BASE_URL}/login/status`);
    return response.data;
  } catch (error) {
    console.error('Error verificando sesión:', error);
    return { authenticated: false };
  }
};


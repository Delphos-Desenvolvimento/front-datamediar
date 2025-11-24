import axios from 'axios';
import { useAuthStore } from '@/hooks/useAuthStore';
import { setupApiInterceptors } from './apiInterceptor';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  withCredentials: false,
});

// Interceptor para adicionar o token JWT no header Authorization
api.interceptors.request.use(config => {
  // Pega o token diretamente do localStorage usando a chave correta
  const token = localStorage.getItem('auth-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para tratar respostas e erros
api.interceptors.response.use(
  response => {
    return response;
  },
  error => {
    // Se for erro 401 (Unauthorized) ou 403 (Forbidden), fazer logout
    if (error.response?.status === 401 || error.response?.status === 403) {
      const { logout } = useAuthStore.getState();
      logout();

      // Redirecionar para a página inicial
      window.location.href = '/';
    }

    return Promise.reject(error);
  },
);

// Configurar interceptors globais para notificações
setupApiInterceptors();

export { api };
export default api;

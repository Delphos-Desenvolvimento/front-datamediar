import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useState, useEffect } from 'react';
import axios from 'axios';

// Constantes
const AUTH_TOKEN_KEY = 'auth-token';
const STORAGE_KEY = 'auth-storage';

// Obter a URL da API da variável de ambiente
const getApiBaseUrl = () => {
  const url = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  return url;
};

// Interface do usuário
interface User {
  id: string;
  name: string;
  email: string;
  role: 'MASTER' | 'ADMIN' | 'CLAIMANT' | 'MEDIATOR' | 'APPLICANT' | 'ARBITRATOR' | 'RESPONDENT';
  conflict_role?: string; // Role específico no conflito
  conflict_id?: string; // ID do conflito
  is_active: boolean;
  chamber_id?: string | null;
  chamber?: {
    id: string;
    name: string;
  } | null;
  avatar?: string;
  photo?: {
    id: string;
    photo_base64?: string;
    photo_url?: string;
    file_name?: string;
    file_size?: number;
    mime_type?: string;
    width?: number;
    height?: number;
    is_primary: boolean;
    is_active: boolean;
  } | null;
  profile?: {
    name: string;
    photos?: Array<{
      id: string;
      photo_base64?: string;
      photo_url?: string;
      file_name?: string;
      file_size?: number;
      mime_type?: string;
      width?: number;
      height?: number;
      is_primary: boolean;
      is_active: boolean;
    }>;
  };
}

// Interface do estado da autenticação
interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  checkAuth: () => Promise<void>;
  login: (user: User, token: string, rememberMe: boolean) => Promise<void>;
  logout: () => void;
  updateUser: (userData: User) => void;
}
// Criamos um store simples sem a complexidade do persist
export const useAuthStore = create<AuthState>()((set, get) => {
  // ✅ CORREÇÃO: Inicialização segura para produção
  const getInitialState = () => {
    // Verificar se estamos no cliente (não no servidor)
    if (typeof window === 'undefined') {
      return { user: null, token: null, loading: false };
    }

    try {
      // Checamos se já existe um token no localStorage
      const savedToken = localStorage.getItem(AUTH_TOKEN_KEY);

      // Tenta recuperar dados de usuário salvos
      let savedUser = null;
      try {
        const storageData = localStorage.getItem(STORAGE_KEY);
        if (storageData) {
          const parsed = JSON.parse(storageData);
          savedUser = parsed.user || null;
          // Usuário carregado do localStorage
        } else {
          // Nenhum dado encontrado no localStorage
        }
      } catch (e) {
        console.error('❌ useAuthStore - Erro ao recuperar dados salvos:', e);
      }

      // Define o token nos headers do axios se existir
      if (savedToken) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
      }

      return {
        user: savedUser,
        token: savedToken,
        loading: false,
      };
    } catch (error) {
      console.error('❌ useAuthStore - Erro na inicialização:', error);
      return { user: null, token: null, loading: false };
    }
  };

  const initialState = getInitialState();

  return {
    // Estado inicial
    user: initialState.user,
    token: initialState.token,
    loading: initialState.loading,

    // Métodos
    checkAuth: async () => {
      const { token, loading, user } = get();

      // checkAuth called

      // Evita chamadas desnecessárias se já está carregando
      if (loading) {
        // Already loading, skipping
        return;
      }

      // Se não há token, não fazer nada (usuário não está logado)
      if (!token) {
        // No token found
        set({ loading: false });
        return;
      }

      // Se há token mas não há usuário, tentar recuperar do localStorage primeiro
      if (token && !user) {
        // Token exists but no user, checking localStorage
        const savedData = localStorage.getItem(STORAGE_KEY);
        if (savedData) {
          try {
            const { user: savedUser } = JSON.parse(savedData);
            if (savedUser) {
              // Restored user from localStorage
              set({ user: savedUser, loading: false });
              return;
            }
          } catch (error) {
            console.error('❌ useAuthStore - Error parsing localStorage data:', error);
          }
        }
      }

      // Se há token e usuário, verificar se ainda é válido
      if (token && user) {
        set({ loading: true }); // Garante loading durante verificação
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        try {
          const apiUrl = getApiBaseUrl();
          const response = await axios.get(`${apiUrl}/auth/me`);

          // Preservar dados do conflito se existirem no usuário atual
          let updatedUser = {
            ...response.data,
            // Preservar conflict_role e conflict_id se existirem no usuário atual
            ...(user.conflict_role && { conflict_role: user.conflict_role }),
            ...(user.conflict_id && { conflict_id: user.conflict_id }),
          };

          // Normalizar dados da foto se necessário (mesma lógica do login)
          if (response.data.photo && (!response.data.profile || !response.data.profile.photos)) {
            updatedUser = {
              ...updatedUser,
              profile: {
                ...response.data.profile,
                photos: response.data.photo ? [response.data.photo] : [],
              },
            };
          }

          // Sempre atualiza com os dados mais recentes do servidor
          set({ user: updatedUser, loading: false });

          // Atualiza os dados salvos no localStorage com os dados mais recentes
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: updatedUser }));
        } catch (error) {
          console.error('❌ useAuthStore - Falha na autenticação:', error);
          console.error('❌ useAuthStore - Error details:', error.response?.data || error.message);
          console.error('❌ useAuthStore - Error status:', error.response?.status);

          // Só fazer logout se for erro 401 (Unauthorized) ou 403 (Forbidden)
          if (error.response?.status === 401 || error.response?.status === 403) {
            get().logout();
          } else {
            // Para outros erros (rede, servidor, etc.), apenas parar o loading
            set({ loading: false });
          }
        }
      } else {
        set({ loading: false });
      }
    },

    login: async (user, token, rememberMe) => {
      // Define o token no header do axios
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      // Salva o token no localStorage para acesso direto
      localStorage.setItem(AUTH_TOKEN_KEY, token);

      // Normalizar dados da foto se necessário
      let normalizedUser = { ...user };

      // Se o login retornou user.photo mas não user.profile.photos, converter
      if (user.photo && (!user.profile || !user.profile.photos)) {
        normalizedUser = {
          ...user,
          profile: {
            ...user.profile,
            photos: user.photo ? [user.photo] : [],
          },
        };
      }

      // Salvar dados do usuário normalizados
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: normalizedUser }));

      // Atualiza o estado do Zustand com dados normalizados
      set({ user: normalizedUser, token, loading: false });
    },

    logout: () => {
      // Remove a autorização do axios
      delete axios.defaults.headers.common['Authorization'];

      // Remove dados do localStorage
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(STORAGE_KEY);

      // Limpa o estado do Zustand
      set({ user: null, token: null, loading: false });
    },

    updateUser: userData => {
      const currentUser = get().user;

      // Preservar dados do conflito se existirem no usuário atual
      let updatedUser = {
        ...userData,
        // Preservar conflict_role e conflict_id se existirem no usuário atual
        ...(currentUser?.conflict_role && { conflict_role: currentUser.conflict_role }),
        ...(currentUser?.conflict_id && { conflict_id: currentUser.conflict_id }),
      };

      // Normalizar dados da foto se necessário (mesma lógica do login)
      if (userData.photo && (!userData.profile || !userData.profile.photos)) {
        updatedUser = {
          ...updatedUser,
          profile: {
            ...userData.profile,
            photos: userData.photo ? [userData.photo] : [],
          },
        };
      }

      set(state => ({ user: updatedUser }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: updatedUser }));
    },
  };
});

// ✅ NOVO: Hook para hidratação segura em produção
export const useAuthStoreHydrated = () => {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    // Força a hidratação após o componente montar
    setIsHydrated(true);
  }, []);

  return isHydrated;
};

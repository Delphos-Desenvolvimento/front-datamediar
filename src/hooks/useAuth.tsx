import { useState, useEffect, createContext, useContext } from 'react';
import axios from 'axios';

interface User {
  id: string;
  email: string;
  role: 'ADMIN' | 'CLAIMANT' | 'MEDIATOR';
  profile: {
    name: string;
  };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verificar se há um token salvo
    const token = localStorage.getItem('token');
    if (token) {
      // Configurar o token no axios
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      // Buscar dados do usuário
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api';

      axios
        .get(`${apiBaseUrl}/auth/me`)
        .then(response => {
          setUser(response.data);
        })
        .catch(() => {
          // Se houver erro, limpar o token e o usuário
          localStorage.removeItem('token');
          delete axios.defaults.headers.common['Authorization'];
          setUser(null);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const apiBaseUrl = import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api';

    const response = await axios.post(`${apiBaseUrl}/auth/login`, {
      email,
      password,
    });

    const { token, user } = response.data;
    localStorage.setItem('token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(user);
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

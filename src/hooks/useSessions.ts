import { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { Session, CreateSessionData, UpdateSessionData } from '@/types/session';
import { useAuthStore } from './useAuthStore';

interface UseSessionsOptions {
  conflictId?: string; // Se fornecido, busca apenas sessões deste conflito
  autoLoad?: boolean; // Se deve carregar automaticamente
}

export const useSessions = (options: UseSessionsOptions = {}) => {
  const { conflictId, autoLoad = true } = options;
  const { user } = useAuthStore();

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Buscar todas as sessões ou sessões de um conflito específico
  const fetchSessions = async () => {
    setLoading(true);
    setError(null);

    try {
      const endpoint = conflictId ? `/sessions/conflict/${conflictId}` : '/sessions';

      const response = await api.get(endpoint);
      setSessions(response.data);
    } catch (err: any) {
      console.error('Erro ao buscar sessões:', err);
      setError(err.response?.data?.message || 'Erro ao carregar sessões');
    } finally {
      setLoading(false);
    }
  };

  // Buscar sessão por ID
  const fetchSessionById = async (sessionId: string) => {
    try {
      const response = await api.get(`/sessions/${sessionId}`);
      return response.data;
    } catch (err: any) {
      console.error('Erro ao buscar sessão:', err);
      throw new Error(err.response?.data?.message || 'Erro ao buscar sessão');
    }
  };

  // Criar nova sessão
  const createSession = async (data: CreateSessionData) => {
    setLoading(true);
    setError(null);

    try {
      // Adicionar o ID do usuário logado como created_by_id
      const sessionData = {
        ...data,
        created_by_id: user?.id,
      };

      const response = await api.post(`/sessions/conflict/${data.conflict_id}`, sessionData);
      const newSession = response.data;

      setSessions(prev => [...prev, newSession]);
      return newSession;
    } catch (err: any) {
      console.error('Erro ao criar sessão:', err);
      setError(err.response?.data?.message || 'Erro ao criar sessão');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Atualizar sessão
  const updateSession = async (sessionId: string, data: UpdateSessionData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.patch(`/sessions/${sessionId}`, data);
      const updatedSession = response.data;

      setSessions(prev =>
        prev.map(session => (session.id === sessionId ? updatedSession : session)),
      );
      return updatedSession;
    } catch (err: any) {
      console.error('Erro ao atualizar sessão:', err);
      setError(err.response?.data?.message || 'Erro ao atualizar sessão');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Deletar sessão
  const deleteSession = async (sessionId: string) => {
    setLoading(true);
    setError(null);

    try {
      await api.delete(`/sessions/${sessionId}`);
      setSessions(prev => prev.filter(session => session.id !== sessionId));
    } catch (err: any) {
      console.error('Erro ao deletar sessão:', err);
      setError(err.response?.data?.message || 'Erro ao deletar sessão');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Iniciar sessão
  const startSession = async (sessionId: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post(`/sessions/${sessionId}/start`);
      const updatedSession = response.data;

      setSessions(prev =>
        prev.map(session => (session.id === sessionId ? updatedSession : session)),
      );
      return updatedSession;
    } catch (err: any) {
      console.error('Erro ao iniciar sessão:', err);
      setError(err.response?.data?.message || 'Erro ao iniciar sessão');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Concluir sessão
  const completeSession = async (sessionId: string, summary?: string, minutes?: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post(`/sessions/${sessionId}/complete`, {
        summary,
        minutes,
      });
      const updatedSession = response.data;

      setSessions(prev =>
        prev.map(session => (session.id === sessionId ? updatedSession : session)),
      );
      return updatedSession;
    } catch (err: any) {
      console.error('Erro ao concluir sessão:', err);
      setError(err.response?.data?.message || 'Erro ao concluir sessão');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Cancelar sessão
  const cancelSession = async (sessionId: string, notes?: string) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post(`/sessions/${sessionId}/cancel`, {
        notes,
      });
      const updatedSession = response.data;

      setSessions(prev =>
        prev.map(session => (session.id === sessionId ? updatedSession : session)),
      );
      return updatedSession;
    } catch (err: any) {
      console.error('Erro ao cancelar sessão:', err);
      setError(err.response?.data?.message || 'Erro ao cancelar sessão');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Buscar sessões por tipo
  const getSessionsByType = async (sessionType: string) => {
    try {
      const response = await api.get(`/sessions/type/${sessionType}`);
      return response.data;
    } catch (err: any) {
      console.error('Erro ao buscar sessões por tipo:', err);
      throw new Error(err.response?.data?.message || 'Erro ao buscar sessões por tipo');
    }
  };

  // Buscar sessões por status
  const getSessionsByStatus = async (sessionStatus: string) => {
    try {
      const response = await api.get(`/sessions/status/${sessionStatus}`);
      return response.data;
    } catch (err: any) {
      console.error('Erro ao buscar sessões por status:', err);
      throw new Error(err.response?.data?.message || 'Erro ao buscar sessões por status');
    }
  };

  // Buscar sessões por período
  const getSessionsByDateRange = async (startDate: Date, endDate: Date) => {
    try {
      const response = await api.get('/sessions/date-range', {
        params: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        },
      });
      return response.data;
    } catch (err: any) {
      console.error('Erro ao buscar sessões por período:', err);
      throw new Error(err.response?.data?.message || 'Erro ao buscar sessões por período');
    }
  };

  // Função para obter sessões de um conflito específico
  const getSessionsForConflict = (conflictId: string) => {
    if (!Array.isArray(sessions)) {
      console.warn('sessions não é um array:', sessions);
      return [];
    }
    return sessions.filter(session => session.conflict_id === conflictId);
  };

  // Carregar sessões automaticamente quando o hook é inicializado
  useEffect(() => {
    if (autoLoad) {
      fetchSessions();
    }
  }, [conflictId, autoLoad]);

  return {
    // Estado
    sessions,
    loading,
    error,

    // Ações principais
    fetchSessions,
    createSession,
    updateSession,
    deleteSession,

    // Ações de controle de sessão
    startSession,
    completeSession,
    cancelSession,

    // Buscas específicas
    fetchSessionById,
    getSessionsByType,
    getSessionsByStatus,
    getSessionsByDateRange,
    getSessionsForConflict,

    // Utilitários
    refresh: fetchSessions,
  };
};

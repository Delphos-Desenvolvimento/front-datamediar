import { api } from '@/services/api';
import { Session, CreateSessionData, UpdateSessionData } from '@/types/session';

export class SessionService {
  // Buscar todas as sessões
  static async getAllSessions(): Promise<Session[]> {
    const response = await api.get('/sessions');
    return response.data;
  }

  // Buscar sessões de um conflito específico
  static async getSessionsByConflictId(conflictId: string): Promise<Session[]> {
    const response = await api.get(`/sessions/conflict/${conflictId}`);
    return response.data;
  }

  // Buscar sessão por ID
  static async getSessionById(sessionId: string): Promise<Session> {
    const response = await api.get(`/sessions/${sessionId}`);
    return response.data;
  }

  // Criar nova sessão
  static async createSession(data: CreateSessionData): Promise<Session> {
    const response = await api.post(`/sessions/conflict/${data.conflict_id}`, data);
    return response.data;
  }

  // Atualizar sessão
  static async updateSession(sessionId: string, data: UpdateSessionData): Promise<Session> {
    const response = await api.patch(`/sessions/${sessionId}`, data);
    return response.data;
  }

  // Deletar sessão
  static async deleteSession(sessionId: string): Promise<void> {
    await api.delete(`/sessions/${sessionId}`);
  }

  // Iniciar sessão
  static async startSession(sessionId: string): Promise<Session> {
    const response = await api.post(`/sessions/${sessionId}/start`);
    return response.data;
  }

  // Concluir sessão
  static async completeSession(
    sessionId: string,
    summary?: string,
    minutes?: string,
  ): Promise<Session> {
    const response = await api.post(`/sessions/${sessionId}/complete`, {
      summary,
      minutes,
    });
    return response.data;
  }

  // Cancelar sessão
  static async cancelSession(sessionId: string, notes?: string): Promise<Session> {
    const response = await api.post(`/sessions/${sessionId}/cancel`, {
      notes,
    });
    return response.data;
  }

  // Buscar sessões por tipo
  static async getSessionsByType(sessionType: string): Promise<Session[]> {
    const response = await api.get(`/sessions/type/${sessionType}`);
    return response.data;
  }

  // Buscar sessões por status
  static async getSessionsByStatus(sessionStatus: string): Promise<Session[]> {
    const response = await api.get(`/sessions/status/${sessionStatus}`);
    return response.data;
  }

  // Buscar sessões por período
  static async getSessionsByDateRange(startDate: Date, endDate: Date): Promise<Session[]> {
    const response = await api.get('/sessions/date-range', {
      params: {
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
    });
    return response.data;
  }

  // Buscar sessões com filtros avançados
  static async getSessionsWithFilters(filters: {
    conflictId?: string;
    sessionType?: string;
    sessionStatus?: string;
    startDate?: Date;
    endDate?: Date;
    mediatorId?: string;
    arbitratorId?: string;
  }): Promise<Session[]> {
    const params = new URLSearchParams();

    if (filters.conflictId) params.append('conflictId', filters.conflictId);
    if (filters.sessionType) params.append('sessionType', filters.sessionType);
    if (filters.sessionStatus) params.append('sessionStatus', filters.sessionStatus);
    if (filters.startDate) params.append('startDate', filters.startDate.toISOString());
    if (filters.endDate) params.append('endDate', filters.endDate.toISOString());
    if (filters.mediatorId) params.append('mediatorId', filters.mediatorId);
    if (filters.arbitratorId) params.append('arbitratorId', filters.arbitratorId);

    const response = await api.get(`/sessions/filter?${params.toString()}`);
    return response.data;
  }

  // Buscar estatísticas de sessões
  static async getSessionStats(): Promise<{
    total: number;
    byType: Record<string, number>;
    byStatus: Record<string, number>;
    byMonth: Record<string, number>;
  }> {
    const response = await api.get('/sessions/stats');
    return response.data;
  }

  // Buscar próximas sessões
  static async getUpcomingSessions(limit: number = 10): Promise<Session[]> {
    const response = await api.get(`/sessions/upcoming?limit=${limit}`);
    return response.data;
  }

  // Buscar sessões do dia
  static async getTodaySessions(): Promise<Session[]> {
    const response = await api.get('/sessions/today');
    return response.data;
  }

  // Buscar sessões da semana
  static async getWeekSessions(): Promise<Session[]> {
    const response = await api.get('/sessions/week');
    return response.data;
  }

  // Buscar sessões do mês
  static async getMonthSessions(): Promise<Session[]> {
    const response = await api.get('/sessions/month');
    return response.data;
  }
}

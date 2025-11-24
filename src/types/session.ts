import { Conflict } from '../components/shared/ConflictsList';

export interface Session {
  id: string;
  conflict_id: string;
  mediator_id?: string;
  arbitrator_id?: string;
  created_by_id: string;
  session_type: SessionType;
  session_status: SessionStatus;
  scheduled_at: string;
  started_at?: string;
  ended_at?: string;
  location?: string;
  meeting_url?: string;
  meeting_id?: string;
  meeting_password?: string;
  description?: string;
  agenda?: string;
  summary?: string;
  minutes?: string;
  notes?: string;
  created_at: string;
  updated_at: string;

  // Relacionamentos
  conflict?: Conflict;
  mediator?: {
    id: string;
    email: string;
    profile?: {
      name: string;
      phone?: string;
    };
  };
  arbitrator?: {
    id: string;
    email: string;
    profile?: {
      name: string;
      phone?: string;
    };
  };
  created_by?: {
    id: string;
    email: string;
    role: string;
    profile?: {
      name: string;
      phone?: string;
    };
  };
}

export type SessionType =
  | 'PRE_MEDIATION'
  | 'MEDIATION'
  | 'ARBITRATION'
  | 'CONCILIATION'
  | 'HEARING';

export type SessionStatus =
  | 'SCHEDULED'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'POSTPONED'
  | 'NO_SHOW';

export interface CreateSessionData {
  conflict_id: string;
  mediator_id?: string;
  arbitrator_id?: string;
  created_by_id: string;
  session_type: SessionType;
  session_status?: SessionStatus;
  scheduled_at: string;
  started_at?: string;
  ended_at?: string;
  location?: string;
  meeting_url?: string;
  meeting_id?: string;
  meeting_password?: string;
  description?: string;
  agenda?: string;
  summary?: string;
  minutes?: string;
  notes?: string;
}

export interface UpdateSessionData {
  mediator_id?: string;
  arbitrator_id?: string;
  session_type?: SessionType;
  session_status?: SessionStatus;
  scheduled_at?: string;
  started_at?: string;
  ended_at?: string;
  location?: string;
  meeting_url?: string;
  meeting_id?: string;
  meeting_password?: string;
  description?: string;
  agenda?: string;
  summary?: string;
  minutes?: string;
  notes?: string;
}

// Mapeamento de tipos de sessão para etapas do andamento
export const SESSION_TYPE_TO_STAGE = {
  PRE_MEDIATION: 'Conflito Aceito',
  MEDIATION: 'Mediação em Andamento',
  ARBITRATION: 'Arbitragem em Andamento',
  CONCILIATION: 'Conciliação',
  HEARING: 'Audiência',
} as const;

// Mapeamento de status para cores
export const SESSION_STATUS_COLORS = {
  SCHEDULED: 'bg-blue-100 text-blue-800',
  CONFIRMED: 'bg-green-100 text-green-800',
  IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
  POSTPONED: 'bg-orange-100 text-orange-800',
  NO_SHOW: 'bg-gray-100 text-gray-800',
} as const;

// Mapeamento de status para labels
export const SESSION_STATUS_LABELS = {
  SCHEDULED: 'Agendada',
  CONFIRMED: 'Confirmada',
  IN_PROGRESS: 'Em Andamento',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
  POSTPONED: 'Adiada',
  NO_SHOW: 'Não Compareceu',
} as const;

// Mapeamento de tipos para labels
export const SESSION_TYPE_LABELS = {
  PRE_MEDIATION: 'Pré-Mediação',
  MEDIATION: 'Mediação',
  ARBITRATION: 'Arbitragem',
  CONCILIATION: 'Conciliação',
  HEARING: 'Audiência',
} as const;

// Função para agrupar sessões por etapa
export const groupSessionsByStage = (sessions: Session[]) => {
  const grouped: Record<string, Session[]> = {};

  sessions.forEach(session => {
    const stage = SESSION_TYPE_TO_STAGE[session.session_type];
    if (!grouped[stage]) {
      grouped[stage] = [];
    }
    grouped[stage].push(session);
  });

  return grouped;
};

// Função para ordenar sessões por data
export const sortSessionsByDate = (sessions: Session[]) => {
  return sessions.sort(
    (a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime(),
  );
};

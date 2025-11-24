import React from 'react';
import { Session, SESSION_TYPE_LABELS, SESSION_STATUS_LABELS } from '../../types/session';
import { Calendar, Edit, Play, CheckCircle, X, Clock } from 'lucide-react';
import { formatDate, formatTime, formatSessionDuration } from '../../utils/date';
import { toast } from 'react-hot-toast';

interface SessionTimelineProps {
  sessions: Session[];
  loading: boolean;
  error: string | null;
  onEditSession: (session: Session) => void;
  onStartSession: (sessionId: string) => Promise<void>;
  onCompleteSession: (sessionId: string) => Promise<void>;
  onCancelSession: (sessionId: string) => Promise<void>;
  canEditCompletedSessions?: boolean;
}

export const SessionTimeline: React.FC<SessionTimelineProps> = ({
  sessions,
  loading,
  error,
  onEditSession,
  onStartSession,
  onCompleteSession,
  onCancelSession,
  canEditCompletedSessions = false,
}) => {
  if (loading) {
    return (
      <div className="mt-3 p-2 bg-gray-50 border border-gray-200 rounded-md">
        <div className="flex items-center gap-2">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-600"></div>
          <span className="text-xs text-gray-600">Carregando sessões...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded-md">
        <span className="text-xs text-red-600">Erro ao carregar sessões: {error}</span>
      </div>
    );
  }

  if (sessions.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2">
      <div className="text-sm font-bold text-gray-800">Sessões Agendadas:</div>
      {sessions.map(session => {
        const isCompleted = session.session_status === 'COMPLETED';
        const isCancelled = session.session_status === 'CANCELLED';
        const canEdit =
          (!isCompleted && !isCancelled) ||
          ((isCompleted || isCancelled) && canEditCompletedSessions);
        const duration = formatSessionDuration(session);

        // Debug logs
        console.log('🔍 SessionTimeline Debug:', {
          sessionId: session.id,
          status: session.session_status,
          isCompleted,
          isCancelled,
          canEditCompletedSessions,
          canEdit,
        });

        return (
          <div
            key={session.id}
            onClick={() => {
              console.log('🖱️ SessionTimeline onClick:', {
                sessionId: session.id,
                status: session.session_status,
                canEdit,
                canEditCompletedSessions,
                onEditSession: typeof onEditSession,
              });
              if (canEdit) {
                console.log('✅ Chamando onEditSession');
                onEditSession(session);
              } else {
                console.log('❌ Não pode editar - canEdit é false');
              }
            }}
            className={`p-2 border rounded-md transition-colors ${
              canEdit
                ? 'bg-gray-50 border-gray-200 cursor-pointer hover:bg-gray-100'
                : 'bg-gray-100 border-gray-300 cursor-default'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <span className="text-sm font-bold text-gray-800">
                  {SESSION_TYPE_LABELS[session.session_type]}
                </span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span
                  className={`px-2 py-1 text-xs rounded-full ${
                    session.session_status === 'COMPLETED'
                      ? 'bg-green-100 text-green-800'
                      : session.session_status === 'IN_PROGRESS'
                        ? 'bg-blue-100 text-blue-800'
                        : session.session_status === 'CANCELLED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                  }`}
                >
                  {SESSION_STATUS_LABELS[session.session_status]}
                </span>
                {/* Informações sobre quem agendou a sessão */}
                {session.created_by && (
                  <div className="text-xs text-gray-500 text-right">
                    <div className="flex items-center gap-1">
                      <span className="text-purple-600 font-medium">Agendado por:</span>
                      <span>{session.created_by.profile?.name || session.created_by.email}</span>
                      <span className="text-gray-400">({session.created_by.role})</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Informações da sessão */}
            <div className="mt-1 text-xs text-gray-600">
              {formatDate(session.scheduled_at)} às {formatTime(session.scheduled_at)}
            </div>

            {/* Duração da sessão (apenas para sessões concluídas) */}
            {isCompleted && duration && (
              <div className="mt-1 flex items-center gap-1 text-xs text-green-700">
                <Clock className="h-3 w-3" />
                <span>Duração: {duration}</span>
              </div>
            )}

            {/* Local da sessão */}
            {session.location && (
              <div className="mt-1 text-xs text-gray-500">📍 {session.location}</div>
            )}

            {/* Descrição da sessão */}
            {session.description && (
              <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-md">
                <div className="text-xs font-medium text-blue-800 mb-1">Descrição:</div>
                <div className="text-xs text-blue-700">{session.description}</div>
              </div>
            )}

            {/* Resumo da sessão (apenas para sessões concluídas) */}
            {isCompleted && session.summary && (
              <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                <div className="text-xs font-medium text-green-800 mb-1">Resumo:</div>
                <div className="text-xs text-green-700">{session.summary}</div>
              </div>
            )}

            {/* Botões de ação (apenas para sessões que podem ser editadas) */}
            {canEdit && (
              <div className="flex items-center gap-1 mt-2">
                <button
                  onClick={e => {
                    e.stopPropagation();
                    onEditSession(session);
                  }}
                  className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                >
                  <Edit className="h-3 w-3" />
                  Editar
                </button>
                {session.session_status === 'SCHEDULED' && (
                  <button
                    onClick={async e => {
                      e.stopPropagation();
                      try {
                        await onStartSession(session.id);
                        toast.success('Sessão iniciada com sucesso!');
                      } catch (error) {
                        toast.error('Erro ao iniciar sessão');
                      }
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                  >
                    <Play className="h-3 w-3" />
                    Iniciar
                  </button>
                )}
                {session.session_status === 'IN_PROGRESS' && (
                  <button
                    onClick={async e => {
                      e.stopPropagation();
                      try {
                        await onCompleteSession(session.id);
                        toast.success('Sessão concluída com sucesso!');
                      } catch (error) {
                        toast.error('Erro ao concluir sessão');
                      }
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200 transition-colors"
                  >
                    <CheckCircle className="h-3 w-3" />
                    Concluir
                  </button>
                )}
                {['SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'].includes(session.session_status) && (
                  <button
                    onClick={async e => {
                      e.stopPropagation();
                      try {
                        await onCancelSession(session.id);
                        toast.success('Sessão cancelada com sucesso!');
                      } catch (error) {
                        toast.error('Erro ao cancelar sessão');
                      }
                    }}
                    className="flex items-center gap-1 px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                  >
                    <X className="h-3 w-3" />
                    Cancelar
                  </button>
                )}
              </div>
            )}

            {/* Mensagem para sessões concluídas */}
            {isCompleted && (
              <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded-md">
                <div className="text-xs text-green-700 font-medium">
                  ✅ Sessão concluída com sucesso
                </div>
              </div>
            )}

            {/* Mensagem para sessões canceladas */}
            {isCancelled && (
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
                <div className="text-xs text-red-700 font-medium">❌ Sessão cancelada</div>
                {session.notes && (
                  <div className="text-xs text-red-600 mt-1">Motivo: {session.notes}</div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

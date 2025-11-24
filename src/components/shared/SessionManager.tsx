import React, { useState } from 'react';
import { Session, groupSessionsByStage, sortSessionsByDate } from '../../types/session';
import { useSessions } from '../../hooks/useSessions';
import { SessionCard } from './SessionCard';
import { SessionModal } from './SessionModal';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Plus, Calendar, Clock, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import { formatDate, formatTime } from '../../utils/date';

import ConfirmationModal from '../Common/ConfirmationModal';

interface SessionManagerProps {
  conflictId: string;
  conflictStatus?: string;
}

export const SessionManager: React.FC<SessionManagerProps> = ({
  conflictId,
  conflictStatus,
}) => {
  const {
    sessions,
    loading,
    error,
    createSession,
    updateSession,
    deleteSession,
    startSession,
    completeSession,
    cancelSession,
  } = useSessions(conflictId);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<Session | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionToConfirm, setActionToConfirm] = useState<{
    type: 'delete' | 'start' | 'complete' | 'cancel';
    sessionId: string;
    sessionTitle: string;
  } | null>(null);

  // Agrupar sessões por etapa
  const groupedSessions = groupSessionsByStage(sessions);
  const sortedSessions = sortSessionsByDate(sessions);

  // Estatísticas
  const totalSessions = sessions.length;
  const completedSessions = sessions.filter(s => s.session_status === 'COMPLETED').length;
  const pendingSessions = sessions.filter(s => ['SCHEDULED', 'CONFIRMED'].includes(s.session_status)).length;
  const inProgressSessions = sessions.filter(s => s.session_status === 'IN_PROGRESS').length;

  const handleCreateSession = async (data: any) => {
    await createSession(data);
  };

  const handleUpdateSession = async (data: any) => {
    if (editingSession) {
      await updateSession(editingSession.id, data);
      setEditingSession(null);
    }
  };

  const handleEditSession = (session: Session) => {
    setEditingSession(session);
    setModalOpen(true);
  };

  const handleDeleteSession = (sessionId: string, sessionTitle: string) => {
    setActionToConfirm({
      type: 'delete',
      sessionId,
      sessionTitle,
    });
    setConfirmModalOpen(true);
  };

  const handleStartSession = (sessionId: string, sessionTitle: string) => {
    setActionToConfirm({
      type: 'start',
      sessionId,
      sessionTitle,
    });
    setConfirmModalOpen(true);
  };

  const handleCompleteSession = (sessionId: string, sessionTitle: string) => {
    setActionToConfirm({
      type: 'complete',
      sessionId,
      sessionTitle,
    });
    setConfirmModalOpen(true);
  };

  const handleCancelSession = (sessionId: string, sessionTitle: string) => {
    setActionToConfirm({
      type: 'cancel',
      sessionId,
      sessionTitle,
    });
    setConfirmModalOpen(true);
  };

  const confirmAction = async () => {
    if (!actionToConfirm) return;

    try {
      switch (actionToConfirm.type) {
        case 'delete':
          await deleteSession(actionToConfirm.sessionId);
          break;
        case 'start':
          await startSession(actionToConfirm.sessionId);
          break;
        case 'complete':
          await completeSession(actionToConfirm.sessionId);
          break;
        case 'cancel':
          await cancelSession(actionToConfirm.sessionId);
          break;
      }
    } catch (error) {
      console.error('Erro ao executar ação:', error);
    }

    setConfirmModalOpen(false);
    setActionToConfirm(null);
  };

  const getConfirmMessage = () => {
    if (!actionToConfirm) return '';

    switch (actionToConfirm.type) {
      case 'delete':
        return `Tem certeza que deseja excluir a sessão "${actionToConfirm.sessionTitle}"?`;
      case 'start':
        return `Deseja iniciar a sessão "${actionToConfirm.sessionTitle}"?`;
      case 'complete':
        return `Deseja finalizar a sessão "${actionToConfirm.sessionTitle}"?`;
      case 'cancel':
        return `Deseja cancelar a sessão "${actionToConfirm.sessionTitle}"?`;
      default:
        return '';
    }
  };

  if (loading && sessions.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Carregando sessões...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center text-red-600">
          <AlertCircle className="h-8 w-8 mx-auto mb-2" />
          <p>Erro ao carregar sessões: {error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header com estatísticas */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Sessões do Conflito</h3>
          <p className="text-sm text-gray-600">
            Gerencie as sessões de mediação, arbitragem e conciliação
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingSession(null);
            setModalOpen(true);
          }}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Nova Sessão
        </Button>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold">{totalSessions}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pendentes</p>
                <p className="text-2xl font-bold text-yellow-600">{pendingSessions}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Em Andamento</p>
                <p className="text-2xl font-bold text-blue-600">{inProgressSessions}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Concluídas</p>
                <p className="text-2xl font-bold text-green-600">{completedSessions}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs para diferentes visualizações */}
      <Tabs defaultValue="timeline" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="stages">Por Etapas</TabsTrigger>
          <TabsTrigger value="list">Lista</TabsTrigger>
        </TabsList>

        {/* Timeline View */}
        <TabsContent value="timeline" className="space-y-4">
          {sortedSessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Nenhuma sessão agendada</p>
              <p className="text-sm">Clique em "Nova Sessão" para começar</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedSessions.map((session, index) => (
                <div key={session.id} className="relative">
                  {index < sortedSessions.length - 1 && (
                    <div className="absolute left-6 top-16 w-0.5 h-8 bg-gray-200"></div>
                  )}
                  <SessionCard
                    session={session}
                    onEdit={handleEditSession}
                    onStart={handleStartSession}
                    onComplete={handleCompleteSession}
                    onCancel={handleCancelSession}
                    onDelete={handleDeleteSession}
                  />
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Stages View */}
        <TabsContent value="stages" className="space-y-6">
          {Object.entries(groupedSessions).map(([stage, stageSessions]) => (
            <Card key={stage}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{stage}</span>
                  <Badge variant="secondary">{stageSessions.length} sessões</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {sortSessionsByDate(stageSessions).map((session) => (
                    <SessionCard
                      key={session.id}
                      session={session}
                      onEdit={handleEditSession}
                      onStart={handleStartSession}
                      onComplete={handleCompleteSession}
                      onCancel={handleCancelSession}
                      onDelete={handleDeleteSession}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
          
          {Object.keys(groupedSessions).length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Nenhuma sessão agendada</p>
              <p className="text-sm">Clique em "Nova Sessão" para começar</p>
            </div>
          )}
        </TabsContent>

        {/* List View */}
        <TabsContent value="list" className="space-y-4">
          {sortedSessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Nenhuma sessão agendada</p>
              <p className="text-sm">Clique em "Nova Sessão" para começar</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {sortedSessions.map((session) => (
                <SessionCard
                  key={session.id}
                  session={session}
                  onEdit={handleEditSession}
                  onStart={handleStartSession}
                  onComplete={handleCompleteSession}
                  onCancel={handleCancelSession}
                  onDelete={handleDeleteSession}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal para criar/editar sessão */}
      <SessionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        session={editingSession}
        conflictId={conflictId}
        onSubmit={editingSession ? handleUpdateSession : handleCreateSession}
        loading={loading}
      />

      {/* Modal de confirmação */}
      <ConfirmationModal
        open={confirmModalOpen}
        onOpenChange={setConfirmModalOpen}
        title="Confirmar Ação"
        message={getConfirmMessage()}
        onConfirm={confirmAction}
        confirmText="Confirmar"
        cancelText="Cancelar"
      />
    </div>
  );
}; 
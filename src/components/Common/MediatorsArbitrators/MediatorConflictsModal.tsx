import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Calendar,
  Clock,
  FileText,
  Users,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';

interface Conflict {
  id: string;
  process_number?: string;
  conflict_type: string;
  description?: string;
  cause_value?: number;
  status: string;
  created_at: string;
  updated_at: string;
  submitted_by?: {
    id: string;
    email: string;
    profile?: {
      name: string;
    };
  };
  chamber?: {
    name: string;
  };
  parties?: Array<{
    id: string;
    role: string;
    user?: {
      id: string;
      email: string;
      profile?: {
        name: string;
      };
    };
  }>;
  sessions?: Array<{
    id: string;
    scheduled_date?: string;
    created_at: string;
    updated_at: string;
  }>;
  // Campos diretos da tabela conflict
  respondent_id?: string;
  claimant_id?: string;
  applicant_id?: string;
  // Campos de dados diretos do requerido
  respondent_name?: string;
  respondent_email?: string;
  respondent_document?: string;
  respondent_whatsapp?: string;
}

interface MediatorConflictsModalProps {
  isOpen: boolean;
  onClose: () => void;
  conflicts: Conflict[];
  mediatorName: string;
  mediatorRole: 'MEDIATOR' | 'ARBITRATOR';
}

const STATUS_LABELS: Record<string, string> = {
  UNDER_ANALYSIS: 'Em Análise',
  PENDING: 'Pendente',
  IN_PROGRESS: 'Em Andamento',
  ACCEPTED: 'Aceito',
  CONTACT: 'Contato',
  NOTIFICATION: 'Notificação',
  SCHEDULED: 'Agendado',
  SESSION_SCHEDULED: 'Sessão Agendada',
  SIGNATURE: 'Assinatura',
  APPROVAL: 'Aprovação',
  RESOLVED: 'Resolvido',
  COMPLETED: 'Concluído',
  CLOSED: 'Encerrado',
  CANCELED: 'Cancelado',
  ARCHIVED: 'Arquivado',
  DELETED: 'Excluído',
};

const CONFLICT_TYPE_LABELS: Record<string, string> = {
  FAMILY: 'Família',
  DEBT: 'Dívida',
  CONDOMINIUM: 'Condomínio',
  CONSUMER: 'Consumidor',
  LABOR: 'Trabalhista',
  BUSINESS: 'Empresarial',
  CONTRACTUAL: 'Contratual',
  OTHER: 'Outros',
};

const SESSION_STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'Agendada',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
  IN_PROGRESS: 'Em Andamento',
};

const getStatusColor = (status: string) => {
  const statusColors: Record<string, string> = {
    COMPLETED: 'bg-green-100 text-green-800',
    CLOSED: 'bg-gray-100 text-gray-800',
    IN_PROGRESS: 'bg-blue-100 text-blue-800',
    PENDING: 'bg-yellow-100 text-yellow-800',
    CANCELED: 'bg-red-100 text-red-800',
    CANCELLED: 'bg-red-100 text-red-800',
    SCHEDULED: 'bg-purple-100 text-purple-800',
    RESOLVED: 'bg-green-100 text-green-800',
  };
  return statusColors[status] || 'bg-gray-100 text-gray-800';
};

const getSessionStatusColor = (status: string) => {
  const statusColors: Record<string, string> = {
    COMPLETED: 'bg-green-100 text-green-800',
    SCHEDULED: 'bg-blue-100 text-blue-800',
    CANCELLED: 'bg-red-100 text-red-800',
    IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
  };
  return statusColors[status] || 'bg-gray-100 text-gray-800';
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDateOnly = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('pt-BR');
};

export const MediatorConflictsModal: React.FC<MediatorConflictsModalProps> = ({
  isOpen,
  onClose,
  conflicts,
  mediatorName,
  mediatorRole,
}) => {
  const getRequester = (conflict: Conflict) => {
    console.log('🔍 Buscando requerente para conflito:', conflict.id);
    console.log('📋 Parties disponíveis:', conflict.parties);

    const requester = conflict.parties?.find(party => party.role === 'CLAIMANT');

    console.log('✅ Requerente encontrado:', requester);
    return requester?.user?.profile?.name || requester?.user?.email || 'Não informado';
  };

  const getRespondent = (conflict: Conflict) => {
    console.log('🔍 Buscando requerido para conflito:', conflict.id);
    console.log('📋 Parties disponíveis:', conflict.parties);
    console.log(
      '🔍 Todas as parties com seus roles:',
      conflict.parties?.map(p => ({
        role: p.role,
        name: p.user?.profile?.name,
        email: p.user?.email,
      })),
    );
    console.log(
      '🔍 Roles encontrados:',
      conflict.parties?.map(p => p.role),
    );

    // Primeiro, tentar encontrar RESPONDENT nas parties
    let respondent = conflict.parties?.find(party => party.role === 'RESPONDENT');

    // Se não encontrar RESPONDENT, tentar encontrar APPLICANT (que também pode ser o requerido)
    if (!respondent) {
      respondent = conflict.parties?.find(party => party.role === 'APPLICANT');
      console.log('🔍 Não encontrou RESPONDENT, tentando APPLICANT:', respondent);
    }

    // Se ainda não encontrar, verificar se há respondent_id nos campos diretos
    console.log('🔍 Verificando campos diretos do conflito:', {
      respondent_id: conflict.respondent_id,
      claimant_id: conflict.claimant_id,
      applicant_id: conflict.applicant_id,
    });

    if (!respondent && conflict.respondent_id) {
      console.log('🔍 Não encontrou nas parties, mas há respondent_id:', conflict.respondent_id);
      // Aqui você poderia fazer uma busca adicional para pegar os dados do usuário pelo ID
      // Por enquanto, vamos retornar o ID
      return `ID: ${conflict.respondent_id}`;
    }

    console.log('✅ Requerido encontrado:', respondent);
    console.log('🔍 Requerido user data:', respondent?.user);
    console.log('🔍 Requerido profile data:', respondent?.user?.profile);

    return respondent?.user?.profile?.name || respondent?.user?.email || 'Não informado';
  };

  const getSessionInfo = (sessions: Conflict['sessions']) => {
    if (!sessions || sessions.length === 0) {
      return { hasSessions: false, sessionInfo: null };
    }

    const latestSession = sessions[sessions.length - 1];
    return {
      hasSessions: true,
      sessionInfo: {
        total: sessions.length,
        latest: latestSession,
        // Como não temos status, vamos mostrar apenas o total
        completed: 0,
        scheduled: sessions.length,
        cancelled: 0,
      },
    };
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Conflitos de {mediatorName} ({mediatorRole === 'MEDIATOR' ? 'Mediador' : 'Árbitro'})
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {conflicts.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">
                  Nenhum conflito encontrado para este{' '}
                  {mediatorRole === 'MEDIATOR' ? 'mediador' : 'árbitro'}.
                </p>
              </CardContent>
            </Card>
          ) : (
            conflicts.map(conflict => {
              const sessionData = getSessionInfo(conflict.sessions);

              return (
                <Card key={conflict.id} className="border-l-4 border-l-blue-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          {conflict.process_number || `Conflito #${conflict.id.slice(-8)}`}
                        </CardTitle>
                        <p className="text-sm text-gray-600 mt-1">
                          {CONFLICT_TYPE_LABELS[conflict.conflict_type] || conflict.conflict_type}
                        </p>
                      </div>
                      <Badge className={getStatusColor(conflict.status)}>
                        {STATUS_LABELS[conflict.status] || conflict.status}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Informações básicas */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="h-4 w-4 text-gray-500" />
                          <span className="font-medium text-sm">Requerente:</span>
                        </div>
                        <p className="text-sm text-gray-700">{getRequester(conflict)}</p>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <Users className="h-4 w-4 text-gray-500" />
                          <span className="font-medium text-sm">Requerido:</span>
                        </div>
                        <p className="text-sm text-gray-700">{getRespondent(conflict)}</p>
                      </div>
                    </div>

                    <Separator />

                    {/* Valor da causa */}
                    {conflict.cause_value && (
                      <div className="flex items-center gap-2">
                        <DollarSign className="h-4 w-4 text-green-600" />
                        <span className="font-medium text-sm">Valor da Causa:</span>
                        <span className="text-green-600 font-semibold">
                          {formatCurrency(conflict.cause_value)}
                        </span>
                      </div>
                    )}

                    {/* Informações de sessões */}
                    {sessionData.hasSessions && (
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-3">
                          <Calendar className="h-4 w-4 text-blue-600" />
                          <span className="font-medium text-sm text-blue-800">
                            Informações das Sessões ({sessionData.sessionInfo.total} total)
                          </span>
                        </div>

                        <div className="text-center mb-3">
                          <div className="text-2xl font-bold text-blue-600">
                            {sessionData.sessionInfo.total}
                          </div>
                          <div className="text-sm text-gray-600">Sessões Cadastradas</div>
                        </div>

                        {sessionData.sessionInfo.latest && (
                          <div className="bg-white p-3 rounded border">
                            <div className="flex items-center gap-2 mb-2">
                              <Clock className="h-4 w-4 text-gray-500" />
                              <span className="font-medium text-sm">Última Sessão:</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                              <div>
                                <span className="text-gray-600">Status:</span>
                                <Badge
                                  className={`ml-2 ${getSessionStatusColor(sessionData.sessionInfo.latest.status)}`}
                                >
                                  {SESSION_STATUS_LABELS[sessionData.sessionInfo.latest.status] ||
                                    sessionData.sessionInfo.latest.status}
                                </Badge>
                              </div>
                              {sessionData.sessionInfo.latest.scheduled_date && (
                                <div>
                                  <span className="text-gray-600">Data/Hora:</span>
                                  <span className="ml-2 font-medium">
                                    {formatDate(sessionData.sessionInfo.latest.scheduled_date)}
                                  </span>
                                </div>
                              )}
                              <div>
                                <span className="text-gray-600">Criada em:</span>
                                <span className="ml-2 font-medium">
                                  {formatDateOnly(sessionData.sessionInfo.latest.created_at)}
                                </span>
                              </div>
                              <div>
                                <span className="text-gray-600">Atualizada em:</span>
                                <span className="ml-2 font-medium">
                                  {formatDateOnly(sessionData.sessionInfo.latest.updated_at)}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Data de criação */}
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="h-4 w-4" />
                      <span>Criado em: {formatDateOnly(conflict.created_at)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        <div className="flex justify-end pt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600 transition-colors"
          >
            Fechar
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/utils/permissions';
import { getPriorityRole } from '@/utils/roleUtils';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  FileText,
  Calendar,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Scale,
  Briefcase,
  Activity,
} from 'lucide-react';

interface DashboardStats {
  total_conflicts: number;
  active_conflicts: number;
  completed_conflicts: number;
  pending_sessions: number;
  total_sessions: number;
  completed_sessions: number;
  mediation_conflicts: number;
  arbitration_conflicts: number;
  monthly_resolutions: number;
  average_resolution_time: number;
}

interface RecentConflict {
  id: string;
  process_number: string;
  conflict_type: string;
  status: string;
  created_at: string;
  claimant_name?: string;
  respondent_name?: string;
  cause_value?: number;
}

interface UpcomingSession {
  id: string;
  conflict_id: string;
  session_type: string;
  scheduled_at: string;
  status: string;
  conflict: {
    process_number: string;
    conflict_type: string;
    claimant_name?: string;
    respondent_name?: string;
  };
}

export default function MediatorArbitratorDashboard() {
  console.log('🔍 MediatorArbitratorDashboard - Componente renderizando');

  const { user } = useAuthStore();
  console.log('🔍 MediatorArbitratorDashboard - User:', user);
  const { hasPermission } = usePermissions();
  const priorityRole = getPriorityRole(user);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentConflicts, setRecentConflicts] = useState<RecentConflict[]>([]);
  const [upcomingSessions, setUpcomingSessions] = useState<UpcomingSession[]>([]);
  const [loading, setLoading] = useState(true);

  console.log('🔍 MediatorArbitratorDashboard - User:', user);
  console.log('🔍 MediatorArbitratorDashboard - Priority Role:', priorityRole);
  console.log('🔍 MediatorArbitratorDashboard - Has Permission:', hasPermission);

  // Verificar permissões
  const canViewDashboard = hasPermission(PERMISSIONS.MEDIATOR_ARBITRATOR_VIEW);
  const canManageConflicts = hasPermission(PERMISSIONS.MEDIATOR_ARBITRATOR_MANAGE);
  const canViewReports = hasPermission(PERMISSIONS.MEDIATOR_ARBITRATOR_REPORTS);

  console.log('🔍 MediatorArbitratorDashboard - Permissões:');
  console.log('  - canViewDashboard:', canViewDashboard);
  console.log('  - canManageConflicts:', canManageConflicts);
  console.log('  - canViewReports:', canViewReports);
  console.log('  - PERMISSIONS.MEDIATOR_ARBITRATOR_VIEW:', PERMISSIONS.MEDIATOR_ARBITRATOR_VIEW);

  // Verificação mais flexível - permitir acesso baseado no role também
  const hasRoleAccess =
    priorityRole === 'MEDIATOR' ||
    priorityRole === 'ARBITRATOR' ||
    priorityRole === 'MASTER' ||
    priorityRole === 'ADMIN';
  const hasPermissionAccess = canViewDashboard;

  console.log('🔍 MediatorArbitratorDashboard - Verificação de acesso:');
  console.log('  - hasRoleAccess:', hasRoleAccess);
  console.log('  - hasPermissionAccess:', hasPermissionAccess);
  console.log('  - Final access:', hasRoleAccess || hasPermissionAccess);

  useEffect(() => {
    console.log('🔍 MediatorArbitratorDashboard - useEffect triggered');
    console.log('🔍 MediatorArbitratorDashboard - canViewDashboard:', canViewDashboard);
    console.log('🔍 MediatorArbitratorDashboard - hasRoleAccess:', hasRoleAccess);

    if (canViewDashboard || hasRoleAccess) {
      console.log('🔍 MediatorArbitratorDashboard - Fetching dashboard data');
      fetchDashboardData();
    } else {
      console.log('🔍 MediatorArbitratorDashboard - No access, not fetching data');
    }
  }, [canViewDashboard, hasRoleAccess]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Dados simulados enquanto os endpoints não existem
      console.log('🔍 MediatorArbitratorDashboard - Usando dados simulados');

      // Simular estatísticas
      setStats({
        total_conflicts: 5,
        active_conflicts: 3,
        completed_conflicts: 2,
        pending_sessions: 1,
        total_sessions: 8,
        completed_sessions: 6,
        mediation_conflicts: 3,
        arbitration_conflicts: 2,
        monthly_resolutions: 2,
        average_resolution_time: 45,
      });

      // Simular conflitos recentes
      setRecentConflicts([
        {
          id: '1',
          process_number: '2025.08.001.M',
          conflict_type: 'BUSINESS',
          status: 'UNDER_ANALYSIS',
          created_at: new Date().toISOString(),
          claimant_name: 'João Silva',
          respondent_name: 'Maria Santos',
          cause_value: 15000,
        },
      ]);

      // Simular sessões próximas
      setUpcomingSessions([
        {
          id: '1',
          conflict_id: '1',
          session_type: 'MEDIATION',
          scheduled_at: new Date(Date.now() + 86400000).toISOString(), // amanhã
          status: 'SCHEDULED',
          conflict: {
            process_number: '2025.08.001.M',
            conflict_type: 'BUSINESS',
            claimant_name: 'João Silva',
            respondent_name: 'Maria Santos',
          },
        },
      ]);

      console.log('✅ MediatorArbitratorDashboard - Dados simulados carregados');
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
      toast.error('Erro ao carregar dados do dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value?: number) => {
    if (!value) return 'R$ 0,00';
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString('pt-BR');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'UNDER_ANALYSIS':
        return 'bg-blue-100 text-blue-800';
      case 'ACCEPTED':
        return 'bg-green-100 text-green-800';
      case 'SCHEDULED':
        return 'bg-purple-100 text-purple-800';
      case 'SESSION_SCHEDULED':
        return 'bg-orange-100 text-orange-800';
      case 'RESOLVED':
        return 'bg-green-100 text-green-800';
      case 'CANCELED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'Pendente';
      case 'UNDER_ANALYSIS':
        return 'Em Análise';
      case 'ACCEPTED':
        return 'Aceito';
      case 'SCHEDULED':
        return 'Agendado';
      case 'SESSION_SCHEDULED':
        return 'Sessão Agendada';
      case 'RESOLVED':
        return 'Resolvido';
      case 'CANCELED':
        return 'Cancelado';
      default:
        return status;
    }
  };

  const getConflictTypeLabel = (type: string) => {
    const types: Record<string, string> = {
      FAMILY: 'Família',
      DEBT: 'Dívida',
      CONDOMINIUM: 'Condomínio',
      CONSUMER: 'Consumidor',
      LABOR: 'Trabalhista',
      BUSINESS: 'Empresarial',
      CONTRACTUAL: 'Contratual',
      OTHER: 'Outro',
    };
    return types[type] || type;
  };

  if (!hasRoleAccess && !hasPermissionAccess) {
    return (
      <div className="w-full px-6 py-8">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <div className="text-yellow-800 font-medium mb-2">Acesso Negado</div>
          <div className="text-yellow-700 text-sm">
            Você não tem permissão para acessar o dashboard de Mediador/Árbitro.
          </div>
          <div className="text-yellow-600 text-xs mt-2">
            Role: {priorityRole} | Permissão: {canViewDashboard ? 'Sim' : 'Não'}
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="w-full px-6 py-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-600 flex items-center gap-2">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-amber-500 border-t-transparent"></div>
            Carregando dashboard...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full px-6 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Dashboard do {priorityRole === 'MEDIATOR' ? 'Mediador' : 'Árbitro'}
        </h1>
        <p className="text-gray-600">
          Gerencie seus conflitos, sessões e acompanhe suas atividades
        </p>
      </div>

      {/* Estatísticas Principais */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Conflitos</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_conflicts}</div>
              <p className="text-xs text-muted-foreground">{stats.active_conflicts} ativos</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Sessões</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_sessions}</div>
              <p className="text-xs text-muted-foreground">{stats.pending_sessions} pendentes</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resoluções</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.completed_conflicts}</div>
              <p className="text-xs text-muted-foreground">{stats.monthly_resolutions} este mês</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tempo Médio</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.average_resolution_time}</div>
              <p className="text-xs text-muted-foreground">dias para resolução</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Estatísticas Detalhadas */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scale className="h-5 w-5" />
                Tipos de Conflito
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Mediações</span>
                  <Badge variant="secondary">{stats.mediation_conflicts}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Arbitragens</span>
                  <Badge variant="secondary">{stats.arbitration_conflicts}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Atividade Recente
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Sessões Concluídas</span>
                  <Badge variant="outline">{stats.completed_sessions}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Taxa de Sucesso</span>
                  <Badge variant="outline">
                    {stats.total_conflicts > 0
                      ? Math.round((stats.completed_conflicts / stats.total_conflicts) * 100)
                      : 0}
                    %
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Conflitos Recentes */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Conflitos Recentes
            </CardTitle>
            <CardDescription>Últimos conflitos atribuídos a você</CardDescription>
          </CardHeader>
          <CardContent>
            {recentConflicts.length > 0 ? (
              <div className="space-y-4">
                {recentConflicts.map(conflict => (
                  <div
                    key={conflict.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">{conflict.process_number}</span>
                        <Badge className={getStatusColor(conflict.status)}>
                          {getStatusLabel(conflict.status)}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                        {getConflictTypeLabel(conflict.conflict_type)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {conflict.claimant_name} vs {conflict.respondent_name}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {formatCurrency(conflict.cause_value)}
                      </div>
                      <div className="text-xs text-gray-500">{formatDate(conflict.created_at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Nenhum conflito recente</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Próximas Sessões */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Próximas Sessões
            </CardTitle>
            <CardDescription>Sessões agendadas para os próximos dias</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingSessions.length > 0 ? (
              <div className="space-y-4">
                {upcomingSessions.map(session => (
                  <div
                    key={session.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">
                          {session.conflict.process_number}
                        </span>
                        <Badge variant="outline">
                          {session.session_type === 'MEDIATION' ? 'Mediação' : 'Arbitragem'}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600">
                        {getConflictTypeLabel(session.conflict.conflict_type)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {session.conflict.claimant_name} vs {session.conflict.respondent_name}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {formatDateTime(session.scheduled_at)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {session.status === 'SCHEDULED' ? 'Agendada' : session.status}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>Nenhuma sessão agendada</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Ações Rápidas */}
      <div className="mt-8">
        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
            <CardDescription>Acesse rapidamente as funcionalidades principais</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center gap-2"
                onClick={() => (window.location.href = '/mediator-arbitrator/conflicts')}
              >
                <FileText className="h-6 w-6" />
                <span>Gerenciar Conflitos</span>
              </Button>

              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center gap-2"
                onClick={() => (window.location.href = '/mediator-arbitrator/sessions')}
              >
                <Calendar className="h-6 w-6" />
                <span>Agendar Sessões</span>
              </Button>

              <Button
                variant="outline"
                className="h-20 flex flex-col items-center justify-center gap-2"
                onClick={() => (window.location.href = '/mediator-arbitrator/reports')}
              >
                <TrendingUp className="h-6 w-6" />
                <span>Relatórios</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

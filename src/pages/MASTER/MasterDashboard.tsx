import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import { TrendingUp, Calendar, FileText, Users, UserCheck, UserX } from 'lucide-react';

interface LeadStats {
  totalLeads: number;
  confirmedLeads: number;
  pendingLeads: number;
  totalCauseValue: number;
  averageCauseValue: number;
  conversionRate: number;
  leadsByStatus: Array<{ status: string; _count: { status: number } }>;
}

interface UserStats {
  solicitantes: number;
  requerentes: number;
  requeridos: number;
  mediadores: number;
  arbitros: number;
}

interface ConflictWithRequester {
  id: string;
  respondent_name: string;
  respondent_email: string;
  respondent_whatsapp: string;
  conflict_type: string;
  cause_value: number | null;
  status: string;
  created_at: string;
  description: string;
  submitted_by?: {
    id: string;
    email: string;
    profile?: {
      name: string;
      photo?: {
        photo_base64?: string;
      };
      photos?: Array<{
        id: string;
        photo_base64: string;
        is_primary: boolean;
        is_active: boolean;
      }>;
    };
  };
  documents: Array<{
    id: string;
    name: string;
    url: string;
    type?: string;
    size?: number;
  }>;
  respondent_document?: string;
  respondent_document_type?: string;
}

interface GroupedRequester {
  name: string;
  email: string;
  photo?: string;
  conflicts: ConflictWithRequester[];
  totalValue: number;
  totalConflicts: number;
  activeConflicts: number;
  resolvedConflicts: number;
}

interface DashboardData {
  conflictsByMonth: Array<{ month: string; total: number }>;
  leadsConverted: { total: number; percentage: number; trend: number };
  scheduledHearings: { total: number; thisMonth: number; nextMonth: number };
  agreementsVsArbitrations: { agreements: number; arbitrations: number; total: number };
  averageResolutionTime: { days: number; trend: number };
  usageByState: Array<{ state: string; conflicts: number; leads: number; hearings: number }>;
  performanceMetrics: {
    totalConflicts: number;
    activeConflicts: number;
    resolvedConflicts: number;
    totalRevenue: number;
    averageCaseValue: number;
  };
}

const MasterDashboard: React.FC = () => {
  try {
    const [leadStats, setLeadStats] = useState<LeadStats | null>(null);
    const [userStats, setUserStats] = useState<UserStats>({
      solicitantes: 45,
      requerentes: 67,
      requeridos: 89,
      mediadores: 12,
      arbitros: 8,
    });
    const [clientsWithConflicts, setClientsWithConflicts] = useState<ConflictWithRequester[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Dados mockados para o dashboard
    const [data, setData] = useState<DashboardData>({
      conflictsByMonth: [],
      leadsConverted: { total: 0, percentage: 0, trend: 0 },
      scheduledHearings: { total: 0, thisMonth: 0, nextMonth: 0 },
      agreementsVsArbitrations: { agreements: 0, arbitrations: 0, total: 0 },
      averageResolutionTime: { days: 0, trend: 0 },
      usageByState: [],
      performanceMetrics: {
        totalConflicts: 0,
        activeConflicts: 0,
        resolvedConflicts: 0,
        totalRevenue: 0,
        averageCaseValue: 0,
      },
    });

    // Initial state

    // Buscar dados dos leads
    const fetchLeadStats = async () => {
      try {
        setLoading(true);
        const response = await api.get('/leads/dashboard/stats');
        setLeadStats(response.data);
      } catch (error) {
        console.error('Erro ao carregar estatísticas dos leads:', error);
        setError('Erro ao carregar dados dos leads');
      } finally {
        setLoading(false);
      }
    };

    // Buscar dados dos participantes dos leads
    const fetchUserStats = async () => {
      try {
        const response = await api.get('/leads/dashboard/participants');
        setUserStats(response.data);
      } catch (error) {
        console.error('❌ Erro ao carregar estatísticas de participantes:', error);
        // Não vamos mostrar erro para usuários, apenas usar dados mockados
      }
    };

    // Buscar conflitos com informações dos requerentes
    const fetchClientsWithConflicts = async () => {
      try {
        const response = await api.get('/conflicts/dashboard/requerentes');
        setClientsWithConflicts(response.data);
      } catch (error) {
        console.error('❌ Erro ao carregar conflitos com requerentes:', error);
        setClientsWithConflicts([]);
      }
    };

    useEffect(() => {
      const fetchData = async () => {
        await Promise.all([fetchLeadStats(), fetchUserStats(), fetchClientsWithConflicts()]);
      };
      fetchData();
    }, []);

    // Função helper para traduzir tipos de conflito
    const translateConflictType = (type: string) => {
      const translations: Record<string, string> = {
        LABOR: 'Trabalhista',
        CIVIL: 'Cível',
        CONSUMER: 'Consumidor',
        FAMILY: 'Família',
        CONDOMINIUM: 'Condomínio',
        BUSINESS: 'Empresarial',
        CONTRACTUAL: 'Contratual',
        DEBT: 'Dívida',
        OTHER: 'Outro',
        COMMERCIAL: 'Comercial',
        ADMINISTRATIVE: 'Administrativo',
        ENVIRONMENTAL: 'Ambiental',
        INTELLECTUAL_PROPERTY: 'Propriedade Intelectual',
        TAX: 'Tributário',
        CRIMINAL: 'Criminal',
        CONTRACT: 'Contrato',
        PROPERTY: 'Propriedade',
        INHERITANCE: 'Herança',
        DIVORCE: 'Divórcio',
        CUSTODY: 'Guarda',
        ALIMONY: 'Pensão Alimentícia',
        EMPLOYMENT: 'Trabalho',
        WORKPLACE_ACCIDENT: 'Acidente de Trabalho',
        UNFAIR_DISMISSAL: 'Demissão Injusta',
        OVERTIME: 'Horas Extras',
        SALARY: 'Salário',
        BENEFITS: 'Benefícios',
        DISCRIMINATION: 'Discriminação',
        HARASSMENT: 'Assédio',
      };
      return translations[type] || type.replace('_', ' ');
    };

    // Função helper para traduzir status
    const translateStatus = (status: string) => {
      const translations: Record<string, string> = {
        PENDING: 'Pendente',
        UNDER_ANALYSIS: 'Aceito',
        SCHEDULED: 'Agendado',
        RESOLVED: 'Resolvido',
        CANCELED: 'Cancelado',
      };
      return translations[status] || status;
    };

    // Função helper para traduzir tipos de documento
    const translateDocumentType = (type: string) => {
      const translations: Record<string, string> = {
        CPF: 'CPF',
        CNPJ: 'CNPJ',
        RG: 'RG',
        PASSPORT: 'Passaporte',
        OTHER: 'Outro',
      };
      return translations[type] || type;
    };

    const StatCard = ({
      title,
      value,
      icon: Icon,
      trend,
      subtitle,
    }: {
      title: string;
      value: string | number;
      icon: React.ComponentType<{ className?: string }>;
      trend?: number;
      subtitle?: string;
    }) => {
      try {
        return (
          <div className="relative overflow-hidden border-0 shadow-lg bg-gradient-to-br from-white to-gray-50 hover:shadow-xl transition-all duration-300 rounded-lg p-6">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-full -translate-y-16 translate-x-16 opacity-20"></div>
            <div className="flex flex-row items-center justify-between space-y-0 pb-4 relative z-10">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                {title}
              </h3>
              <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
                <Icon className="h-5 w-5 text-white" />
              </div>
            </div>
            <div className="relative z-10">
              <div className="text-4xl font-black text-gray-900 mb-2 tracking-tight">{value}</div>
              {trend && (
                <div
                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold ${
                    trend > 0
                      ? 'bg-green-100 text-green-800 border border-green-200'
                      : 'bg-red-100 text-red-800 border border-red-200'
                  }`}
                >
                  <span className={`mr-1 ${trend > 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {trend > 0 ? '↗' : '↘'}
                  </span>
                  {trend > 0 ? '+' : ''}
                  {trend}%
                </div>
              )}
              {subtitle && <p className="text-sm text-gray-600 font-medium mt-2">{subtitle}</p>}
            </div>
          </div>
        );
      } catch (error) {
        console.error('Error rendering StatCard in MasterDashboard:', error);
        return (
          <div className="relative overflow-hidden border-0 shadow-lg bg-gradient-to-br from-white to-gray-50 hover:shadow-xl transition-all duration-300 rounded-lg p-6">
            <div className="flex flex-row items-center justify-between space-y-0 pb-4 relative z-10">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Erro</h3>
              <div className="p-2 bg-gradient-to-br from-red-500 to-red-600 rounded-lg">
                <span className="h-5 w-5 text-white">!</span>
              </div>
            </div>
            <div className="relative z-10">
              <div className="text-4xl font-black text-gray-900 mb-2 tracking-tight">0</div>
              <p className="text-sm text-gray-600 font-medium mt-2">Erro ao carregar dados</p>
            </div>
          </div>
        );
      }
    };

    return (
      <div className="space-y-6" data-testid="master-dashboard">
        {console.log('🔍 MasterDashboard - Rendering main content')}
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-black text-gray-900 mb-2 tracking-tight">
              Dashboard Master
            </h1>
            <p className="text-lg text-gray-600 font-medium">Visão geral completa do sistema</p>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Carregando dados...</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Main Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total de Conflitos (Leads)"
            value={leadStats?.totalLeads || 0}
            icon={FileText}
            trend={12}
          />
          <StatCard
            title="Leads Convertidos (Clientes)"
            value={leadStats?.confirmedLeads || 0}
            icon={TrendingUp}
            subtitle={`${leadStats?.conversionRate || 0}% taxa de conversão`}
          />
          <StatCard
            title="Audiências Marcadas"
            value={data.scheduledHearings.total}
            icon={Calendar}
            subtitle={`${data.scheduledHearings.thisMonth} este mês`}
          />
          <StatCard
            title="Conflitos de Leads"
            value={`R$ ${(leadStats?.totalCauseValue || 0).toLocaleString('pt-BR')}`}
            icon={FileText}
            subtitle="Valor total dos conflitos"
          />
        </div>

        {/* Charts Section */}
        <div className="space-y-8">
          {/* Seção Conflitos */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-6">
              <div className="w-1 h-8 bg-blue-600 rounded-full"></div>
              <h2 className="text-2xl font-black text-gray-900">Conflitos</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Lista de Clientes com Conflitos */}
              <div className="border-0 shadow-lg bg-gradient-to-br from-white to-blue-50 rounded-lg p-6">
                <div className="mb-4">
                  <h3 className="text-lg font-black text-gray-900">Conflitos Registrados</h3>
                  <p className="text-sm text-gray-600">
                    Conflitos ativos com informações dos requerentes
                  </p>

                  {/* Resumo Estatístico */}
                  {clientsWithConflicts.length > 0 && (
                    <div className="mt-4 grid grid-cols-3 gap-4 p-4 bg-blue-50 rounded-lg">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-blue-600">
                          {(() => {
                            const groupedByRequester = clientsWithConflicts.reduce(
                              (acc, conflict) => {
                                const requesterKey =
                                  conflict.submitted_by?.email ||
                                  conflict.respondent_email ||
                                  'unknown';
                                if (!acc[requesterKey]) {
                                  acc[requesterKey] = true;
                                }
                                return acc;
                              },
                              {} as Record<string, boolean>,
                            );
                            return Object.keys(groupedByRequester).length;
                          })()}
                        </p>
                        <p className="text-xs text-gray-600">Requerentes</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-600">
                          {clientsWithConflicts.length}
                        </p>
                        <p className="text-xs text-gray-600">Total de Conflitos</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-purple-600">
                          R${' '}
                          {clientsWithConflicts
                            .reduce((total, conflict) => total + (conflict.cause_value || 0), 0)
                            .toLocaleString('pt-BR')}
                        </p>
                        <p className="text-xs text-gray-600">Valor Total dos Conflitos</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {clientsWithConflicts.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <div className="mb-4">
                        <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3">
                          <svg
                            className="w-8 h-8 text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                            />
                          </svg>
                        </div>
                        <p className="text-gray-500 font-medium">
                          Nenhum conflito registrado encontrado
                        </p>
                        <p className="text-gray-400 text-sm mt-1">
                          Os conflitos aparecerão aqui quando forem registrados
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(() => {
                        // Agrupar conflitos por requerente
                        const groupedByRequester = clientsWithConflicts.reduce(
                          (acc, conflict) => {
                            const requesterKey =
                              conflict.submitted_by?.email ||
                              conflict.respondent_email ||
                              'unknown';
                            const requesterName =
                              conflict.submitted_by?.profile?.name ||
                              conflict.respondent_name ||
                              'Requerente';
                            const requesterEmail =
                              conflict.submitted_by?.email || conflict.respondent_email || '';
                            const requesterPhoto =
                              conflict.submitted_by?.profile?.photos &&
                              conflict.submitted_by.profile.photos.length > 0
                                ? conflict.submitted_by.profile.photos.find(
                                    p => p.is_primary && p.is_active,
                                  )?.photo_base64
                                : undefined;

                            if (!acc[requesterKey]) {
                              acc[requesterKey] = {
                                name: requesterName,
                                email: requesterEmail,
                                photo: requesterPhoto,
                                conflicts: [],
                                totalValue: 0,
                                totalConflicts: 0,
                                activeConflicts: 0,
                                resolvedConflicts: 0,
                              };
                            }

                            acc[requesterKey].conflicts.push(conflict);
                            acc[requesterKey].totalValue += conflict.cause_value || 0;
                            acc[requesterKey].totalConflicts += 1;

                            if (conflict.status === 'UNDER_ANALYSIS') {
                              acc[requesterKey].activeConflicts += 1;
                            } else if (conflict.status === 'RESOLVED') {
                              acc[requesterKey].resolvedConflicts += 1;
                            }

                            return acc;
                          },
                          {} as Record<string, GroupedRequester>,
                        );

                        // Converter para array e ordenar por valor total
                        const requesterList = Object.values(groupedByRequester).sort(
                          (a, b) => b.totalValue - a.totalValue,
                        );

                        return requesterList.map((requester, index) => (
                          <div
                            key={index}
                            className="bg-white rounded-lg border border-gray-200 hover:shadow-md transition-shadow overflow-hidden"
                          >
                            {/* Header do Requerente */}
                            <div className="flex items-center justify-between p-4 border-b border-gray-100">
                              <div className="flex items-center space-x-3">
                                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                                  {requester.photo ? (
                                    <img
                                      src={`data:image/jpeg;base64,${requester.photo}`}
                                      alt={requester.name}
                                      className="w-12 h-12 rounded-full object-cover"
                                    />
                                  ) : (
                                    requester.name.charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">{requester.name}</p>
                                  <p className="text-sm text-gray-500">{requester.email}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-lg font-bold text-blue-600">
                                  R$ {requester.totalValue.toLocaleString('pt-BR')}
                                </p>
                                <p className="text-sm text-gray-600">
                                  {requester.totalConflicts} conflito
                                  {requester.totalConflicts !== 1 ? 's' : ''}
                                </p>
                              </div>
                            </div>

                            {/* Estatísticas do Requerente */}
                            <div className="p-4 bg-gray-50">
                              <div className="grid grid-cols-3 gap-4 mb-3">
                                <div className="text-center">
                                  <p className="text-2xl font-bold text-blue-600">
                                    {requester.totalConflicts}
                                  </p>
                                  <p className="text-xs text-gray-600">Total</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-2xl font-bold text-yellow-600">
                                    {requester.activeConflicts}
                                  </p>
                                  <p className="text-xs text-gray-600">Aceito</p>
                                </div>
                                <div className="text-center">
                                  <p className="text-2xl font-bold text-green-600">
                                    {requester.resolvedConflicts}
                                  </p>
                                  <p className="text-xs text-gray-600">Resolvidos</p>
                                </div>
                              </div>

                              {/* Lista de Conflitos do Requerente */}
                              <div className="space-y-2">
                                <p className="text-sm font-medium text-gray-700 mb-2">
                                  Conflitos do Requerente:
                                </p>
                                {requester.conflicts
                                  .slice(0, 3)
                                  .map((conflict: ConflictWithRequester) => (
                                    <div
                                      key={conflict.id}
                                      className="flex justify-between items-center p-2 bg-white rounded border border-gray-200"
                                    >
                                      <div>
                                        <p className="text-sm font-medium text-gray-900 capitalize">
                                          {translateConflictType(conflict.conflict_type)}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                          {new Date(conflict.created_at).toLocaleDateString(
                                            'pt-BR',
                                          )}
                                        </p>
                                      </div>
                                      <div className="text-right">
                                        <p className="text-sm font-semibold text-gray-900">
                                          R$ {(conflict.cause_value || 0).toLocaleString('pt-BR')}
                                        </p>
                                        <span
                                          className={`text-xs px-2 py-1 rounded-full ${
                                            conflict.status === 'UNDER_ANALYSIS'
                                              ? 'bg-yellow-100 text-yellow-800'
                                              : conflict.status === 'RESOLVED'
                                                ? 'bg-green-100 text-green-800'
                                                : conflict.status === 'SCHEDULED'
                                                  ? 'bg-blue-100 text-blue-800'
                                                  : 'bg-gray-100 text-gray-800'
                                          }`}
                                        >
                                          {translateStatus(conflict.status)}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                {requester.conflicts.length > 3 && (
                                  <p className="text-xs text-gray-500 text-center">
                                    +{requester.conflicts.length - 3} mais conflitos
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ));
                      })()}
                    </div>
                  )}
                </div>

                {/* Botão Ver Todos */}
                {clientsWithConflicts.length > 0 && (
                  <div className="mt-4 text-center">
                    <button className="inline-flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors">
                      <svg
                        className="w-4 h-4 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                      Ver Todos os Conflitos
                    </button>
                  </div>
                )}
              </div>

              {/* Status dos Conflitos */}
              <div className="border-0 shadow-lg bg-gradient-to-br from-white to-green-50 rounded-lg p-6">
                <div className="mb-4">
                  <h3 className="text-lg font-black text-gray-900">Status dos Conflitos</h3>
                </div>
                <div>
                  <div className="space-y-6">
                    <div className="flex justify-between items-center p-3 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg border border-yellow-200">
                      <span className="text-lg font-semibold text-gray-700">Pendentes</span>
                      <span className="text-lg px-3 py-1 bg-gray-100 text-gray-800 rounded-full font-semibold">
                        {leadStats?.pendingLeads || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                      <span className="text-lg font-semibold text-gray-700">Confirmados</span>
                      <span className="text-lg px-3 py-1 bg-green-600 text-white rounded-full font-semibold">
                        {leadStats?.confirmedLeads || 0}
                      </span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                      <span className="text-lg font-semibold text-gray-700">Taxa de Conversão</span>
                      <span className="text-lg px-3 py-1 bg-white text-blue-600 border border-blue-200 rounded-full font-semibold">
                        {leadStats?.conversionRate || 0}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Seção Performance */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-6">
              <div className="w-1 h-8 bg-purple-600 rounded-full"></div>
              <h2 className="text-2xl font-black text-gray-900">Performance</h2>
            </div>

            <div className="border-0 shadow-lg bg-gradient-to-br from-white to-gray-50 rounded-lg p-6">
              <div className="mb-4">
                <h3 className="text-xl font-black text-gray-900">Métricas de Performance</h3>
              </div>
              <div>
                <div className="space-y-6">
                  <div className="flex justify-between items-center p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                    <span className="text-lg font-semibold text-gray-700">
                      Valor Médio por Caso
                    </span>
                    <span className="text-2xl font-black text-blue-600">
                      R$ {(leadStats?.averageCauseValue || 0).toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-100">
                    <span className="text-lg font-semibold text-gray-700">
                      Taxa de Conversão de Leads
                    </span>
                    <span className="text-2xl font-black text-green-600">
                      {leadStats?.conversionRate || 0}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-gradient-to-r from-purple-50 to-violet-50 rounded-xl border border-purple-100">
                    <span className="text-lg font-semibold text-gray-700">Taxa de Acordos</span>
                    <span className="text-2xl font-black text-purple-600">
                      {(
                        (data.agreementsVsArbitrations.agreements /
                          data.agreementsVsArbitrations.total) *
                        100
                      ).toFixed(1)}
                      %
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Seção Participantes dos Leads */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 mb-6">
              <div className="w-1 h-8 bg-indigo-600 rounded-full"></div>
              <h2 className="text-2xl font-black text-gray-900">Participantes dos Leads</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard
                title="Solicitantes"
                value={userStats.solicitantes}
                icon={Users}
                subtitle="Participantes solicitantes únicos"
              />
              <StatCard
                title="Requerentes"
                value={userStats.requerentes}
                icon={UserCheck}
                subtitle="Participantes requerentes únicos"
              />
              <StatCard
                title="Requeridos"
                value={userStats.requeridos}
                icon={UserX}
                subtitle="Participantes requeridos únicos"
              />
            </div>
          </div>
        </div>
      </div>
    );
  } catch (error) {
    console.error('Erro inesperado no MasterDashboard:', error);
    return (
      <div className="flex items-center justify-center py-8">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-red-800 font-semibold">
            Ocorreu um erro inesperado ao carregar o dashboard. Tente novamente mais tarde.
          </p>
          <p className="text-red-600 text-sm mt-2">
            {error instanceof Error ? error.message : String(error)}
          </p>
        </div>
      </div>
    );
  }
};

export default MasterDashboard;

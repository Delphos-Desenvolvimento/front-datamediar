import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';
import {
  Users,
  Gavel,
  Building2,
  TrendingUp,
  DollarSign,
  Clock,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
  PieChart,
  Pie,
  LineChart,
  Line,
} from 'recharts';
import { useAuthStore } from '@/hooks/useAuthStore';

interface User {
  id: string;
  email: string;
  role: string;
  chamber_id?: string;
  profile?: {
    name: string;
  };
}

interface Chamber {
  id: string;
  name: string;
  description?: string;
}

interface Lead {
  id: string;
  status: 'PENDING' | 'CONFIRMED' | 'DISCARDED';
  conflict_type: string;
  cause_value?: number;
  created_at: string;
  claimant_name: string;
  respondent_name?: string;
}

interface Conflict {
  id: string;
  status: string;
  conflict_type: string;
  cause_value?: number;
  created_at: string;
}

interface DashboardStats {
  totalLeads: number;
  totalClients: number;
  totalConflicts: number;
  totalValue: number;
  averageValue: number;
  conversionRate: number;
  leadsByStatus: { PENDING: number; CONFIRMED: number; DISCARDED: number };
  conflictsByStatus: { PENDING: number; UNDER_ANALYSIS: number; RESOLVED: number };
  leadsByType: { [key: string]: number };
  conflictsByType: { [key: string]: number };
  monthlyLeads: Array<{ month: string; count: number }>;
  monthlyConflicts: Array<{ month: string; count: number }>;
}

export default function AdminDashboard() {
  const { user } = useAuthStore();
  const [chamber, setChamber] = useState<Chamber | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Buscar dados da câmara do usuário logado
  const fetchChamberData = useCallback(async () => {
    if (!user?.chamber_id) {
      setError('Usuário não está associado a uma câmara');
      setLoading(false);
      return;
    }

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // ✅ OTIMIZAÇÃO: Executar todas as requisições em paralelo
      const [
        chamberResponse,
        leadsResponse,
        leadsStatsResponse,
        usersResponse,
        conflictsStatsResponse,
      ] = await Promise.all([
        // Buscar informações da câmara
        axios.get(`${apiBaseUrl}/chambers/${user.chamber_id}`),

        // Buscar leads da câmara
        axios.get(`${apiBaseUrl}/leads?chamber_id=${user.chamber_id}`),

        // Buscar estatísticas de leads
        axios.get(`${apiBaseUrl}/leads/dashboard/stats?chamber_id=${user.chamber_id}`),

        // Buscar usuários da câmara
        axios.get(`${apiBaseUrl}/users/filter?role=CLIENT&chamber_id=${user.chamber_id}`),

        // ✅ OTIMIZAÇÃO: Usar endpoint super otimizado para estatísticas do Dashboard
        axios.get(`${apiBaseUrl}/conflicts/dashboard/stats?chamber_id=${user.chamber_id}`),
      ]);

      // Processar dados das respostas
      const chamber = chamberResponse.data;
      const leads: Lead[] = leadsResponse.data || []; // API retorna array direto
      const leadsStats = leadsStatsResponse.data;
      const clients = usersResponse.data || [];
      const conflictsStats = conflictsStatsResponse.data; // ✅ OTIMIZAÇÃO: Usar estatísticas pré-calculadas

      // Dados processados com sucesso

      // Atualizar estados
      setChamber(chamber);

      // ✅ OTIMIZAÇÃO: Processar estatísticas usando dados otimizados
      const processStats = (
        leads: Lead[],
        conflictsStats: {
          total: number;
          by_status: { [key: string]: number };
          by_type: { [key: string]: number };
          total_value: number;
          average_value: number;
        },
        clients: Array<{ id: string; email: string; role: string }>,
        leadsStats: {
          totalCauseValue?: number;
          averageCauseValue?: number;
          conversionRate?: number;
        },
      ): DashboardStats => {
        // Processando estatísticas otimizadas

        // Contar leads por status
        const leadsByStatus = { PENDING: 0, CONFIRMED: 0, DISCARDED: 0 };
        leads.forEach(lead => {
          if (lead.status === 'PENDING') leadsByStatus.PENDING++;
          else if (lead.status === 'CONFIRMED') leadsByStatus.CONFIRMED++;
          else if (lead.status === 'DISCARDED') leadsByStatus.DISCARDED++;
        });

        // Leads processados por status

        // ✅ OTIMIZAÇÃO: Usar estatísticas de conflitos pré-calculadas
        const conflictsByStatus = {
          PENDING: conflictsStats.by_status.PENDING || 0,
          UNDER_ANALYSIS: conflictsStats.by_status.UNDER_ANALYSIS || 0,
          RESOLVED: conflictsStats.by_status.RESOLVED || 0,
        };

        // Contar por tipo de conflito (leads ainda precisam ser processados)
        const leadsByType: { [key: string]: number } = {};
        leads.forEach(lead => {
          leadsByType[lead.conflict_type] = (leadsByType[lead.conflict_type] || 0) + 1;
        });

        // ✅ OTIMIZAÇÃO: Usar tipos de conflitos pré-calculados
        const conflictsByType = conflictsStats.by_type;

        // ✅ OTIMIZAÇÃO: Usar valores pré-calculados
        const totalValue = conflictsStats.total_value;
        const averageValue = conflictsStats.average_value;
        const conversionRate =
          leads.length > 0 ? (leadsByStatus.CONFIRMED / leads.length) * 100 : 0;

        // Dados mensais (últimos 6 meses) - apenas para leads (conflitos não precisam)
        const monthlyLeads = getMonthlyData(leads, 'created_at');
        // ✅ OTIMIZAÇÃO: Criar dados mensais vazios para conflitos (não crítico para Dashboard)
        const monthlyConflicts = Array.from({ length: 6 }, (_, i) => {
          const date = new Date();
          date.setMonth(date.getMonth() - (5 - i));
          return {
            month: date.toLocaleDateString('pt-BR', { month: 'short' }),
            count: 0,
          };
        });

        return {
          totalLeads: leads.length,
          totalClients: clients.length,
          totalConflicts: conflictsStats.total, // ✅ OTIMIZAÇÃO: Usar total pré-calculado
          totalValue,
          averageValue,
          conversionRate,
          leadsByStatus,
          conflictsByStatus,
          leadsByType,
          conflictsByType,
          monthlyLeads,
          monthlyConflicts,
        };
      };

      const processedStats = processStats(leads, conflictsStats, clients, leadsStats);
      setStats(processedStats);
    } catch (error) {
      console.error('Erro ao buscar dados da câmara:', error);
      setError('Erro ao carregar dados do dashboard');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const getMonthlyData = (data: Lead[] | Conflict[], dateField: string) => {
    const months = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = date.toLocaleDateString('pt-BR', { month: 'short' });

      const count = data.filter(item => {
        const itemDate = new Date(item[dateField]);
        return (
          itemDate.getMonth() === date.getMonth() && itemDate.getFullYear() === date.getFullYear()
        );
      }).length;

      months.push({ month: monthName, count });
    }

    return months;
  };

  useEffect(() => {
    fetchChamberData();
  }, [user, fetchChamberData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
        <span className="ml-3 text-gray-600">Carregando dashboard...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 font-medium">{error}</p>
        </div>
      </div>
    );
  }

  if (!chamber) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Câmara não encontrada</p>
        </div>
      </div>
    );
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const conflictTypeLabels: { [key: string]: string } = {
    FAMILY: 'Família',
    DEBT: 'Dívida',
    CONDOMINIUM: 'Condomínio',
    CONSUMER: 'Consumidor',
    LABOR: 'Trabalhista',
    BUSINESS: 'Empresarial',
    CONTRACTUAL: 'Contratual',
    OTHER: 'Outro',
  };

  const leadsData = [
    { name: 'Pendentes', value: stats?.leadsByStatus.PENDING || 0, color: '#F59E0B' },
    { name: 'Confirmados', value: stats?.leadsByStatus.CONFIRMED || 0, color: '#10B981' },
    { name: 'Arquivados', value: stats?.leadsByStatus.DISCARDED || 0, color: '#EF4444' },
  ];

  const conflictsData = [
    { name: 'Pendentes', value: stats?.conflictsByStatus.PENDING || 0, color: '#F59E0B' },
    { name: 'Em Análise', value: stats?.conflictsByStatus.UNDER_ANALYSIS || 0, color: '#3B82F6' },
    { name: 'Resolvidos', value: stats?.conflictsByStatus.RESOLVED || 0, color: '#10B981' },
  ];

  const leadsByTypeData = Object.entries(stats?.leadsByType || {}).map(([type, count]) => ({
    name: conflictTypeLabels[type] || type,
    value: count,
  }));

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center gap-4">
          <Building2 className="w-8 h-8 text-blue-500" />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{chamber.name}</h1>
            {chamber.description && <p className="text-gray-600 mt-1">{chamber.description}</p>}
          </div>
        </div>
      </div>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<Gavel className="w-6 h-6 text-yellow-500" />}
          title="Total de Leads"
          value={stats?.totalLeads || 0}
          subtitle="Candidatos a mediação"
          color="yellow"
        />
        <StatCard
          icon={<Users className="w-6 h-6 text-blue-500" />}
          title="Total de Clientes"
          value={stats?.totalClients || 0}
          subtitle="Usuários cadastrados"
          color="blue"
        />
        <StatCard
          icon={<CheckCircle className="w-6 h-6 text-green-500" />}
          title="Conflitos Ativos"
          value={stats?.totalConflicts || 0}
          subtitle="Processos em andamento"
          color="green"
        />
        <StatCard
          icon={<DollarSign className="w-6 h-6 text-purple-500" />}
          title="Valor Total"
          value={formatCurrency(stats?.totalValue || 0)}
          subtitle="Soma dos conflitos"
          color="purple"
        />
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MetricCard
          title="Taxa de Conversão"
          value={`${(stats?.conversionRate || 0).toFixed(1)}%`}
          subtitle="Leads confirmados"
          icon={<TrendingUp className="w-5 h-5" />}
          color="green"
        />
        <MetricCard
          title="Valor Médio"
          value={formatCurrency(stats?.averageValue || 0)}
          subtitle="Por conflito"
          icon={<DollarSign className="w-5 h-5" />}
          color="blue"
        />
        <MetricCard
          title="Tempo Médio"
          value="15 dias"
          subtitle="Resolução"
          icon={<Clock className="w-5 h-5" />}
          color="yellow"
        />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Leads por Status */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Leads por Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={leadsData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {leadsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Gráfico de Conflitos por Status */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Conflitos por Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={conflictsData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
              >
                {conflictsData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Gráfico de Leads por Tipo */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Leads por Tipo de Conflito</h3>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={leadsByTypeData}>
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Gráfico de Evolução Mensal */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Evolução de Leads (Últimos 6 meses)
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stats?.monthlyLeads || []}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#3B82F6" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            Evolução de Conflitos (Últimos 6 meses)
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stats?.monthlyConflicts || []}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#10B981" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  subtitle: string;
  color: 'yellow' | 'blue' | 'green' | 'purple';
}

function StatCard({ icon, title, value, subtitle, color }: StatCardProps) {
  const colorClasses = {
    yellow: 'bg-yellow-50 text-yellow-600',
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        </div>
        <div className={`p-3 rounded-full ${colorClasses[color]}`}>{icon}</div>
      </div>
    </div>
  );
}

interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  color: 'yellow' | 'blue' | 'green' | 'purple';
}

function MetricCard({ title, value, subtitle, icon, color }: MetricCardProps) {
  const colorClasses = {
    yellow: 'bg-yellow-50 text-yellow-600',
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>{icon}</div>
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-lg font-bold text-gray-900">{value}</p>
        </div>
      </div>
      <p className="text-xs text-gray-500">{subtitle}</p>
    </div>
  );
}

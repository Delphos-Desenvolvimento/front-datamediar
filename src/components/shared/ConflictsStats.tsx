import React from 'react';
import { DollarSign, BarChart3, Target, Tag } from 'lucide-react';

// Interface para os dados dos conflitos
export interface Conflict {
  id: string;
  status: string;
  conflict_type: string;
  cause_value?: number;
  created_at: string;
  updated_at: string;
}

export interface ConflictsStatsProps {
  conflicts: Conflict[]; // Todos os conflitos que atendem aos filtros (não paginados)
  allConflicts?: Conflict[]; // Todos os conflitos para estatísticas gerais
  className?: string;
  // ✅ NOVO: Dados agregados do backend para estatísticas otimizadas
  aggregatedStats?: {
    total: number;
    total_value: number;
    by_status: { [key: string]: number };
    by_type: { [key: string]: number };
  };
}

// Função para formatar valores monetários
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

// Função para formatar percentual
const formatPercentage = (value: number): string => {
  return `${Math.round(value)}%`;
};

// Mapeamento de status para labels em português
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

// Mapeamento de tipos para labels em português
const TYPE_LABELS: Record<string, string> = {
  FAMILY: 'Família',
  DEBT: 'Dívida',
  CONDOMINIUM: 'Condomínio',
  CONSUMER: 'Consumidor',
  LABOR: 'Trabalhista',
  BUSINESS: 'Empresarial',
  CONTRACTUAL: 'Contratual',
  OTHER: 'Outros',
};

export default function ConflictsStats({
  conflicts,
  allConflicts,
  aggregatedStats,
  className = '',
}: ConflictsStatsProps) {
  console.log('🔍 ConflictsStats - Props recebidos:', {
    conflictsLength: conflicts?.length || 0,
    allConflictsLength: allConflicts?.length || 0,
    aggregatedStats: aggregatedStats,
    conflicts: conflicts,
    allConflicts: allConflicts,
  });

  // ✅ CORREÇÃO: Se há conflitos filtrados, SEMPRE usar eles (ignorar aggregatedStats)
  // Se não há conflitos filtrados, usar dados gerais
  const hasFilteredData = conflicts.length > 0;
  const statsData = hasFilteredData ? conflicts : allConflicts || [];

  // Para dados filtrados: SEMPRE calcular localmente
  // Para dados gerais: usar dados agregados do backend se disponíveis
  const totalValue = hasFilteredData
    ? statsData.reduce((sum, conflict) => sum + (conflict.cause_value || 0), 0)
    : aggregatedStats?.total_value ||
      statsData.reduce((sum, conflict) => sum + (conflict.cause_value || 0), 0);

  const totalCount = hasFilteredData
    ? statsData.length
    : aggregatedStats?.total || statsData.length;

  console.log('🔍 ConflictsStats - statsData:', {
    length: statsData?.length || 0,
    totalCount: totalCount,
    totalValue: totalValue,
    data: statsData,
  });

  // ✅ CORREÇÃO: Para dados filtrados, SEMPRE calcular localmente; para dados gerais, usar agregados
  const statusDistribution = hasFilteredData
    ? statsData.reduce(
        (acc, conflict) => {
          const status = conflict.status;
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      )
    : aggregatedStats?.by_status ||
      statsData.reduce(
        (acc, conflict) => {
          const status = conflict.status;
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      );

  console.log('🔍 ConflictsStats - statusDistribution:', statusDistribution);

  // ✅ CORREÇÃO: Para dados filtrados, SEMPRE calcular localmente; para dados gerais, usar agregados
  const resolvedCount = hasFilteredData
    ? statsData.filter(
        conflict => conflict.status === 'RESOLVED' || conflict.status === 'COMPLETED',
      ).length
    : aggregatedStats?.by_status
      ? (aggregatedStats.by_status['RESOLVED'] || 0) + (aggregatedStats.by_status['COMPLETED'] || 0)
      : statsData.filter(
          conflict => conflict.status === 'RESOLVED' || conflict.status === 'COMPLETED',
        ).length;

  const resolutionRate = totalCount > 0 ? (resolvedCount / totalCount) * 100 : 0;

  console.log('🔍 ConflictsStats - resolutionRate:', {
    resolvedCount,
    resolutionRate,
    totalConflicts: totalCount,
  });

  // ✅ CORREÇÃO: Para dados filtrados, SEMPRE calcular localmente; para dados gerais, usar agregados
  const typeDistribution = hasFilteredData
    ? statsData.reduce(
        (acc, conflict) => {
          const type = conflict.conflict_type;
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      )
    : aggregatedStats?.by_type ||
      statsData.reduce(
        (acc, conflict) => {
          const type = conflict.conflict_type;
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      );

  console.log('🔍 ConflictsStats - typeDistribution:', typeDistribution);

  // Ordenar status por quantidade (maior primeiro)
  const sortedStatus = Object.entries(statusDistribution)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3); // Mostrar apenas os 3 principais

  // Ordenar tipos por quantidade (maior primeiro)
  const sortedTypes = Object.entries(typeDistribution)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6); // Mostrar até 6 tipos principais

  console.log('🔍 ConflictsStats - sortedStatus:', sortedStatus);
  console.log('🔍 ConflictsStats - sortedTypes:', sortedTypes);

  // Indicador se está mostrando dados filtrados
  // Agora conflicts contém TODOS os conflitos filtrados (não paginados)
  const isShowingFilteredData = hasFilteredData && conflicts.length !== (allConflicts?.length || 0);

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 ${className}`}>
      {/* Indicador de dados filtrados */}
      {isShowingFilteredData && (
        <div className="col-span-full mb-2">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="text-sm font-medium text-blue-800">
                📊 Estatísticas baseadas nos {conflicts.length} conflitos filtrados
              </span>
            </div>
          </div>
        </div>
      )}
      {/* Card 1: Valor Total */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Valor Total</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalValue)}</p>
            <p className="text-xs text-gray-500">Baseado em {totalCount} conflitos</p>
          </div>
          <div className="p-3 bg-green-100 rounded-full">
            <DollarSign className="h-6 w-6 text-green-600" />
          </div>
        </div>
      </div>

      {/* Card 2: Status dos Conflitos */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-gray-600">Status</p>
          <div className="p-2 bg-blue-100 rounded-full">
            <BarChart3 className="h-5 w-5 text-blue-600" />
          </div>
        </div>
        <div className="space-y-2">
          {sortedStatus.length > 0 ? (
            sortedStatus.map(([status, count]) => (
              <div key={status} className="flex justify-between items-center">
                <span className="text-sm text-gray-600">{STATUS_LABELS[status] || status}</span>
                <span className="text-sm font-semibold text-gray-900">{count}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500">Nenhum status encontrado</p>
          )}
        </div>
      </div>

      {/* Card 3: Taxa de Resolução */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">Taxa de Resolução</p>
            <p className="text-2xl font-bold text-gray-900">{formatPercentage(resolutionRate)}</p>
            <p className="text-xs text-gray-500">
              {resolvedCount} de {totalCount} conflitos
            </p>
          </div>
          <div className="p-3 bg-purple-100 rounded-full">
            <Target className="h-6 w-6 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Card 4: Tipos de Conflito */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-gray-600">Tipos</p>
          <div className="p-2 bg-orange-100 rounded-full">
            <Tag className="h-5 w-5 text-orange-600" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {sortedTypes.length > 0 ? (
            sortedTypes.map(([type, count]) => (
              <div key={type} className="flex justify-between items-center">
                <span className="text-sm text-gray-600">{TYPE_LABELS[type] || type}</span>
                <span className="text-sm font-semibold text-gray-900">{count}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-gray-500 col-span-2">Nenhum tipo encontrado</p>
          )}
        </div>
      </div>
    </div>
  );
}

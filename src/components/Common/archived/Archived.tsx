/**
 * Archived - Componente OTIMIZADO para listar conflitos arquivados
 *
 * ✅ NOVA IMPLEMENTAÇÃO:
 * - Endpoint específico: /conflicts/archived
 * - Uma única chamada API
 * - Busca otimizada com filtros
 * - Paginação eficiente
 * - Mostra apenas conflitos ENCERRADOS (CLOSED)
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { getPriorityRole } from '@/utils/roleUtils';
import {
  Archive,
  FileText,
  Calendar,
  DollarSign,
  User,
  Building2,
  Eye,
  Search,
  Filter,
  Scale,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Interface para conflito arquivado
interface ArchivedConflict {
  id: string;
  status: 'CLOSED'; // Apenas conflitos encerrados
  conflict_type:
    | 'FAMILY'
    | 'DEBT'
    | 'CONDOMINIUM'
    | 'CONSUMER'
    | 'LABOR'
    | 'BUSINESS'
    | 'CONTRACTUAL'
    | 'OTHER';
  description: string;
  created_at: string;
  updated_at: string;
  submitted_by_id: string;
  cause_value?: number;
  process_number?: string;
  resolution_type?: 'MEDIATION' | 'ARBITRATION';

  // Relacionamentos
  chamber?: {
    id: string;
    name: string;
  };
  submitted_by?: {
    id: string;
    email: string;
    profile?: {
      name: string;
    };
  };
  parties?: Array<{
    id: string;
    role: 'CLAIMANT' | 'RESPONDENT' | 'MEDIATOR' | 'ARBITRATOR' | 'SECRETARY' | 'APPLICANT';
    user?: {
      id: string;
      email: string;
      profile?: {
        name: string;
      };
    };
  }>;
}

interface ArchivedProps {
  className?: string;
}

// Função para formatar data
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Função para formatar valor monetário
function formatCurrency(value?: number): string {
  if (!value) return 'Não informado';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

// Função para obter cor do status
function getStatusColor(status: string): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'CLOSED':
      return 'bg-red-100 text-red-800 border-red-200';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200';
  }
}

// Função para obter cor do tipo
function getTypeColor(type: string): string {
  switch (type) {
    case 'FAMILY':
      return 'bg-pink-100 text-pink-800';
    case 'DEBT':
      return 'bg-red-100 text-red-800';
    case 'CONDOMINIUM':
      return 'bg-blue-100 text-blue-800';
    case 'CONSUMER':
      return 'bg-yellow-100 text-yellow-800';
    case 'LABOR':
      return 'bg-purple-100 text-purple-800';
    case 'BUSINESS':
      return 'bg-indigo-100 text-indigo-800';
    case 'CONTRACTUAL':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

// Função para obter nome do tipo
function getTypeName(type: string): string {
  switch (type) {
    case 'FAMILY':
      return 'Família';
    case 'DEBT':
      return 'Dívida';
    case 'CONDOMINIUM':
      return 'Condomínio';
    case 'CONSUMER':
      return 'Consumidor';
    case 'LABOR':
      return 'Trabalhista';
    case 'BUSINESS':
      return 'Empresarial';
    case 'CONTRACTUAL':
      return 'Contratual';
    case 'OTHER':
      return 'Outro';
    default:
      return type;
  }
}

export default function Archived({ className }: ArchivedProps) {
  const { user } = useAuthStore();
  const [conflicts, setConflicts] = useState<ArchivedConflict[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);

  const itemsPerPage = 10;
  const priorityRole = getPriorityRole(user);

  // ✅ NOVA IMPLEMENTAÇÃO: Função otimizada para buscar conflitos arquivados
  const fetchArchivedConflicts = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // ✅ NOVO: Usar endpoint específico para conflitos arquivados
      const apiUrl = import.meta.env.VITE_API_URL;
      const queryParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
      });

      // Adicionar filtros específicos por papel
      if (priorityRole === 'MEDIATOR') {
        queryParams.append('mediator_id', user.id);
      } else if (priorityRole === 'ARBITRATOR') {
        queryParams.append('arbitrator_id', user.id);
      } else if (priorityRole === 'APPLICANT') {
        queryParams.append('applicant_id', user.id);
      } else if (priorityRole === 'ADMIN' && user.chamber_id) {
        queryParams.append('chamber_id', user.chamber_id);
      }

      // Adicionar filtros de busca
      if (searchInput.trim()) {
        queryParams.append('search', searchInput.trim());
      }

      if (typeFilter && typeFilter !== 'ALL') {
        queryParams.append('type', typeFilter);
      }

      // Debug: Verificar token
      const token = localStorage.getItem('auth-token');
      console.log('🔍 Archived - Token disponível:', token ? 'Sim' : 'Não');
      console.log(
        '🔍 Archived - Token (primeiros 50 chars):',
        token ? token.substring(0, 50) + '...' : 'N/A',
      );
      console.log(
        '🔍 Archived - URL completa:',
        `${apiUrl}/conflicts/archived?${queryParams.toString()}`,
      );

      const response = await fetch(`${apiUrl}/conflicts/archived?${queryParams.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Erro ao buscar conflitos arquivados: ${response.status}`);
      }

      const data = await response.json();

      setConflicts(data.data || []);
      setTotalPages(data.pagination?.totalPages || 0);
      setTotalItems(data.pagination?.totalItems || 0);

      console.log('✅ Archived - Conflitos carregados:', {
        total: data.pagination?.totalItems || 0,
        conflicts: data.data?.length || 0,
        currentPage,
      });
    } catch (err) {
      console.error('❌ Archived - Erro ao buscar conflitos:', err);
      setError(err instanceof Error ? err.message : 'Erro desconhecido');
      setConflicts([]);
      setTotalPages(0);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  }, [user?.id, priorityRole, currentPage, searchInput, typeFilter]);

  // ✅ OTIMIZAÇÃO: Debounce para busca
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(1); // Reset para primeira página ao buscar
      fetchArchivedConflicts();
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchInput, typeFilter]);

  // ✅ OTIMIZAÇÃO: Carregar dados quando página muda
  useEffect(() => {
    fetchArchivedConflicts();
  }, [currentPage]);

  // Função para limpar filtros
  const clearFilters = () => {
    setSearchInput('');
    setTypeFilter('ALL');
    setCurrentPage(1);
  };

  // Função para obter nome da parte
  const getPartyName = (conflict: ArchivedConflict, role: string): string => {
    const party = conflict.parties?.find(p => p.role === role);
    return party?.user?.profile?.name || party?.user?.email || 'Não informado';
  };

  // Função para obter email da parte
  const getPartyEmail = (conflict: ArchivedConflict, role: string): string => {
    const party = conflict.parties?.find(p => p.role === role);
    return party?.user?.email || 'Não informado';
  };

  // Função para obter WhatsApp da parte
  const getPartyWhatsApp = (conflict: ArchivedConflict, role: string): string => {
    const party = conflict.parties?.find(p => p.role === role);
    return (party?.user?.profile as any)?.whatsapp || 'Não informado';
  };

  // Função para obter documento da parte
  const getPartyDocument = (conflict: ArchivedConflict, role: string): string => {
    const party = conflict.parties?.find(p => p.role === role);
    return (party?.user?.profile as any)?.document || 'Não informado';
  };

  // Função para obter mediador/árbitro
  const getMediatorArbitrator = (conflict: ArchivedConflict): string => {
    const mediator = conflict.parties?.find(p => p.role === 'MEDIATOR');
    const arbitrator = conflict.parties?.find(p => p.role === 'ARBITRATOR');

    if (arbitrator) {
      return arbitrator.user?.profile?.name || arbitrator.user?.email || 'Não informado';
    }
    if (mediator) {
      return mediator.user?.profile?.name || mediator.user?.email || 'Não informado';
    }

    return 'Não atribuído';
  };

  // Função para obter tipo de resolução
  const getResolutionType = (conflict: ArchivedConflict): string => {
    const arbitrator = conflict.parties?.find(p => p.role === 'ARBITRATOR');
    const mediator = conflict.parties?.find(p => p.role === 'MEDIATOR');

    if (arbitrator) return 'Arbitragem';
    if (mediator) return 'Mediação';

    return 'Não definido';
  };

  // Função para navegar entre páginas
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  // Renderizar loading
  if (loading) {
    return (
      <div className={cn('flex items-center justify-center min-h-96', className)}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500 mx-auto mb-4"></div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Carregando conflitos encerrados...
          </h3>
          <p className="text-gray-600">Aguarde enquanto buscamos os dados</p>
        </div>
      </div>
    );
  }

  // Renderizar erro
  if (error) {
    return (
      <div className={cn('flex items-center justify-center min-h-96', className)}>
        <div className="text-center">
          <Archive className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Erro ao carregar</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={fetchArchivedConflicts}
            className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <Archive className="h-8 w-8 text-amber-500" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Conflitos Encerrados</h1>
              <p className="text-gray-600">
                {totalItems} conflito{totalItems !== 1 ? 's' : ''} encerrado
                {totalItems !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Filtros */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Busca */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome, email, documento..."
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
            />
          </div>

          {/* Filtro por tipo */}
          <select
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-transparent"
          >
            <option value="ALL">Todos os tipos</option>
            <option value="FAMILY">Família</option>
            <option value="DEBT">Dívida</option>
            <option value="CONDOMINIUM">Condomínio</option>
            <option value="CONSUMER">Consumidor</option>
            <option value="LABOR">Trabalhista</option>
            <option value="BUSINESS">Empresarial</option>
            <option value="CONTRACTUAL">Contratual</option>
            <option value="OTHER">Outro</option>
          </select>

          {/* Botão limpar filtros */}
          <button
            onClick={clearFilters}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center space-x-2"
          >
            <Filter className="h-4 w-4" />
            <span>Limpar Filtros</span>
          </button>
        </div>
      </div>

      {/* Lista de conflitos */}
      {conflicts.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <Archive className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Nenhum conflito encerrado encontrado
          </h3>
          <p className="text-gray-600">
            {searchInput || typeFilter !== 'ALL'
              ? 'Tente ajustar os filtros de busca'
              : 'Não há conflitos encerrados no momento'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Solicitante
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Requerente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Requerido
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo/Valor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Jud
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data/Mediador
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {conflicts.map(conflict => (
                  <tr key={conflict.id} className="hover:bg-gray-50">
                    {/* Solicitante */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0">
                          <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                            <User className="h-4 w-4 text-amber-600" />
                          </div>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {conflict.submitted_by?.profile?.name || 'Não informado'}
                          </div>
                          <div className="text-sm text-gray-500">
                            {conflict.submitted_by?.email || 'Email não informado'}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Requerente */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {getPartyName(conflict, 'CLAIMANT')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {getPartyEmail(conflict, 'CLAIMANT')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {getPartyWhatsApp(conflict, 'CLAIMANT')}
                      </div>
                      <div className="mt-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          REQUERENTE
                        </span>
                      </div>
                    </td>

                    {/* Requerido */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {getPartyName(conflict, 'RESPONDENT')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {getPartyEmail(conflict, 'RESPONDENT')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {getPartyWhatsApp(conflict, 'RESPONDENT')}
                      </div>
                      <div className="mt-1">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          REQUERIDO
                        </span>
                      </div>
                    </td>

                    {/* Tipo/Valor */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {getTypeName(conflict.conflict_type)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {formatCurrency(conflict.cause_value)}
                      </div>
                      <div className="mt-1">
                        <span
                          className={cn(
                            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                            getTypeColor(conflict.conflict_type),
                          )}
                        >
                          {getTypeName(conflict.conflict_type)}
                        </span>
                      </div>
                    </td>

                    {/* Descrição */}
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-xs truncate">
                        {conflict.description || 'Sem descrição'}
                      </div>
                    </td>

                    {/* Jud */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {conflict.process_number ? (
                          <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                            <Scale className="h-3 w-3 text-green-600" />
                          </div>
                        ) : (
                          <div className="h-6 w-6 rounded-full bg-gray-100 flex items-center justify-center">
                            <span className="text-xs text-gray-500">-</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Data/Mediador */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatDate(conflict.updated_at)}
                      </div>
                      <div className="text-sm text-gray-500">{getMediatorArbitrator(conflict)}</div>
                      <div className="mt-1">
                        <span
                          className={cn(
                            'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
                            getStatusColor(conflict.status),
                          )}
                        >
                          Encerrado
                        </span>
                      </div>
                    </td>

                    {/* Ações */}
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          className="text-amber-600 hover:text-amber-900 p-1"
                          title="Ver detalhes"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          className="text-blue-600 hover:text-blue-900 p-1"
                          title="Ver documentos"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginação */}
          {totalPages > 1 && (
            <div className="bg-white px-6 py-3 border-t border-gray-200 flex items-center justify-between">
              <div className="flex-1 flex justify-between sm:hidden">
                <button
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Anterior
                </button>
                <button
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Próximo
                </button>
              </div>
              <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-gray-700">
                    Mostrando{' '}
                    <span className="font-medium">
                      {Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)}
                    </span>{' '}
                    até{' '}
                    <span className="font-medium">
                      {Math.min(currentPage * itemsPerPage, totalItems)}
                    </span>{' '}
                    de <span className="font-medium">{totalItems}</span> resultados
                  </p>
                </div>
                <div>
                  <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                    <button
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Anterior
                    </button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const page = i + 1;
                      return (
                        <button
                          key={page}
                          onClick={() => goToPage(page)}
                          className={cn(
                            'relative inline-flex items-center px-4 py-2 border text-sm font-medium',
                            page === currentPage
                              ? 'z-10 bg-amber-50 border-amber-500 text-amber-600'
                              : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50',
                          )}
                        >
                          {page}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Próximo
                    </button>
                  </nav>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

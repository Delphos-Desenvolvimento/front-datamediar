import React, { useState, useEffect, useCallback } from 'react';
import { Search, Calendar, Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Tipos para os filtros
export interface FilterState {
  search: string;
  status: string;
  conflictType: string;
  dateRange: {
    from: Date | undefined;
    to: Date | undefined;
  };
  datePreset: string;
}

export interface ConflictsFiltersProps {
  onFiltersChange: (filters: FilterState) => void;
  initialFilters?: Partial<FilterState>;
  className?: string;
}

// Opções de status
const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Todos os status' },
  { value: 'UNDER_ANALYSIS', label: 'Em Análise' },
  { value: 'PENDING', label: 'Pendência' },
  { value: 'IN_PROGRESS', label: 'Em Andamento' },
  { value: 'COMPLETED', label: 'Concluído' },
  { value: 'CLOSED', label: 'Encerrado' },
];

// Opções de tipo de conflito
const CONFLICT_TYPE_OPTIONS = [
  { value: 'ALL', label: 'Todos os tipos' },
  { value: 'FAMILY', label: 'Família' },
  { value: 'DEBT', label: 'Dívida' },
  { value: 'CONDOMINIUM', label: 'Condomínio' },
  { value: 'CONSUMER', label: 'Consumidor' },
  { value: 'LABOR', label: 'Trabalhista' },
  { value: 'BUSINESS', label: 'Empresarial' },
  { value: 'CONTRACTUAL', label: 'Contratual' },
  { value: 'OTHER', label: 'Outros' },
];

// Presets de data
const DATE_PRESETS = [
  { value: 'ALL', label: 'Todos os períodos' },
  { value: 'today', label: 'Hoje' },
  { value: 'week', label: 'Última semana' },
  { value: 'month', label: 'Último mês' },
  { value: 'quarter', label: 'Últimos 3 meses' },
  { value: 'year', label: 'Último ano' },
];

export default function ConflictsFilters({
  onFiltersChange,
  initialFilters = {},
  className = '',
}: ConflictsFiltersProps) {
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    status: 'ALL',
    conflictType: 'ALL',
    dateRange: {
      from: undefined,
      to: undefined,
    },
    datePreset: 'ALL',
    ...initialFilters,
  });

  // Estado separado para o input de busca (atualização imediata)
  const [searchInput, setSearchInput] = useState(filters.search);
  const [searchDebounce, setSearchDebounce] = useState<NodeJS.Timeout | null>(null);

  // Debounce para busca - atualiza o filtro após 300ms de inatividade
  const handleSearchChange = useCallback(
    (value: string) => {
      // Atualização imediata do input visual
      setSearchInput(value);

      // Debounce para o filtro real
      if (searchDebounce) {
        clearTimeout(searchDebounce);
      }

      const timeout = setTimeout(() => {
        setFilters(prev => ({ ...prev, search: value }));
      }, 200);

      setSearchDebounce(timeout);
    },
    [searchDebounce],
  );

  // Aplicar preset de data
  const applyDatePreset = (preset: string) => {
    const now = new Date();
    let from: Date | undefined;
    let to: Date | undefined = now;

    switch (preset) {
      case 'today':
        from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        from = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        break;
      case 'quarter':
        from = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
        break;
      case 'year':
        from = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        break;
      case 'ALL':
      default:
        from = undefined;
        to = undefined;
    }

    setFilters(prev => ({
      ...prev,
      dateRange: { from, to },
      datePreset: preset,
    }));
  };

  // Limpar todos os filtros
  const clearFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      status: 'ALL',
      conflictType: 'ALL',
      dateRange: { from: undefined, to: undefined },
      datePreset: 'ALL',
    });
  };

  // Contar filtros ativos
  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.search) count++;
    if (filters.status && filters.status !== 'ALL') count++;
    if (filters.conflictType && filters.conflictType !== 'ALL') count++;
    if (filters.dateRange.from || filters.dateRange.to) count++;
    return count;
  };

  // Sincronizar searchInput com filters.search quando filtros iniciais mudarem
  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  // Notificar mudanças nos filtros
  useEffect(() => {
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  // Cleanup do debounce
  useEffect(() => {
    return () => {
      if (searchDebounce) {
        clearTimeout(searchDebounce);
      }
    };
  }, [searchDebounce]);

  const activeFiltersCount = getActiveFiltersCount();

  return (
    <div className={`bg-white border border-gray-200 rounded-lg p-4 space-y-4 ${className}`}>
      {/* Header dos filtros */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">Filtros</h3>
          {activeFiltersCount > 0 && (
            <span className="bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-1 rounded-full">
              {activeFiltersCount} ativo{activeFiltersCount > 1 ? 's' : ''}
            </span>
          )}
        </div>
        {activeFiltersCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilters}
            className="text-gray-600 hover:text-gray-800"
          >
            <X className="h-4 w-4 mr-1" />
            Limpar
          </Button>
        )}
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Busca por texto */}
        <div className="space-y-2">
          <Label htmlFor="search">Buscar</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              id="search"
              placeholder="Nome, email, documento..."
              value={searchInput}
              onChange={e => handleSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Status */}
        <div className="space-y-2">
          <Label>Status</Label>
          <Select
            value={filters.status}
            onValueChange={value => setFilters(prev => ({ ...prev, status: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos os status" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Tipo de conflito */}
        <div className="space-y-2">
          <Label>Tipo</Label>
          <Select
            value={filters.conflictType}
            onValueChange={value => setFilters(prev => ({ ...prev, conflictType: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Todos os tipos" />
            </SelectTrigger>
            <SelectContent>
              {CONFLICT_TYPE_OPTIONS.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Período */}
        <div className="space-y-2">
          <Label>Período</Label>
          <Select value={filters.datePreset} onValueChange={applyDatePreset}>
            <SelectTrigger>
              <SelectValue placeholder="Selecionar período" />
            </SelectTrigger>
            <SelectContent>
              {DATE_PRESETS.map(preset => (
                <SelectItem key={preset.value} value={preset.value}>
                  {preset.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Filtros ativos */}
      {activeFiltersCount > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
          <span className="text-sm text-gray-600">Filtros ativos:</span>
          {filters.search && (
            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
              Busca: "{filters.search}"
            </span>
          )}
          {filters.status && filters.status !== 'ALL' && (
            <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
              Status: {STATUS_OPTIONS.find(s => s.value === filters.status)?.label}
            </span>
          )}
          {filters.conflictType && filters.conflictType !== 'ALL' && (
            <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded-full">
              {CONFLICT_TYPE_OPTIONS.find(t => t.value === filters.conflictType)?.label}
            </span>
          )}
          {(filters.dateRange.from || filters.dateRange.to) && (
            <span className="bg-orange-100 text-orange-800 text-xs px-2 py-1 rounded-full">
              {filters.dateRange.from && filters.dateRange.to
                ? `${format(filters.dateRange.from, 'dd/MM/yyyy', { locale: ptBR })} - ${format(filters.dateRange.to, 'dd/MM/yyyy', { locale: ptBR })}`
                : filters.dateRange.from
                  ? `A partir de ${format(filters.dateRange.from, 'dd/MM/yyyy', { locale: ptBR })}`
                  : `Até ${format(filters.dateRange.to!, 'dd/MM/yyyy', { locale: ptBR })}`}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

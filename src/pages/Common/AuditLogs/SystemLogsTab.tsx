import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, RefreshCw, Calendar, AlertTriangle, Info, XCircle } from 'lucide-react';
import axios from 'axios';
import { Pagination, usePagination } from '@/components/Pagination';

interface LogEvent {
  id: string;
  type: 'AUDIT' | 'SYSTEM' | 'LOGIN';
  action: string;
  table_name?: string;
  record_id?: string;
  user_id?: string;
  description?: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
  user?: {
    id: string;
    email: string;
    profile?: {
      name: string;
    };
  };
}

const SystemLogsTab: React.FC = () => {
  const [logs, setLogs] = useState<LogEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAction, setSelectedAction] = useState<string>('all');
  const [totalLogs, setTotalLogs] = useState(0);
  const [paginationLoading, setPaginationLoading] = useState(false);

  // Hook de paginação
  const { paginationProps, startIndex, endIndex } = usePagination({
    totalItems: Math.max(totalLogs, 1),
    initialPage: 1,
    initialItemsPerPage: 5,
  });

  const apiBaseUrl = import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api';

  // Função para lidar com mudanças na paginação
  const handlePageChange = (page: number) => {
    paginationProps.onPageChange(page);
  };

  const handleItemsPerPageChange = (itemsPerPage: number) => {
    paginationProps.onItemsPerPageChange(itemsPerPage);
  };

  const fetchLogs = async () => {
    try {
      setLoading(true);
      setPaginationLoading(true);
      const params = new URLSearchParams();
      params.append('type', 'SYSTEM');
      // Remover parâmetros de paginação temporariamente para testar
      // params.append('page', paginationProps.currentPage.toString());
      // params.append('limit', paginationProps.itemsPerPage.toString());

      if (searchTerm) {
        params.append('search', searchTerm);
      }
      if (selectedAction && selectedAction !== 'all') {
        params.append('action', selectedAction);
      }

      const response = await axios.get(`${apiBaseUrl}/log-events?${params.toString()}`);

      // Verificar se a resposta tem a estrutura esperada
      if (response.data && typeof response.data === 'object') {
        if (response.data.data && Array.isArray(response.data.data)) {
          // Estrutura paginada
          setLogs(response.data.data);
          setTotalLogs(response.data.total || response.data.data.length);
        } else if (Array.isArray(response.data)) {
          // Estrutura simples (array direto) - simular paginação local
          const allLogs = response.data;
          setTotalLogs(allLogs.length);

          // Simular paginação local
          const startIndex = (paginationProps.currentPage - 1) * paginationProps.itemsPerPage;
          const endIndex = startIndex + paginationProps.itemsPerPage;
          const paginatedLogs = allLogs.slice(startIndex, endIndex);

          setLogs(paginatedLogs);
        }
      } else {
        setLogs([]);
        setTotalLogs(0);
      }
    } catch (error) {
      console.error('Erro ao buscar logs do sistema:', error);
      setLogs([]);
      setTotalLogs(0);
    } finally {
      setLoading(false);
      setPaginationLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [paginationProps.currentPage, paginationProps.itemsPerPage]);

  // Recarregar quando filtros mudarem
  useEffect(() => {
    // Resetar para primeira página quando filtros mudarem
    if (paginationProps.currentPage !== 1) {
      paginationProps.onPageChange(1);
    } else {
      fetchLogs();
    }
  }, [searchTerm, selectedAction]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getActionBadgeColor = (action: string) => {
    switch (action) {
      case 'ERROR':
        return 'bg-red-100 text-red-800';
      case 'WARNING':
        return 'bg-yellow-100 text-yellow-800';
      case 'INFO':
        return 'bg-blue-100 text-blue-800';
      case 'SUCCESS':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'ERROR':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'INFO':
        return <Info className="w-4 h-4 text-blue-500" />;
      case 'SUCCESS':
        return <Info className="w-4 h-4 text-green-500" />;
      default:
        return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-4">
        <h2 className="text-xl font-semibold text-gray-900 mb-1">Logs do Sistema</h2>
        <p className="text-sm text-gray-600">
          Registro de eventos técnicos, erros e operações do sistema
        </p>
      </div>

      {/* Filters Section */}
      <div className="flex-shrink-0 mb-4">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar por descrição..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <Select value={selectedAction} onValueChange={setSelectedAction}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Tipo de evento" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os eventos</SelectItem>
              <SelectItem value="ERROR">Erro</SelectItem>
              <SelectItem value="WARNING">Aviso</SelectItem>
              <SelectItem value="INFO">Informação</SelectItem>
              <SelectItem value="SUCCESS">Sucesso</SelectItem>
            </SelectContent>
          </Select>

          <Button onClick={fetchLogs} variant="outline" className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Table Section - Ocupa todo o espaço restante */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="border rounded-lg flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Ação</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>IP</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <div className="flex items-center justify-center gap-2">
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        Carregando logs...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                      Nenhum log do sistema encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  <>
                    {paginationLoading && (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-2">
                          <div className="flex items-center justify-center gap-2 text-sm text-blue-600">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Atualizando dados...
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                    {logs.map(log => (
                      <TableRow key={log.id}>
                        <TableCell className="font-mono text-sm">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-gray-400" />
                            {formatDate(log.created_at)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getActionIcon(log.action)}
                            <Badge className={getActionBadgeColor(log.action)}>{log.action}</Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm font-medium">{log.action}</span>
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <div className="text-sm text-gray-700" title={log.description}>
                            <div className="truncate">{log.description || 'Sem descrição'}</div>
                            {log.record_id && (
                              <div className="text-xs text-gray-500 mt-1">ID: {log.record_id}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs font-mono text-gray-500">
                            {log.ip_address || 'N/A'}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </>
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Pagination Section */}
        {!loading && logs.length > 0 && (
          <div className="flex-shrink-0 mt-4">
            <Pagination
              {...paginationProps}
              onPageChange={handlePageChange}
              onItemsPerPageChange={handleItemsPerPageChange}
              showItemsPerPage={true}
              showTotalItems={true}
              showPageInfo={true}
              itemsPerPageOptions={[5, 10, 25, 50, 100]}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemLogsTab;

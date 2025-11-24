import React, { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { toast } from 'react-hot-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Users,
  Search,
  Filter,
  Phone,
  Mail,
  MapPin,
  Calendar,
  UserCheck,
  UserX,
  Edit,
  Eye,
  MoreHorizontal,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { usePermissions } from '@/hooks/usePermissions';
import { MediatorConflictsModal } from './MediatorConflictsModal';

interface User {
  id: string;
  email: string;
  role: 'MEDIATOR' | 'ARBITRATOR';
  is_active: boolean;
  created_at: string;
  updated_at: string;
  chamber_id?: string;
  profile?: {
    id: string;
    name: string;
    document?: string;
    trade_name?: string;
    phones?: Array<{
      id: string;
      number: string;
      type: string;
      is_primary: boolean;
    }>;
    emails?: Array<{
      id: string;
      email: string;
      is_primary: boolean;
    }>;
    addresses?: Array<{
      id: string;
      street: string;
      number: string;
      district: string;
      city: string;
      state: string;
      zip_code: string;
      is_primary: boolean;
    }>;
  };
  chamber?: {
    id: string;
    name: string;
  };
  conflicts_count: number;
  conflicts_by_type: Record<string, number>;
  conflicts_by_status: Record<string, number>;
}

interface MediatorsArbitratorsListProps {
  className?: string;
}

export default function MediatorsArbitratorsList({
  className = '',
}: MediatorsArbitratorsListProps) {
  const [mediators, setMediators] = useState<User[]>([]);
  const [arbitrators, setArbitrators] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [chamberFilter, setChamberFilter] = useState<string>('ALL');
  const [chambers, setChambers] = useState<Array<{ id: string; name: string }>>([]);

  // Estados do modal de conflitos
  const [conflictsModalOpen, setConflictsModalOpen] = useState(false);
  const [selectedUserConflicts, setSelectedUserConflicts] = useState<any[]>([]);
  const [selectedUserName, setSelectedUserName] = useState('');
  const [selectedUserRole, setSelectedUserRole] = useState<'MEDIATOR' | 'ARBITRATOR'>('MEDIATOR');
  const [loadingConflicts, setLoadingConflicts] = useState(false);

  const { hasPermission } = usePermissions();

  // Permissões
  const canView = hasPermission('mediator_arbitrator.view');
  const canManage = hasPermission('mediator_arbitrator.manage');
  const canEdit = hasPermission('mediator_arbitrator.edit');
  const canDelete = hasPermission('mediator_arbitrator.delete');

  // Buscar mediadores
  const fetchMediators = async () => {
    try {
      setLoading(true);
      const response = await api.get('/mediators-arbitrators/list?role=MEDIATOR');
      setMediators(response.data || []);
    } catch (error) {
      console.error('Erro ao buscar mediadores:', error);
      toast.error('Erro ao carregar mediadores');
    } finally {
      setLoading(false);
    }
  };

  // Buscar árbitros
  const fetchArbitrators = async () => {
    try {
      setLoading(true);
      const response = await api.get('/mediators-arbitrators/list?role=ARBITRATOR');
      setArbitrators(response.data || []);
    } catch (error) {
      console.error('Erro ao buscar árbitros:', error);
      toast.error('Erro ao carregar árbitros');
    } finally {
      setLoading(false);
    }
  };

  // Buscar câmaras
  const fetchChambers = async () => {
    try {
      const response = await api.get('/chambers');
      setChambers(response.data?.data || []);
    } catch (error) {
      console.error('Erro ao buscar câmaras:', error);
    }
  };

  // Buscar conflitos de um mediador/árbitro
  const fetchUserConflicts = async (
    userId: string,
    userName: string,
    userRole: 'MEDIATOR' | 'ARBITRATOR',
  ) => {
    try {
      setLoadingConflicts(true);
      const response = await api.get(`/mediators-arbitrators/${userId}/conflicts-details`);
      setSelectedUserConflicts(response.data || []);
      setSelectedUserName(userName);
      setSelectedUserRole(userRole);
      setConflictsModalOpen(true);
    } catch (error) {
      console.error('Erro ao buscar conflitos:', error);
      toast.error('Erro ao carregar conflitos');
    } finally {
      setLoadingConflicts(false);
    }
  };

  // Carregar dados iniciais
  useEffect(() => {
    if (canView) {
      fetchMediators();
      fetchArbitrators();
      fetchChambers();
    }
  }, [canView]);

  // Filtrar usuários
  const filterUsers = (users: User[]) => {
    return users.filter(user => {
      // Filtro por busca
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesSearch =
          user.profile?.name?.toLowerCase().includes(searchLower) ||
          user.email.toLowerCase().includes(searchLower) ||
          user.profile?.document?.includes(searchTerm) ||
          user.chamber?.name?.toLowerCase().includes(searchLower);

        if (!matchesSearch) return false;
      }

      // Filtro por status
      if (statusFilter !== 'ALL') {
        const isActive = user.is_active;
        if (statusFilter === 'ACTIVE' && !isActive) return false;
        if (statusFilter === 'INACTIVE' && isActive) return false;
      }

      // Filtro por câmara
      if (chamberFilter !== 'ALL' && user.chamber_id !== chamberFilter) {
        return false;
      }

      return true;
    });
  };

  const filteredMediators = filterUsers(mediators);
  const filteredArbitrators = filterUsers(arbitrators);

  // Formatar telefone
  const formatPhone = (phones?: User['profile']['phones']) => {
    if (!phones || phones.length === 0) return 'Não informado';
    const primaryPhone = phones.find(p => p.is_primary) || phones[0];
    return primaryPhone.number;
  };

  // Formatar endereço
  const formatAddress = (addresses?: User['profile']['addresses']) => {
    if (!addresses || addresses.length === 0) return 'Não informado';
    const primaryAddress = addresses.find(a => a.is_primary) || addresses[0];
    return `${primaryAddress.street}, ${primaryAddress.number} - ${primaryAddress.district}, ${primaryAddress.city}/${primaryAddress.state}`;
  };

  // Formatar data
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  // Função para formatar tipos de conflitos
  const formatConflictTypes = (conflictsByType: Record<string, number>) => {
    const typeLabels: Record<string, string> = {
      FAMILY: 'Família',
      DEBT: 'Dívida',
      CONDOMINIUM: 'Condomínio',
      CONSUMER: 'Consumidor',
      LABOR: 'Trabalhista',
      BUSINESS: 'Empresarial',
      CONTRACTUAL: 'Contratual',
      OTHER: 'Outros',
    };

    return Object.entries(conflictsByType)
      .map(([type, count]) => `${typeLabels[type] || type}: ${count}`)
      .join(', ');
  };

  if (!canView) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Você não tem permissão para visualizar esta página.</p>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Cabeçalho */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mediadores e Árbitros</h1>
          <p className="text-gray-600">Gerencie mediadores e árbitros do sistema</p>
        </div>
        {canManage && (
          <Button>
            <Users className="h-4 w-4 mr-2" />
            Adicionar {mediators.length > arbitrators.length ? 'Árbitro' : 'Mediador'}
          </Button>
        )}
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar por nome, email ou documento..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos os status</SelectItem>
                <SelectItem value="ACTIVE">Ativos</SelectItem>
                <SelectItem value="INACTIVE">Inativos</SelectItem>
              </SelectContent>
            </Select>
            <Select value={chamberFilter} onValueChange={(value: any) => setChamberFilter(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Câmara" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas as câmaras</SelectItem>
                {chambers.map(chamber => (
                  <SelectItem key={chamber.id} value={chamber.id}>
                    {chamber.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('ALL');
                setChamberFilter('ALL');
              }}
            >
              Limpar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Abas */}
      <Tabs defaultValue="mediators" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="mediators" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Mediadores ({filteredMediators.length})
          </TabsTrigger>
          <TabsTrigger value="arbitrators" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Árbitros ({filteredArbitrators.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mediators" className="space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Carregando mediadores...</p>
            </div>
          ) : filteredMediators.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Nenhum mediador encontrado.</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>Câmara</TableHead>
                      <TableHead>Total de Causas</TableHead>
                      <TableHead>Tipos de Causas</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMediators.map(mediator => (
                      <TableRow key={mediator.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                              <Users className="h-4 w-4 text-white" />
                            </div>
                            <div>
                              <div className="font-medium">
                                {mediator.profile?.name || 'Nome não informado'}
                              </div>
                              <div className="text-xs text-gray-500">Mediador</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{mediator.email}</TableCell>
                        <TableCell>{formatPhone(mediator.profile?.phones)}</TableCell>
                        <TableCell>{mediator.chamber?.name || 'Sem câmara'}</TableCell>
                        <TableCell>
                          <button
                            onClick={() =>
                              fetchUserConflicts(
                                mediator.id,
                                mediator.profile?.name || 'Nome não informado',
                                'MEDIATOR',
                              )
                            }
                            className="flex items-center gap-1 hover:bg-blue-50 p-1 rounded transition-colors cursor-pointer"
                            disabled={loadingConflicts}
                          >
                            <FileText className="h-4 w-4 text-blue-500" />
                            <span className="font-medium text-blue-600 hover:text-blue-800">
                              {mediator.conflicts_count}
                            </span>
                            {loadingConflicts && (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-blue-500"></div>
                            )}
                          </button>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <div
                              className="text-sm text-gray-600 truncate"
                              title={formatConflictTypes(mediator.conflicts_by_type)}
                            >
                              {formatConflictTypes(mediator.conflicts_by_type) || 'Nenhuma causa'}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={mediator.is_active ? 'default' : 'destructive'}>
                            {mediator.is_active ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {canEdit && (
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            {canManage && (
                              <Button variant="ghost" size="sm">
                                {mediator.is_active ? (
                                  <UserX className="h-4 w-4" />
                                ) : (
                                  <UserCheck className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="arbitrators" className="space-y-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Carregando árbitros...</p>
            </div>
          ) : filteredArbitrators.length === 0 ? (
            <Card>
              <CardContent className="text-center py-8">
                <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">Nenhum árbitro encontrado.</p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telefone</TableHead>
                      <TableHead>Câmara</TableHead>
                      <TableHead>Total de Causas</TableHead>
                      <TableHead>Tipos de Causas</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredArbitrators.map(arbitrator => (
                      <TableRow key={arbitrator.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center">
                              <Users className="h-4 w-4 text-white" />
                            </div>
                            <div>
                              <div className="font-medium">
                                {arbitrator.profile?.name || 'Nome não informado'}
                              </div>
                              <div className="text-xs text-gray-500">Árbitro</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{arbitrator.email}</TableCell>
                        <TableCell>{formatPhone(arbitrator.profile?.phones)}</TableCell>
                        <TableCell>{arbitrator.chamber?.name || 'Sem câmara'}</TableCell>
                        <TableCell>
                          <button
                            onClick={() =>
                              fetchUserConflicts(
                                arbitrator.id,
                                arbitrator.profile?.name || 'Nome não informado',
                                'ARBITRATOR',
                              )
                            }
                            className="flex items-center gap-1 hover:bg-purple-50 p-1 rounded transition-colors cursor-pointer"
                            disabled={loadingConflicts}
                          >
                            <FileText className="h-4 w-4 text-purple-500" />
                            <span className="font-medium text-purple-600 hover:text-purple-800">
                              {arbitrator.conflicts_count}
                            </span>
                            {loadingConflicts && (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-500"></div>
                            )}
                          </button>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <div
                              className="text-sm text-gray-600 truncate"
                              title={formatConflictTypes(arbitrator.conflicts_by_type)}
                            >
                              {formatConflictTypes(arbitrator.conflicts_by_type) || 'Nenhuma causa'}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={arbitrator.is_active ? 'default' : 'destructive'}>
                            {arbitrator.is_active ? 'Ativo' : 'Inativo'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            {canEdit && (
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            {canManage && (
                              <Button variant="ghost" size="sm">
                                {arbitrator.is_active ? (
                                  <UserX className="h-4 w-4" />
                                ) : (
                                  <UserCheck className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Modal de conflitos */}
      <MediatorConflictsModal
        isOpen={conflictsModalOpen}
        onClose={() => setConflictsModalOpen(false)}
        conflicts={selectedUserConflicts}
        mediatorName={selectedUserName}
        mediatorRole={selectedUserRole}
      />
    </div>
  );
}

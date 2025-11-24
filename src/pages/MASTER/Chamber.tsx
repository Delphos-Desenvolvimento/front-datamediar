import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useNotifications } from '@/hooks/useNotifications';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Building2,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Plus,
  Filter,
  Download,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Globe,
  FileText,
  Users,
  Scale,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';

// Tipos
interface Chamber {
  id: string;
  name: string;
  description?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  cnpj?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  created_at: string;
  updated_at: string;
  _count: {
    users: number;
    conflicts: number;
  };
}

interface ChamberStats {
  total: number;
  active: number;
  inactive: number;
  withUsers: number;
  withConflicts: number;
}

// Labels para status
const statusLabels: Record<string, string> = {
  ACTIVE: 'Ativa',
  INACTIVE: 'Inativa',
  PENDING: 'Pendente',
};

const statusColors: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700',
  INACTIVE: 'bg-red-100 text-red-700',
  PENDING: 'bg-yellow-100 text-yellow-700',
};

export default function Chamber() {
  const { user } = useAuthStore();
  const { success: showSuccess, error: showError } = useNotifications();
  const navigate = useNavigate();

  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [stats, setStats] = useState<ChamberStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedChamber, setSelectedChamber] = useState<Chamber | null>(null);
  const [showChamberDetails, setShowChamberDetails] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [chamberToDelete, setChamberToDelete] = useState<Chamber | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    cnpj: '',
  });

  // Buscar câmaras
  const fetchChambers = async () => {
    try {
      setLoading(true);
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const token = localStorage.getItem('auth-token');
      console.log('[Chamber] Token JWT:', token);
      console.log('[Chamber] Endpoint:', `${apiBaseUrl}/chambers`);

      const [chambersResponse, statsResponse] = await Promise.all([
        axios.get<Chamber[]>(`${apiBaseUrl}/chambers`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        axios.get<ChamberStats>(`${apiBaseUrl}/chambers/stats`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);
      console.log('[Chamber] chambersResponse:', chambersResponse);
      console.log('[Chamber] statsResponse:', statsResponse);

      setChambers(chambersResponse.data);
      setStats(statsResponse.data);
    } catch (error) {
      console.error('[Chamber] Erro ao buscar câmaras:', error);
      showError('Erro ao carregar câmaras');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('[Chamber] user:', user);
    if (user) {
      console.log('[Chamber] Chamando fetchChambers()');
      fetchChambers();
    } else {
      console.log('[Chamber] Usuário não está autenticado ou não carregou ainda');
    }
  }, [user?.id]); // Mudança: usar user?.id em vez de user para evitar re-renders desnecessários

  // Filtrar câmaras
  const filteredChambers = chambers.filter(chamber => {
    const matchesSearch =
      chamber.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chamber.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chamber.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      chamber.cnpj?.includes(searchTerm);

    const matchesStatus = statusFilter === 'all' || chamber.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Função para formatar data
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  // Função para formatar CNPJ
  const formatCNPJ = (cnpj: string) => {
    return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  };

  // Função para formatar telefone
  const formatPhone = (phone: string) => {
    return phone.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
  };

  // Função para formatar CNPJ durante digitação
  const formatCNPJInput = (value: string) => {
    // Remove tudo que não é dígito
    const numbers = value.replace(/\D/g, '');

    // Limita a 14 dígitos
    if (numbers.length > 14) {
      return formatCNPJInput(numbers.slice(0, 14));
    }

    // Aplica a formatação
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 5) return `${numbers.slice(0, 2)}.${numbers.slice(2)}`;
    if (numbers.length <= 8)
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`;
    if (numbers.length <= 12)
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`;
    return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12)}`;
  };

  // Função para formatar telefone durante digitação
  const formatPhoneInput = (value: string) => {
    // Remove tudo que não é dígito
    const numbers = value.replace(/\D/g, '');

    // Limita a 11 dígitos
    if (numbers.length > 11) {
      return formatPhoneInput(numbers.slice(0, 11));
    }

    // Aplica a formatação
    if (numbers.length <= 2) return `(${numbers}`;
    if (numbers.length <= 6) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    if (numbers.length <= 10)
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
  };

  // Handler para mudança no campo CNPJ
  const handleCNPJChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formattedValue = formatCNPJInput(e.target.value);
    // Garante que não exceda o limite mesmo após formatação
    const numbers = formattedValue.replace(/\D/g, '');
    if (numbers.length <= 14) {
      setFormData({ ...formData, cnpj: formattedValue });
    }
  };

  // Handler para mudança no campo telefone
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formattedValue = formatPhoneInput(e.target.value);
    // Garante que não exceda o limite mesmo após formatação
    const numbers = formattedValue.replace(/\D/g, '');
    if (numbers.length <= 11) {
      setFormData({ ...formData, phone: formattedValue });
    }
  };

  // Criar câmara
  const handleCreate = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const token = localStorage.getItem('auth-token');
      console.log('[Chamber] Criando câmara com token:', token);

      // Limpa formatação dos campos antes de enviar
      const cleanData = {
        ...formData,
        phone: formData.phone.replace(/\D/g, ''),
        cnpj: formData.cnpj.replace(/\D/g, ''),
      };

      await axios.post(`${apiBaseUrl}/chambers`, cleanData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      showSuccess('Câmara criada com sucesso!');
      setShowCreateModal(false);
      setFormData({
        name: '',
        description: '',
        address: '',
        phone: '',
        email: '',
        website: '',
        cnpj: '',
      });
      fetchChambers();
    } catch (error: unknown) {
      console.error('[Chamber] Erro ao criar câmara:', error);
      showError(getAxiosErrorMessage(error) || 'Erro ao criar câmara');
    }
  };

  // Editar câmara
  const handleEdit = async () => {
    if (!selectedChamber) return;

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

      // Limpa formatação dos campos antes de enviar
      const cleanData = {
        ...formData,
        phone: formData.phone.replace(/\D/g, ''),
        cnpj: formData.cnpj.replace(/\D/g, ''),
      };

      await axios.patch(`${apiBaseUrl}/chambers/${selectedChamber.id}`, cleanData, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth-token')}`,
        },
      });

      showSuccess('Câmara atualizada com sucesso!');
      setShowEditModal(false);
      setSelectedChamber(null);
      setFormData({
        name: '',
        description: '',
        address: '',
        phone: '',
        email: '',
        website: '',
        cnpj: '',
      });
      fetchChambers();
    } catch (error: unknown) {
      console.error('Erro ao atualizar câmara:', error);
      showError(getAxiosErrorMessage(error) || 'Erro ao atualizar câmara');
    }
  };

  // Excluir câmara
  const handleDelete = async () => {
    if (!chamberToDelete) return;

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

      await axios.delete(`${apiBaseUrl}/chambers/${chamberToDelete.id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth-token')}`,
        },
      });

      showSuccess('Câmara excluída com sucesso!');
      setShowDeleteModal(false);
      setChamberToDelete(null);
      fetchChambers();
    } catch (error: unknown) {
      console.error('Erro ao excluir câmara:', error);
      showError(getAxiosErrorMessage(error) || 'Erro ao excluir câmara');
    }
  };

  // Alternar status
  const handleToggleStatus = async (chamber: Chamber) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

      await axios.patch(
        `${apiBaseUrl}/chambers/${chamber.id}/toggle-status`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('auth-token')}`,
          },
        },
      );

      showSuccess('Status da câmara alterado com sucesso!');
      fetchChambers();
    } catch (error: unknown) {
      console.error('Erro ao alterar status:', error);
      showError(getAxiosErrorMessage(error) || 'Erro ao alterar status');
    }
  };

  // Abrir modal de edição
  const openEditModal = (chamber: Chamber) => {
    setSelectedChamber(chamber);
    setFormData({
      name: chamber.name,
      description: chamber.description || '',
      address: chamber.address || '',
      phone: chamber.phone ? formatPhone(chamber.phone) : '',
      email: chamber.email || '',
      website: chamber.website || '',
      cnpj: chamber.cnpj ? formatCNPJ(chamber.cnpj) : '',
    });
    setShowEditModal(true);
  };

  // Abrir modal de exclusão
  const openDeleteModal = (chamber: Chamber) => {
    setChamberToDelete(chamber);
    setShowDeleteModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Carregando câmaras...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gerenciar Câmaras</h1>
          <p className="text-gray-600">Cadastre e gerencie as câmaras de mediação e arbitragem</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Button size="sm" onClick={() => setShowCreateModal(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nova Câmara
          </Button>
        </div>
      </div>

      {/* Estatísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total de Câmaras</CardTitle>
              <Building2 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Câmaras Ativas</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Câmaras Inativas</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.inactive}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Com Usuários</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.withUsers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Com Conflitos</CardTitle>
              <Scale className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.withConflicts}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Buscar</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Nome, descrição, email ou CNPJ..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos os status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  {Object.entries(statusLabels).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button variant="outline" className="w-full">
                <Filter className="h-4 w-4 mr-2" />
                Aplicar Filtros
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Câmaras */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Câmaras</CardTitle>
          <CardDescription>{filteredChambers.length} câmara(s) encontrada(s)</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Câmara</TableHead>
                <TableHead>Contato</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Usuários</TableHead>
                <TableHead>Conflitos</TableHead>
                <TableHead>Data de Criação</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredChambers.map(chamber => (
                <TableRow key={chamber.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{chamber.name}</div>
                      {chamber.description && (
                        <div className="text-sm text-gray-500 truncate max-w-xs">
                          {chamber.description}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {chamber.email && (
                        <div className="flex items-center text-sm">
                          <Mail className="h-3 w-3 mr-1" />
                          {chamber.email}
                        </div>
                      )}
                      {chamber.phone && (
                        <div className="flex items-center text-sm text-gray-500">
                          <Phone className="h-3 w-3 mr-1" />
                          {formatPhone(chamber.phone)}
                        </div>
                      )}
                      {chamber.website && (
                        <div className="flex items-center text-sm text-gray-500">
                          <Globe className="h-3 w-3 mr-1" />
                          {chamber.website}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[chamber.status]}>
                      {statusLabels[chamber.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center text-sm">
                      <Users className="h-3 w-3 mr-1" />
                      {chamber._count.users}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center text-sm">
                      <Scale className="h-3 w-3 mr-1" />
                      {chamber._count.conflicts}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center text-sm">
                      <Calendar className="h-3 w-3 mr-1" />
                      {formatDate(chamber.created_at)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedChamber(chamber);
                          setShowChamberDetails(true);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => navigate(`/admin/chambers/${chamber.id}/emails`)}
                        className="text-blue-600 hover:text-blue-700"
                      >
                        <Mail className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEditModal(chamber)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(chamber)}
                      >
                        <AlertCircle className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openDeleteModal(chamber)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal de Detalhes da Câmara */}
      <Dialog open={showChamberDetails} onOpenChange={setShowChamberDetails}>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle>Detalhes da Câmara</DialogTitle>
            <DialogDescription>Informações completas da câmara selecionada</DialogDescription>
          </DialogHeader>
          {selectedChamber && (
            <div className="space-y-6">
              {/* Informações Básicas */}
              <div>
                <h3 className="text-lg font-semibold">{selectedChamber.name}</h3>
                <Badge className={`mt-2 ${statusColors[selectedChamber.status]}`}>
                  {statusLabels[selectedChamber.status]}
                </Badge>
              </div>

              {/* Descrição */}
              {selectedChamber.description && (
                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <p className="text-sm text-gray-600">{selectedChamber.description}</p>
                </div>
              )}

              {/* Contatos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedChamber.email && (
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <div className="flex items-center text-sm">
                      <Mail className="h-4 w-4 mr-2" />
                      {selectedChamber.email}
                    </div>
                  </div>
                )}

                {selectedChamber.phone && (
                  <div className="space-y-2">
                    <Label>Telefone</Label>
                    <div className="flex items-center text-sm">
                      <Phone className="h-4 w-4 mr-2" />
                      {formatPhone(selectedChamber.phone)}
                    </div>
                  </div>
                )}

                {selectedChamber.website && (
                  <div className="space-y-2">
                    <Label>Website</Label>
                    <div className="flex items-center text-sm">
                      <Globe className="h-4 w-4 mr-2" />
                      {selectedChamber.website}
                    </div>
                  </div>
                )}

                {selectedChamber.cnpj && (
                  <div className="space-y-2">
                    <Label>CNPJ</Label>
                    <div className="flex items-center text-sm">
                      <FileText className="h-4 w-4 mr-2" />
                      {formatCNPJ(selectedChamber.cnpj)}
                    </div>
                  </div>
                )}
              </div>

              {/* Endereço */}
              {selectedChamber.address && (
                <div className="space-y-2">
                  <Label>Endereço</Label>
                  <div className="flex items-start text-sm">
                    <MapPin className="h-4 w-4 mr-2 mt-0.5" />
                    {selectedChamber.address}
                  </div>
                </div>
              )}

              {/* Estatísticas */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Usuários Associados</Label>
                  <div className="flex items-center text-sm">
                    <Users className="h-4 w-4 mr-2" />
                    {selectedChamber._count.users}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Conflitos</Label>
                  <div className="flex items-center text-sm">
                    <Scale className="h-4 w-4 mr-2" />
                    {selectedChamber._count.conflicts}
                  </div>
                </div>
              </div>

              {/* Datas */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Data de Criação</Label>
                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 mr-2" />
                    {formatDate(selectedChamber.created_at)}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Última Atualização</Label>
                  <div className="flex items-center text-sm">
                    <Calendar className="h-4 w-4 mr-2" />
                    {formatDate(selectedChamber.updated_at)}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal de Criar Câmara */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle>Nova Câmara</DialogTitle>
            <DialogDescription>Preencha os dados para criar uma nova câmara</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nome *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Nome da câmara"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descrição da câmara"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@camara.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Telefone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={handlePhoneChange}
                  placeholder="(11) 99999-9999"
                  maxLength={15}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  type="url"
                  value={formData.website}
                  onChange={e => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://www.camara.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cnpj">CNPJ</Label>
                <Input
                  id="cnpj"
                  value={formData.cnpj}
                  onChange={handleCNPJChange}
                  placeholder="00.000.000/0000-00"
                  maxLength={18}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Endereço</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                placeholder="Endereço completo"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreate} disabled={!formData.name}>
                Criar Câmara
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Editar Câmara */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-2xl bg-white">
          <DialogHeader>
            <DialogTitle>Editar Câmara</DialogTitle>
            <DialogDescription>Atualize os dados da câmara</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Nome *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="Nome da câmara"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Descrição</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Descrição da câmara"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@camara.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Telefone</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={handlePhoneChange}
                  placeholder="(11) 99999-9999"
                  maxLength={15}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-website">Website</Label>
                <Input
                  id="edit-website"
                  type="url"
                  value={formData.website}
                  onChange={e => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://www.camara.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-cnpj">CNPJ</Label>
                <Input
                  id="edit-cnpj"
                  value={formData.cnpj}
                  onChange={handleCNPJChange}
                  placeholder="00.000.000/0000-00"
                  maxLength={18}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-address">Endereço</Label>
              <Input
                id="edit-address"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                placeholder="Endereço completo"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button onClick={handleEdit} disabled={!formData.name}>
                Atualizar Câmara
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir a câmara "{chamberToDelete?.name}"? Esta ação não pode
              ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Excluir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function getAxiosErrorMessage(error: unknown): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error &&
    typeof (error as { response?: unknown }).response === 'object' &&
    (error as { response?: { data?: unknown } }).response !== null &&
    'data' in (error as { response: { data?: unknown } }).response!
  ) {
    const data = (error as { response: { data?: unknown } }).response.data;
    if (typeof data === 'object' && data !== null && 'message' in data) {
      return String((data as { message?: unknown }).message) || 'Erro desconhecido';
    }
  }
  return 'Erro desconhecido';
}

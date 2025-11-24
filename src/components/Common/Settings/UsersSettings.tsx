import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Pencil,
  Trash2,
  UserPlus,
  Search,
  Eye,
  EyeOff,
  MoreHorizontal,
  User,
  Phone,
  MapPin,
  Mail,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuthStore } from '@/hooks/useAuthStore';
import { PERMISSIONS } from '@/utils/permissions';
import { getPriorityRole } from '@/utils/roleUtils';

interface User {
  id: string;
  email: string;
  role:
    | 'MASTER'
    | 'ADMIN'
    | 'CLIENT'
    | 'USER'
    | 'CLAIMANT'
    | 'RESPONDENT'
    | 'APPLICANT'
    | 'MEDIATOR'
    | 'ARBITRATOR'
    | 'SECRETARY';
  is_active: boolean;
  created_at: string;
  updated_at: string;
  chamber_id?: string;
  profile?: {
    id: string;
    name: string;
    document?: string;
    document_type?: string;
    trade_name?: string;
    avatar_url?: string;
    birth_date?: string;
    gender?: string;
    phones?: Array<{
      id: string;
      type: string;
      number: string;
      is_primary: boolean;
    }>;
    addresses?: Array<{
      id: string;
      type: string;
      street: string;
      number: string;
      complement?: string;
      district: string;
      city: string;
      state: string;
      zip_code: string;
      country: string;
      is_primary: boolean;
    }>;
    emails?: Array<{
      id: string;
      email: string;
      is_primary: boolean;
    }>;
    photos?: Array<{
      id: string;
      photo_base64?: string;
      photo_url?: string;
      file_name?: string;
      file_size?: number;
      mime_type?: string;
      width?: number;
      height?: number;
      is_primary: boolean;
      is_active: boolean;
    }>;
  };
}

interface Chamber {
  id: string;
  name: string;
}

const roleLabels: Record<string, string> = {
  MASTER: 'Master',
  ADMIN: 'Administrador',
  CLIENT: 'Cliente',
  USER: 'Usuário',
  CLAIMANT: 'REQUERENTE',
  RESPONDENT: 'REQUERIDO',
  APPLICANT: 'SOLICITANTE',
  MEDIATOR: 'Mediador',
  ARBITRATOR: 'Árbitro',
  SECRETARY: 'Secretário',
};

const roleColors: Record<string, string> = {
  MASTER: 'bg-purple-100 text-purple-800',
  ADMIN: 'bg-red-100 text-red-800',
  CLIENT: 'bg-yellow-100 text-yellow-800',
  USER: 'bg-gray-100 text-gray-800',
  CLAIMANT: 'bg-blue-100 text-blue-800',
  RESPONDENT: 'bg-orange-100 text-orange-800',
  APPLICANT: 'bg-teal-100 text-teal-800',
  MEDIATOR: 'bg-green-100 text-green-800',
  ARBITRATOR: 'bg-indigo-100 text-indigo-800',
  SECRETARY: 'bg-pink-100 text-pink-800',
};

// Função para formatar telefone
const formatPhone = (phone: string): string => {
  const numbers = phone.replace(/\D/g, '');

  if (numbers.length === 11) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
  } else if (numbers.length === 10) {
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 6)}-${numbers.slice(6)}`;
  } else if (numbers.length === 9) {
    return `${numbers.slice(0, 5)}-${numbers.slice(5)}`;
  } else if (numbers.length === 8) {
    return `${numbers.slice(0, 4)}-${numbers.slice(4)}`;
  }

  return phone;
};

export default function UsersSettings() {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeleteConfirmationModal, setShowDeleteConfirmationModal] = useState(false);
  const [deleteConfirmationData, setDeleteConfirmationData] = useState<{
    user: { id: string; email: string; name: string; role: string };
    summary: string;
    userId: string;
  } | null>(null);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [chambers, setChambers] = useState<Chamber[]>([]);

  const { hasPermission, userPermissions, loading: permLoading } = usePermissions();
  const { user } = useAuthStore();
  const priorityRole = getPriorityRole(user);

  // Debug logs temporários
  console.log('🔍 UsersSettings - Renderizando componente');
  console.log('🔍 UsersSettings - User:', user);
  console.log('🔍 UsersSettings - PriorityRole:', priorityRole);
  console.log('🔍 UsersSettings - UserPermissions:', userPermissions);
  console.log('🔍 UsersSettings - PermLoading:', permLoading);
  console.log(
    '🔍 UsersSettings - hasPermission(users.create):',
    hasPermission(PERMISSIONS.USERS_CREATE),
  );
  console.log('🔍 UsersSettings - PERMISSIONS.USERS_CREATE:', PERMISSIONS.USERS_CREATE);

  const [formData, setFormData] = useState<{
    email: string;
    password: string;
    role:
      | 'MASTER'
      | 'ADMIN'
      | 'CLIENT'
      | 'USER'
      | 'CLAIMANT'
      | 'RESPONDENT'
      | 'APPLICANT'
      | 'MEDIATOR'
      | 'ARBITRATOR'
      | 'SECRETARY';
    name: string;
    chamber_id: string;
    document: string;
    document_type: string;
    trade_name: string;
    birth_date: string;
    gender: string;
    phone_number: string;
    phone_type: string;
    phone_is_primary: boolean;
    address_type: string;
    street: string;
    number: string;
    complement: string;
    district: string;
    city: string;
    state: string;
    zip_code: string;
    country: string;
    address_is_primary: boolean;
    additional_email: string;
    email_is_primary: boolean;
  }>({
    email: '',
    password: '',
    role: 'CLIENT',
    name: '',
    chamber_id: 'none',
    // Profile fields
    document: '',
    document_type: 'CPF',
    trade_name: '',
    birth_date: '',
    gender: 'OTHER',
    // Phone fields
    phone_number: '',
    phone_type: 'MOBILE',
    phone_is_primary: true,
    // Address fields
    address_type: 'RESIDENTIAL',
    street: '',
    number: '',
    complement: '',
    district: '',
    city: '',
    state: '',
    zip_code: '',
    country: 'Brasil',
    address_is_primary: true,
    // Additional email fields
    additional_email: '',
    email_is_primary: false,
  });

  // Buscar câmaras ao montar
  useEffect(() => {
    const fetchChambers = async () => {
      try {
        const apiBaseUrl = import.meta.env.VITE_API_URL;
        const response = await axios.get(`${apiBaseUrl}/chambers`);
        setChambers(response.data);
      } catch (error) {
        toast.error('Erro ao carregar câmaras', { position: 'top-center' });
      }
    };
    fetchChambers();
  }, []);

  // Buscar usuários ao montar
  useEffect(() => {
    fetchUsers();
  }, [priorityRole, user?.chamber_id]);

  // Fechar dropdown quando clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openDropdown && !(event.target as Element).closest('.dropdown-container')) {
        setOpenDropdown(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openDropdown]);

  // Função para normalizar dados do usuário
  const normalizeUserData = (userData: any): User => {
    console.log('🔍 UsersSettings - Normalizando dados do usuário:', userData);

    const normalizedUser = {
      ...userData,
      profile: {
        id: userData.profile?.id || '',
        name: userData.profile?.name || userData.name || userData.email.split('@')[0],
        document: userData.profile?.document || '',
        document_type: userData.profile?.document_type || 'CPF',
        trade_name: userData.profile?.trade_name || '',
        avatar_url: userData.profile?.avatar_url || '',
        birth_date: userData.profile?.birth_date || '',
        gender: userData.profile?.gender || 'OTHER',
        phones: userData.profile?.phones || [],
        addresses: userData.profile?.addresses || [],
        emails: userData.profile?.emails || [],
        photos: userData.profile?.photos || [],
      },
    };

    console.log('🔍 UsersSettings - Usuário normalizado:', normalizedUser);
    return normalizedUser;
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // Se for ADMIN, buscar apenas usuários da mesma câmara
      if (priorityRole === 'ADMIN' && user?.chamber_id) {
        const response = await axios.get(`${apiBaseUrl}/users?chamber_id=${user.chamber_id}`);
        // Filtrar usuários MASTER para ADMIN
        const filteredUsers = response.data.filter((user: User) => user.role !== 'MASTER');
        const normalizedUsers = filteredUsers.map(normalizeUserData);
        console.log('🔍 UsersSettings - Usuários carregados (ADMIN):', normalizedUsers);
        setUsers(normalizedUsers);
        setFilteredUsers(normalizedUsers);
      } else {
        // Para MASTER ou outros roles, buscar todos os usuários
        const response = await axios.get(`${apiBaseUrl}/users`);
        const normalizedUsers = response.data.map(normalizeUserData);
        console.log('🔍 UsersSettings - Usuários carregados (MASTER):', normalizedUsers);
        setUsers(normalizedUsers);
        setFilteredUsers(normalizedUsers);
      }
    } catch (error) {
      console.error('Erro ao buscar usuários:', error);
      toast.error('Erro ao carregar usuários', {
        position: 'top-center',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const filtered = users.filter(
      user =>
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.profile?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        roleLabels[user.role]?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.profile?.phones?.some(phone =>
          phone.number.toLowerCase().includes(searchTerm.toLowerCase()),
        ) ||
        false,
    );
    setFilteredUsers(filtered);
  }, [searchTerm, users]);

  const handleCreateUser = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // Validação: ADMIN não pode criar usuários MASTER
      if (priorityRole === 'ADMIN' && formData.role === 'MASTER') {
        toast.error('ADMINs não podem criar usuários com perfil MASTER', {
          position: 'top-center',
        });
        return;
      }

      // Se for ADMIN, forçar a câmara do usuário logado
      let chamberId = formData.chamber_id === 'none' ? null : formData.chamber_id;
      if (priorityRole === 'ADMIN' && user?.chamber_id) {
        chamberId = user.chamber_id;
      }

      const userData = {
        email: formData.email,
        password: formData.password,
        role: formData.role,
        name: formData.name,
        chamber_id: chamberId,
        // Profile data
        profile: {
          name: formData.name,
          document: formData.document,
          document_type: formData.document_type,
          trade_name: formData.trade_name,
          birth_date: formData.birth_date ? new Date(formData.birth_date).toISOString() : null,
          gender: formData.gender,
          // Phone data
          phones: formData.phone_number
            ? [
                {
                  type: formData.phone_type,
                  number: formData.phone_number,
                  is_primary: formData.phone_is_primary,
                },
              ]
            : [],
          // Address data
          addresses: formData.street
            ? [
                {
                  type: formData.address_type,
                  street: formData.street,
                  number: formData.number,
                  complement: formData.complement,
                  district: formData.district,
                  city: formData.city,
                  state: formData.state,
                  zip_code: formData.zip_code,
                  country: formData.country,
                  is_primary: formData.address_is_primary,
                },
              ]
            : [],
          // Additional email data
          emails: formData.additional_email
            ? [
                {
                  email: formData.additional_email,
                  is_primary: formData.email_is_primary,
                },
              ]
            : [],
        },
      };
      await axios.post(`${apiBaseUrl}/users`, userData);
      toast.success('Usuário criado com sucesso!', {
        position: 'top-center',
      });
      setIsCreateModalOpen(false);
      setFormData({
        email: '',
        password: '',
        role: 'CLIENT',
        name: '',
        chamber_id: 'none',
        document: '',
        document_type: 'CPF',
        trade_name: '',
        birth_date: '',
        gender: 'OTHER',
        phone_number: '',
        phone_type: 'MOBILE',
        phone_is_primary: true,
        address_type: 'RESIDENTIAL',
        street: '',
        number: '',
        complement: '',
        district: '',
        city: '',
        state: '',
        zip_code: '',
        country: 'Brasil',
        address_is_primary: true,
        additional_email: '',
        email_is_primary: false,
      });
      fetchUsers();
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
      toast.error('Erro ao criar usuário', {
        position: 'top-center',
      });
    }
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // Validação: ADMIN não pode editar usuários para MASTER
      if (priorityRole === 'ADMIN' && formData.role === 'MASTER') {
        toast.error('ADMINs não podem alterar usuários para perfil MASTER', {
          position: 'top-center',
        });
        return;
      }

      // Se for ADMIN, forçar a câmara do usuário logado
      let chamberId = formData.chamber_id === 'none' ? null : formData.chamber_id;
      if (priorityRole === 'ADMIN' && user?.chamber_id) {
        chamberId = user.chamber_id;
      }

      const updateData: Record<string, any> = {
        email: formData.email,
        role: formData.role,
        name: formData.name,
        chamber_id: chamberId,
        // WhatsApp field for backend
        whatsapp: formData.phone_number,
        // Profile data
        profile: {
          name: formData.name,
          document: formData.document,
          document_type: formData.document_type,
          trade_name: formData.trade_name,
          birth_date: formData.birth_date ? new Date(formData.birth_date).toISOString() : null,
          gender: formData.gender,
          // Phone data
          phones: formData.phone_number
            ? [
                {
                  type: formData.phone_type,
                  number: formData.phone_number,
                  is_primary: formData.phone_is_primary,
                },
              ]
            : [],
          // Address data
          addresses: formData.street
            ? [
                {
                  type: formData.address_type,
                  street: formData.street,
                  number: formData.number,
                  complement: formData.complement,
                  district: formData.district,
                  city: formData.city,
                  state: formData.state,
                  zip_code: formData.zip_code,
                  country: formData.country,
                  is_primary: formData.address_is_primary,
                },
              ]
            : [],
          // Additional email data
          emails: formData.additional_email
            ? [
                {
                  email: formData.additional_email,
                  is_primary: formData.email_is_primary,
                },
              ]
            : [],
        },
      };

      if (formData.password) {
        updateData.password = formData.password;
      }

      await axios.patch(`${apiBaseUrl}/users/${selectedUser.id}`, updateData);
      toast.success('Usuário atualizado com sucesso!', {
        position: 'top-center',
      });
      setIsEditModalOpen(false);
      setSelectedUser(null);
      setFormData({
        email: '',
        password: '',
        role: 'CLIENT',
        name: '',
        chamber_id: 'none',
        document: '',
        document_type: 'CPF',
        trade_name: '',
        birth_date: '',
        gender: 'OTHER',
        phone_number: '',
        phone_type: 'MOBILE',
        phone_is_primary: true,
        address_type: 'RESIDENTIAL',
        street: '',
        number: '',
        complement: '',
        district: '',
        city: '',
        state: '',
        zip_code: '',
        country: 'Brasil',
        address_is_primary: true,
        additional_email: '',
        email_is_primary: false,
      });
      fetchUsers();
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
      toast.error('Erro ao atualizar usuário', {
        position: 'top-center',
      });
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // Primeiro, verificar vínculos do usuário
      console.log('🔍 Verificando vínculos do usuário:', userToDelete);
      const relationshipsResponse = await axios.get(
        `${apiBaseUrl}/users/${userToDelete}/relationships`,
      );
      const relationships = relationshipsResponse.data;

      console.log('📊 Vínculos encontrados:', relationships);

      // Se não pode deletar, mostrar motivos
      if (!relationships.canDelete) {
        const reasons = relationships.blockingReasons.join(', ');
        toast.error(`Não é possível excluir o usuário: ${reasons}`, {
          position: 'top-center',
          duration: 5000,
        });
        setShowDeleteModal(false);
        setUserToDelete(null);
        return;
      }

      // Se pode deletar, mostrar resumo e confirmar
      const summary = [
        relationships.counts.logEvents > 0 ? `${relationships.counts.logEvents} log(s)` : null,
        relationships.counts.conflictParties > 0
          ? `${relationships.counts.conflictParties} participação(ões) em conflitos`
          : null,
        relationships.counts.conflictsAsClaimant > 0
          ? `${relationships.counts.conflictsAsClaimant} conflito(s) como requerente`
          : null,
        relationships.counts.conflictsAsRespondent > 0
          ? `${relationships.counts.conflictsAsRespondent} conflito(s) como requerido`
          : null,
      ]
        .filter(Boolean)
        .join(', ');

      // Mostrar modal de confirmação detalhado
      setDeleteConfirmationData({
        user: relationships.user,
        summary: summary,
        userId: userToDelete,
      });
      setShowDeleteModal(false);
      setShowDeleteConfirmationModal(true);
      return;

      // Proceder com a exclusão
      await axios.delete(`${apiBaseUrl}/users/${userToDelete}`);
      toast.success('Usuário excluído com sucesso!', {
        position: 'top-center',
      });
      setShowDeleteModal(false);
      setUserToDelete(null);
      fetchUsers();
    } catch (error) {
      console.error('Erro ao excluir usuário:', error);
      toast.error('Erro ao excluir usuário', {
        position: 'top-center',
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmationData) return;

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // Proceder com a exclusão
      await axios.delete(`${apiBaseUrl}/users/${deleteConfirmationData.userId}`);

      toast.success('Usuário excluído com sucesso!', {
        position: 'top-center',
      });

      setShowDeleteConfirmationModal(false);
      setDeleteConfirmationData(null);
      setUserToDelete(null);
      fetchUsers();
    } catch (error) {
      console.error('Erro ao excluir usuário:', error);
      toast.error('Erro ao excluir usuário', {
        position: 'top-center',
      });
    }
  };

  const handleToggleActive = async (userId: string) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;
      await axios.patch(`${apiBaseUrl}/users/${userId}/toggle-active`);
      toast.success('Status do usuário alterado com sucesso!', {
        position: 'top-center',
      });
      fetchUsers();
    } catch (error) {
      console.error('Erro ao alterar status do usuário:', error);
      toast.error('Erro ao alterar status do usuário', {
        position: 'top-center',
      });
    }
  };

  const openEditModal = (user: User) => {
    const normalizedUser = normalizeUserData(user);
    setSelectedUser(normalizedUser);
    setFormData({
      email: normalizedUser.email,
      password: '',
      role: normalizedUser.role,
      name: normalizedUser.profile?.name || normalizedUser.email.split('@')[0],
      chamber_id: normalizedUser.chamber_id || 'none',
      document: normalizedUser.profile?.document || '',
      document_type: normalizedUser.profile?.document_type || 'CPF',
      trade_name: normalizedUser.profile?.trade_name || '',
      birth_date: normalizedUser.profile?.birth_date || '',
      gender: normalizedUser.profile?.gender || 'OTHER',
      phone_number: normalizedUser.profile?.phones?.[0]?.number || '',
      phone_type: normalizedUser.profile?.phones?.[0]?.type || 'MOBILE',
      phone_is_primary: normalizedUser.profile?.phones?.[0]?.is_primary || true,
      address_type: normalizedUser.profile?.addresses?.[0]?.type || 'RESIDENTIAL',
      street: normalizedUser.profile?.addresses?.[0]?.street || '',
      number: normalizedUser.profile?.addresses?.[0]?.number || '',
      complement: normalizedUser.profile?.addresses?.[0]?.complement || '',
      district: normalizedUser.profile?.addresses?.[0]?.district || '',
      city: normalizedUser.profile?.addresses?.[0]?.city || '',
      state: normalizedUser.profile?.addresses?.[0]?.state || '',
      zip_code: normalizedUser.profile?.addresses?.[0]?.zip_code || '',
      country: normalizedUser.profile?.addresses?.[0]?.country || 'Brasil',
      address_is_primary: normalizedUser.profile?.addresses?.[0]?.is_primary || true,
      additional_email: normalizedUser.profile?.emails?.[0]?.email || '',
      email_is_primary: normalizedUser.profile?.emails?.[0]?.is_primary || false,
    });
    setIsEditModalOpen(true);
  };

  const openCreateModal = () => {
    setFormData({
      email: '',
      password: '',
      role: 'USER',
      name: '',
      chamber_id: 'none',
      document: '',
      document_type: 'CPF',
      trade_name: '',
      birth_date: '',
      gender: 'OTHER',
      phone_number: '',
      phone_type: 'MOBILE',
      phone_is_primary: true,
      address_type: 'RESIDENTIAL',
      street: '',
      number: '',
      complement: '',
      district: '',
      city: '',
      state: '',
      zip_code: '',
      country: 'Brasil',
      address_is_primary: true,
      additional_email: '',
      email_is_primary: false,
    });
    setIsCreateModalOpen(true);
  };

  const openDeleteModal = (userId: string) => {
    setUserToDelete(userId);
    setShowDeleteModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Carregando usuários...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Gerenciar Usuários</h2>
            <p className="text-gray-600">
              {priorityRole === 'ADMIN'
                ? 'Visualize e gerencie usuários da sua câmara'
                : 'Visualize e gerencie todos os usuários do sistema'}
            </p>
          </div>
          {hasPermission(PERMISSIONS.USERS_CREATE) && (
            <Button onClick={openCreateModal} className="flex items-center gap-2">
              <UserPlus className="w-4 h-4" />
              Novo Usuário
            </Button>
          )}
        </div>
      </div>

      {/* Search Section */}
      <div className="flex-shrink-0 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Buscar por nome, email, perfil ou telefone..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Users Table Section - Ocupa todo o espaço restante */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="bg-white rounded-lg shadow flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Usuário
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Perfil
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Câmara
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Telefone
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Criado em
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredUsers.map(user => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                            <span className="text-sm font-medium text-gray-700">
                              {(user.profile?.name || user.email.split('@')[0])
                                ?.charAt(0)
                                .toUpperCase() || 'U'}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {user.profile?.name || user.email.split('@')[0] || 'Nome não informado'}
                          </div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                          <div className="text-xs text-gray-400">ID: {user.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={roleColors[user.role] || 'bg-gray-100 text-gray-800'}>
                        {roleLabels[user.role] || user.role}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {user.chamber_id
                          ? chambers.find(c => c.id === user.chamber_id)?.name ||
                            'Câmara não encontrada'
                          : 'Nenhuma'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        {user.profile?.phones && user.profile.phones.length > 0 ? (
                          user.profile.phones
                            .filter(phone => phone.is_primary)
                            .map(phone => (
                              <span key={phone.id} className="block">
                                {formatPhone(phone.number)}
                              </span>
                            ))
                        ) : (
                          <span className="text-gray-400">Não informado</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        {user.is_active ? (
                          <Eye className="w-4 h-4 text-green-500 mr-2" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-red-500 mr-2" />
                        )}
                        <span
                          className={`text-sm ${user.is_active ? 'text-green-600' : 'text-red-600'}`}
                        >
                          {user.is_active ? 'Ativo' : 'Inativo'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(user.created_at).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-medium">
                      <div className="relative dropdown-container">
                        <Button
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={() => setOpenDropdown(openDropdown === user.id ? null : user.id)}
                        >
                          <span className="sr-only">Abrir menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                        {openDropdown === user.id && (
                          <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 shadow-lg rounded-md z-50 py-2">
                            {hasPermission(PERMISSIONS.USERS_EDIT) && (
                              <button
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                                onClick={() => {
                                  openEditModal(user);
                                  setOpenDropdown(null);
                                }}
                              >
                                <Pencil className="mr-2 h-4 w-4" />
                                Editar
                              </button>
                            )}
                            {hasPermission(PERMISSIONS.USERS_DELETE) && (
                              <>
                                <button
                                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                                  onClick={() => {
                                    openDeleteModal(user.id);
                                    setOpenDropdown(null);
                                  }}
                                >
                                  <Trash2 className="mr-2 h-4 w-4" />
                                  Excluir
                                </button>
                                <button
                                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center"
                                  onClick={() => {
                                    handleToggleActive(user.id);
                                    setOpenDropdown(null);
                                  }}
                                >
                                  {user.is_active ? (
                                    <EyeOff className="mr-2 h-4 w-4" />
                                  ) : (
                                    <Eye className="mr-2 h-4 w-4" />
                                  )}
                                  {user.is_active ? 'Desativar' : 'Ativar'}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="mb-6">
              <h3 className="text-xl font-semibold">Criar Novo Usuário</h3>
              <p className="text-sm text-gray-600">
                Preencha todos os dados para criar um novo usuário.
              </p>
            </div>

            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="basic" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Básicos
                </TabsTrigger>
                <TabsTrigger value="profile" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Perfil
                </TabsTrigger>
                <TabsTrigger value="phone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Telefone
                </TabsTrigger>
                <TabsTrigger value="address" className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Endereço
                </TabsTrigger>
                <TabsTrigger value="email" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email
                </TabsTrigger>
              </TabsList>

              {/* Aba Dados Básicos */}
              <TabsContent value="basic" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      placeholder="usuario@exemplo.com"
                    />
                  </div>

                  <div>
                    <Label htmlFor="password">Senha *</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={e => setFormData({ ...formData, password: e.target.value })}
                      placeholder="••••••••"
                    />
                  </div>

                  <div>
                    <Label htmlFor="role">Perfil *</Label>
                    <Select
                      value={formData.role}
                      onValueChange={(
                        value:
                          | 'MASTER'
                          | 'ADMIN'
                          | 'CLIENT'
                          | 'USER'
                          | 'CLAIMANT'
                          | 'RESPONDENT'
                          | 'APPLICANT'
                          | 'MEDIATOR'
                          | 'ARBITRATOR'
                          | 'SECRETARY',
                      ) => setFormData({ ...formData, role: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        {Object.entries(roleLabels)
                          .filter(([key]) => {
                            if (priorityRole === 'ADMIN' && key === 'MASTER') {
                              return false;
                            }
                            return true;
                          })
                          .map(([key, label]) => (
                            <SelectItem key={key} value={key}>
                              {label}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="name">Nome Completo *</Label>
                    <Input
                      id="name"
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Nome completo do usuário"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="chamber_id">Câmara</Label>
                    {priorityRole === 'ADMIN' && user?.chamber_id ? (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <p className="text-sm text-gray-600">
                          {chambers.find(c => c.id === user.chamber_id)?.name ||
                            'Câmara do usuário'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          ADMINs só podem criar usuários na sua própria câmara
                        </p>
                      </div>
                    ) : (
                      <Select
                        value={formData.chamber_id}
                        onValueChange={value => setFormData({ ...formData, chamber_id: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a câmara" />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                          <SelectItem value="none">Nenhuma</SelectItem>
                          {chambers.map(chamber => (
                            <SelectItem key={chamber.id} value={chamber.id}>
                              {chamber.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Aba Dados do Perfil */}
              <TabsContent value="profile" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="document_type">Tipo de Documento</Label>
                    <Select
                      value={formData.document_type}
                      onValueChange={value => setFormData({ ...formData, document_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="CPF">CPF</SelectItem>
                        <SelectItem value="CNPJ">CNPJ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="document">Documento</Label>
                    <Input
                      id="document"
                      type="text"
                      value={formData.document}
                      onChange={e => setFormData({ ...formData, document: e.target.value })}
                      placeholder={
                        formData.document_type === 'CPF' ? '000.000.000-00' : '00.000.000/0000-00'
                      }
                    />
                  </div>

                  <div>
                    <Label htmlFor="trade_name">Nome Fantasia</Label>
                    <Input
                      id="trade_name"
                      type="text"
                      value={formData.trade_name}
                      onChange={e => setFormData({ ...formData, trade_name: e.target.value })}
                      placeholder="Nome fantasia (opcional)"
                    />
                  </div>

                  <div>
                    <Label htmlFor="birth_date">Data de Nascimento</Label>
                    <Input
                      id="birth_date"
                      type="date"
                      value={formData.birth_date}
                      onChange={e => setFormData({ ...formData, birth_date: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="gender">Gênero</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={value => setFormData({ ...formData, gender: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="MALE">Masculino</SelectItem>
                        <SelectItem value="FEMALE">Feminino</SelectItem>
                        <SelectItem value="OTHER">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </TabsContent>

              {/* Aba Telefone */}
              <TabsContent value="phone" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone_type">Tipo de Telefone</Label>
                    <Select
                      value={formData.phone_type}
                      onValueChange={value => setFormData({ ...formData, phone_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="MOBILE">Celular</SelectItem>
                        <SelectItem value="LANDLINE">Residencial</SelectItem>
                        <SelectItem value="COMMERCIAL">Comercial</SelectItem>
                        <SelectItem value="OTHER">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="phone_number">Número de Telefone</Label>
                    <Input
                      id="phone_number"
                      type="tel"
                      value={formData.phone_number}
                      onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                      placeholder="(00) 00000-0000"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="phone_is_primary"
                        checked={formData.phone_is_primary}
                        onChange={e =>
                          setFormData({ ...formData, phone_is_primary: e.target.checked })
                        }
                        className="rounded"
                      />
                      <Label htmlFor="phone_is_primary">Telefone principal</Label>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Aba Endereço */}
              <TabsContent value="address" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="address_type">Tipo de Endereço</Label>
                    <Select
                      value={formData.address_type}
                      onValueChange={value => setFormData({ ...formData, address_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="RESIDENTIAL">Residencial</SelectItem>
                        <SelectItem value="COMMERCIAL">Comercial</SelectItem>
                        <SelectItem value="BILLING">Cobrança</SelectItem>
                        <SelectItem value="DELIVERY">Entrega</SelectItem>
                        <SelectItem value="OTHER">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="zip_code">CEP</Label>
                    <Input
                      id="zip_code"
                      type="text"
                      value={formData.zip_code}
                      onChange={e => setFormData({ ...formData, zip_code: e.target.value })}
                      placeholder="00000-000"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="street">Rua</Label>
                    <Input
                      id="street"
                      type="text"
                      value={formData.street}
                      onChange={e => setFormData({ ...formData, street: e.target.value })}
                      placeholder="Nome da rua"
                    />
                  </div>

                  <div>
                    <Label htmlFor="number">Número</Label>
                    <Input
                      id="number"
                      type="text"
                      value={formData.number}
                      onChange={e => setFormData({ ...formData, number: e.target.value })}
                      placeholder="123"
                    />
                  </div>

                  <div>
                    <Label htmlFor="complement">Complemento</Label>
                    <Input
                      id="complement"
                      type="text"
                      value={formData.complement}
                      onChange={e => setFormData({ ...formData, complement: e.target.value })}
                      placeholder="Apto, bloco, etc."
                    />
                  </div>

                  <div>
                    <Label htmlFor="district">Bairro</Label>
                    <Input
                      id="district"
                      type="text"
                      value={formData.district}
                      onChange={e => setFormData({ ...formData, district: e.target.value })}
                      placeholder="Nome do bairro"
                    />
                  </div>

                  <div>
                    <Label htmlFor="city">Cidade</Label>
                    <Input
                      id="city"
                      type="text"
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Nome da cidade"
                    />
                  </div>

                  <div>
                    <Label htmlFor="state">Estado</Label>
                    <Input
                      id="state"
                      type="text"
                      value={formData.state}
                      onChange={e => setFormData({ ...formData, state: e.target.value })}
                      placeholder="UF"
                    />
                  </div>

                  <div>
                    <Label htmlFor="country">País</Label>
                    <Input
                      id="country"
                      type="text"
                      value={formData.country}
                      onChange={e => setFormData({ ...formData, country: e.target.value })}
                      placeholder="Brasil"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="address_is_primary"
                        checked={formData.address_is_primary}
                        onChange={e =>
                          setFormData({ ...formData, address_is_primary: e.target.checked })
                        }
                        className="rounded"
                      />
                      <Label htmlFor="address_is_primary">Endereço principal</Label>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Aba Email Adicional */}
              <TabsContent value="email" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="additional_email">Email Secundário</Label>
                    <Input
                      id="additional_email"
                      type="email"
                      value={formData.additional_email}
                      onChange={e => setFormData({ ...formData, additional_email: e.target.value })}
                      placeholder="email.secundario@exemplo.com"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="email_is_primary"
                      checked={formData.email_is_primary}
                      onChange={e =>
                        setFormData({ ...formData, email_is_primary: e.target.checked })
                      }
                      className="rounded"
                    />
                    <Label htmlFor="email_is_primary">Email principal</Label>
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
              <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreateUser}>Criar Usuário</Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="mb-6">
              <h3 className="text-xl font-semibold">Editar Usuário</h3>
              <p className="text-sm text-gray-600">
                Altere os dados do usuário conforme necessário.
              </p>
            </div>

            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-5">
                <TabsTrigger value="basic" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Básicos
                </TabsTrigger>
                <TabsTrigger value="profile" className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Perfil
                </TabsTrigger>
                <TabsTrigger value="phone" className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Telefone
                </TabsTrigger>
                <TabsTrigger value="address" className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Endereço
                </TabsTrigger>
                <TabsTrigger value="email" className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email
                </TabsTrigger>
              </TabsList>

              {/* Aba Dados Básicos */}
              <TabsContent value="basic" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-email">Email *</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      value={formData.email}
                      onChange={e => setFormData({ ...formData, email: e.target.value })}
                      placeholder="usuario@exemplo.com"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-password">
                      Nova Senha (deixe em branco para não alterar)
                    </Label>
                    <Input
                      id="edit-password"
                      type="password"
                      value={formData.password}
                      onChange={e => setFormData({ ...formData, password: e.target.value })}
                      placeholder="••••••••"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-role">Perfil *</Label>
                    <Select
                      value={formData.role}
                      onValueChange={(
                        value:
                          | 'MASTER'
                          | 'ADMIN'
                          | 'CLIENT'
                          | 'USER'
                          | 'CLAIMANT'
                          | 'RESPONDENT'
                          | 'APPLICANT'
                          | 'MEDIATOR'
                          | 'ARBITRATOR'
                          | 'SECRETARY',
                      ) => setFormData({ ...formData, role: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        {Object.entries(roleLabels)
                          .filter(([key]) => {
                            if (priorityRole === 'ADMIN' && key === 'MASTER') {
                              return false;
                            }
                            return true;
                          })
                          .map(([key, label]) => (
                            <SelectItem key={key} value={key}>
                              {label}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="edit-name">Nome Completo *</Label>
                    <Input
                      id="edit-name"
                      type="text"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Nome completo do usuário"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="edit-chamber_id">Câmara</Label>
                    {priorityRole === 'ADMIN' && user?.chamber_id ? (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                        <p className="text-sm text-gray-600">
                          {chambers.find(c => c.id === user.chamber_id)?.name ||
                            'Câmara do usuário'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          ADMINs só podem editar usuários na sua própria câmara
                        </p>
                      </div>
                    ) : (
                      <Select
                        value={formData.chamber_id}
                        onValueChange={value => setFormData({ ...formData, chamber_id: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione a câmara" />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                          <SelectItem value="none">Nenhuma</SelectItem>
                          {chambers.map(chamber => (
                            <SelectItem key={chamber.id} value={chamber.id}>
                              {chamber.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
              </TabsContent>

              {/* Aba Dados do Perfil */}
              <TabsContent value="profile" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-document_type">Tipo de Documento</Label>
                    <Select
                      value={formData.document_type}
                      onValueChange={value => setFormData({ ...formData, document_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="CPF">CPF</SelectItem>
                        <SelectItem value="CNPJ">CNPJ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="edit-document">Documento</Label>
                    <Input
                      id="edit-document"
                      type="text"
                      value={formData.document}
                      onChange={e => setFormData({ ...formData, document: e.target.value })}
                      placeholder={
                        formData.document_type === 'CPF' ? '000.000.000-00' : '00.000.000/0000-00'
                      }
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-trade_name">Nome Fantasia</Label>
                    <Input
                      id="edit-trade_name"
                      type="text"
                      value={formData.trade_name}
                      onChange={e => setFormData({ ...formData, trade_name: e.target.value })}
                      placeholder="Nome fantasia (opcional)"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-birth_date">Data de Nascimento</Label>
                    <Input
                      id="edit-birth_date"
                      type="date"
                      value={formData.birth_date}
                      onChange={e => setFormData({ ...formData, birth_date: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-gender">Gênero</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={value => setFormData({ ...formData, gender: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="MALE">Masculino</SelectItem>
                        <SelectItem value="FEMALE">Feminino</SelectItem>
                        <SelectItem value="OTHER">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </TabsContent>

              {/* Aba Telefone */}
              <TabsContent value="phone" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-phone_type">Tipo de Telefone</Label>
                    <Select
                      value={formData.phone_type}
                      onValueChange={value => setFormData({ ...formData, phone_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="MOBILE">Celular</SelectItem>
                        <SelectItem value="LANDLINE">Residencial</SelectItem>
                        <SelectItem value="COMMERCIAL">Comercial</SelectItem>
                        <SelectItem value="OTHER">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="edit-phone_number">Número de Telefone</Label>
                    <Input
                      id="edit-phone_number"
                      type="tel"
                      value={formData.phone_number}
                      onChange={e => setFormData({ ...formData, phone_number: e.target.value })}
                      placeholder="(00) 00000-0000"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="edit-phone_is_primary"
                        checked={formData.phone_is_primary}
                        onChange={e =>
                          setFormData({ ...formData, phone_is_primary: e.target.checked })
                        }
                        className="rounded"
                      />
                      <Label htmlFor="edit-phone_is_primary">Telefone principal</Label>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Aba Endereço */}
              <TabsContent value="address" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-address_type">Tipo de Endereço</Label>
                    <Select
                      value={formData.address_type}
                      onValueChange={value => setFormData({ ...formData, address_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white">
                        <SelectItem value="RESIDENTIAL">Residencial</SelectItem>
                        <SelectItem value="COMMERCIAL">Comercial</SelectItem>
                        <SelectItem value="BILLING">Cobrança</SelectItem>
                        <SelectItem value="DELIVERY">Entrega</SelectItem>
                        <SelectItem value="OTHER">Outro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="edit-zip_code">CEP</Label>
                    <Input
                      id="edit-zip_code"
                      type="text"
                      value={formData.zip_code}
                      onChange={e => setFormData({ ...formData, zip_code: e.target.value })}
                      placeholder="00000-000"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Label htmlFor="edit-street">Rua</Label>
                    <Input
                      id="edit-street"
                      type="text"
                      value={formData.street}
                      onChange={e => setFormData({ ...formData, street: e.target.value })}
                      placeholder="Nome da rua"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-number">Número</Label>
                    <Input
                      id="edit-number"
                      type="text"
                      value={formData.number}
                      onChange={e => setFormData({ ...formData, number: e.target.value })}
                      placeholder="123"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-complement">Complemento</Label>
                    <Input
                      id="edit-complement"
                      type="text"
                      value={formData.complement}
                      onChange={e => setFormData({ ...formData, complement: e.target.value })}
                      placeholder="Apto, bloco, etc."
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-district">Bairro</Label>
                    <Input
                      id="edit-district"
                      type="text"
                      value={formData.district}
                      onChange={e => setFormData({ ...formData, district: e.target.value })}
                      placeholder="Nome do bairro"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-city">Cidade</Label>
                    <Input
                      id="edit-city"
                      type="text"
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Nome da cidade"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-state">Estado</Label>
                    <Input
                      id="edit-state"
                      type="text"
                      value={formData.state}
                      onChange={e => setFormData({ ...formData, state: e.target.value })}
                      placeholder="UF"
                    />
                  </div>

                  <div>
                    <Label htmlFor="edit-country">País</Label>
                    <Input
                      id="edit-country"
                      type="text"
                      value={formData.country}
                      onChange={e => setFormData({ ...formData, country: e.target.value })}
                      placeholder="Brasil"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="edit-address_is_primary"
                        checked={formData.address_is_primary}
                        onChange={e =>
                          setFormData({ ...formData, address_is_primary: e.target.checked })
                        }
                        className="rounded"
                      />
                      <Label htmlFor="edit-address_is_primary">Endereço principal</Label>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Aba Email Adicional */}
              <TabsContent value="email" className="space-y-4 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-additional_email">Email Secundário</Label>
                    <Input
                      id="edit-additional_email"
                      type="email"
                      value={formData.additional_email}
                      onChange={e => setFormData({ ...formData, additional_email: e.target.value })}
                      placeholder="email.secundario@exemplo.com"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="edit-email_is_primary"
                      checked={formData.email_is_primary}
                      onChange={e =>
                        setFormData({ ...formData, email_is_primary: e.target.checked })
                      }
                      className="rounded"
                    />
                    <Label htmlFor="edit-email_is_primary">Email principal</Label>
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
              <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleUpdateUser}>Salvar Alterações</Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 border border-gray-200">
              <div className="sm:flex sm:items-start">
                <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">Excluir Usuário</h3>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500">
                      Tem certeza que deseja excluir este usuário? Esta ação não pode ser desfeita.
                    </p>
                  </div>
                </div>
              </div>
              <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                <Button
                  variant="destructive"
                  onClick={handleDeleteUser}
                  className="w-full sm:w-auto"
                >
                  Excluir
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowDeleteModal(false)}
                  className="w-full sm:w-auto sm:mr-3"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredUsers.length === 0 && (
        <div className="text-center py-8">
          <div className="text-gray-400 mb-4">
            <UserPlus className="w-12 h-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchTerm ? 'Nenhum usuário encontrado' : 'Nenhum usuário cadastrado'}
          </h3>
          <p className="text-gray-500">
            {searchTerm
              ? 'Tente ajustar os termos de busca.'
              : 'Comece criando o primeiro usuário.'}
          </p>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirmationModal && deleteConfirmationData && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6 border border-gray-200">
              <div className="sm:flex sm:items-start">
                <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-red-100 sm:mx-0 sm:h-10 sm:w-10">
                  <Trash2 className="w-5 h-5 text-red-600" />
                </div>
                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left">
                  <h3 className="text-lg leading-6 font-medium text-gray-900">
                    Confirmar Exclusão
                  </h3>
                  <div className="mt-2">
                    <p className="text-sm text-gray-500">
                      Confirma a exclusão do usuário{' '}
                      <strong>{deleteConfirmationData.user.name}</strong>?
                    </p>
                    {deleteConfirmationData.summary && (
                      <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                        <p className="text-sm text-yellow-800">
                          <strong>Dados que serão removidos:</strong>
                        </p>
                        <p className="text-sm text-yellow-700 mt-1">
                          {deleteConfirmationData.summary}
                        </p>
                      </div>
                    )}
                    <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
                      <p className="text-sm text-red-800">
                        <strong>⚠️ Esta ação não pode ser desfeita!</strong>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-5 sm:mt-4 sm:flex sm:flex-row-reverse">
                <Button
                  variant="destructive"
                  onClick={handleConfirmDelete}
                  className="w-full sm:w-auto"
                >
                  Confirmar Exclusão
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowDeleteConfirmationModal(false);
                    setDeleteConfirmationData(null);
                  }}
                  className="w-full sm:w-auto sm:mr-3"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

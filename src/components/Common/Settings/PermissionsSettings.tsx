import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Pencil, Trash2, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';

interface Permission {
  id: string;
  name: string;
  label: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export default function PermissionsSettings() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [filteredPermissions, setFilteredPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPermission, setSelectedPermission] = useState<Permission | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [permissionToDelete, setPermissionToDelete] = useState<string | null>(null);

  // Estados para formulários
  const [formData, setFormData] = useState({
    name: '',
    label: '',
    description: '',
  });

  const fetchPermissions = async () => {
    try {
      setLoading(true);
      const apiBaseUrl = import.meta.env.VITE_API_URL;
      const response = await axios.get(`${apiBaseUrl}/permissions`);
      setPermissions(response.data);
      setFilteredPermissions(response.data);
    } catch (error) {
      console.error('Erro ao buscar permissões:', error);
      toast.error('Erro ao carregar permissões');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  useEffect(() => {
    const filtered = permissions.filter(
      permission =>
        permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (permission.description &&
          permission.description.toLowerCase().includes(searchTerm.toLowerCase())),
    );
    setFilteredPermissions(filtered);
  }, [searchTerm, permissions]);

  const handleCreatePermission = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      const permissionData = {
        name: formData.name,
        label: formData.label,
        description: formData.description || undefined,
      };

      await axios.post(`${apiBaseUrl}/permissions`, permissionData);
      toast.success('Permissão criada com sucesso!');
      setIsCreateModalOpen(false);
      setFormData({ name: '', label: '', description: '' });
      fetchPermissions();
    } catch (error) {
      console.error('Erro ao criar permissão:', error);
      toast.error('Erro ao criar permissão');
    }
  };

  const handleUpdatePermission = async () => {
    if (!selectedPermission) return;

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      const updateData = {
        name: formData.name,
        label: formData.label,
        description: formData.description || undefined,
      };

      await axios.patch(`${apiBaseUrl}/permissions/${selectedPermission.id}`, updateData);
      toast.success('Permissão atualizada com sucesso!');
      setIsEditModalOpen(false);
      setSelectedPermission(null);
      setFormData({ name: '', label: '', description: '' });
      fetchPermissions();
    } catch (error) {
      console.error('Erro ao atualizar permissão:', error);
      toast.error('Erro ao atualizar permissão');
    }
  };

  const handleDeletePermission = async () => {
    if (!permissionToDelete) return;

    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;
      await axios.delete(`${apiBaseUrl}/permissions/${permissionToDelete}`);
      toast.success('Permissão excluída com sucesso!');
      setShowDeleteModal(false);
      setPermissionToDelete(null);
      fetchPermissions();
    } catch (error: unknown) {
      console.error('Erro ao excluir permissão:', error);

      // Tratamento específico para diferentes tipos de erro
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as {
          response?: { status: number; data?: { message?: string } | string };
        };

        if (axiosError.response?.status === 400) {
          const responseData = axiosError.response.data;
          const errorMessage =
            typeof responseData === 'object' && responseData?.message
              ? responseData.message
              : typeof responseData === 'string'
                ? responseData
                : 'Erro ao excluir permissão';

          if (
            typeof errorMessage === 'string' &&
            errorMessage.includes('está sendo usada por roles')
          ) {
            toast.error(
              'Não é possível excluir uma permissão que está sendo usada por perfis. Remova a permissão dos perfis primeiro.',
            );
          } else {
            toast.error(errorMessage);
          }
        } else if (axiosError.response?.status === 404) {
          toast.error('Permissão não encontrada');
        } else if (axiosError.response?.status === 403) {
          toast.error('Você não tem permissão para excluir permissões');
        } else {
          toast.error('Erro ao excluir permissão. Tente novamente.');
        }
      } else {
        toast.error('Erro ao excluir permissão. Tente novamente.');
      }
    }
  };

  const openEditModal = (permission: Permission) => {
    setSelectedPermission(permission);
    setFormData({
      name: permission.name,
      label: permission.label,
      description: permission.description || '',
    });
    setIsEditModalOpen(true);
  };

  const openCreateModal = () => {
    setFormData({ name: '', label: '', description: '' });
    setIsCreateModalOpen(true);
  };

  const openDeleteModal = (permissionId: string) => {
    setPermissionToDelete(permissionId);
    setShowDeleteModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Carregando permissões...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Gerenciar Permissões</h2>
            <p className="text-gray-600">Visualize e gerencie todas as permissões do sistema</p>
          </div>
          <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreateModal} className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Nova Permissão
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-white">
              <DialogHeader>
                <DialogTitle>Criar Nova Permissão</DialogTitle>
                <DialogDescription>
                  Preencha os campos abaixo para criar uma nova permissão no sistema.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="user.create"
                  />
                </div>
                <div>
                  <Label htmlFor="label">Rótulo</Label>
                  <Input
                    id="label"
                    value={formData.label}
                    onChange={e => setFormData({ ...formData, label: e.target.value })}
                    placeholder="Criar Usuário"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Descrição</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={e => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Permite criar novos usuários no sistema"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end space-x-2">
                  <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleCreatePermission}>Criar Permissão</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Search Section */}
      <div className="flex-shrink-0 mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Buscar por nome, rótulo ou descrição..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Permissions Table Section - Ocupa todo o espaço restante */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="bg-white rounded-lg shadow flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Nome
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rótulo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descrição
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
                {filteredPermissions.map(permission => (
                  <tr key={permission.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{permission.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="secondary">{permission.label}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700 max-w-xs truncate">
                        {permission.description || 'Sem descrição'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {new Date(permission.created_at).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-medium">
                      <div className="flex items-center justify-end space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(permission)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openDeleteModal(permission.id)}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Editar Permissão</DialogTitle>
            <DialogDescription>
              Modifique os campos abaixo para atualizar a permissão.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-name">Nome</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="user.create"
              />
            </div>
            <div>
              <Label htmlFor="edit-label">Rótulo</Label>
              <Input
                id="edit-label"
                value={formData.label}
                onChange={e => setFormData({ ...formData, label: e.target.value })}
                placeholder="Criar Usuário"
              />
            </div>
            <div>
              <Label htmlFor="edit-description">Descrição</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Permite criar novos usuários no sistema"
                rows={3}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-6">
            <Button variant="outline" onClick={() => setIsEditModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleUpdatePermission}>Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. Confirme se deseja excluir esta permissão.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-600 mb-4">
              Tem certeza que deseja excluir esta permissão? Esta ação não pode ser desfeita.
            </p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-yellow-800 text-sm">
                <strong>⚠️ Atenção:</strong> Se esta permissão estiver sendo usada por perfis de
                usuário, você precisará removê-la dos perfis primeiro antes de excluí-la.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDeletePermission}>
              Excluir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

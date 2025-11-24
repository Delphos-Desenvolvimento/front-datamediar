import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Save, Search, Shield, ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface Permission {
  id: string;
  name: string;
  label: string;
  description?: string;
}

interface RolePermission {
  id: string;
  role: string;
  permission_id: string;
  permission: Permission;
}

// Interface para permissões de conflict roles (que retornam diretamente as permissões)
interface ConflictPermission extends Permission {
  role?: string;
}

interface PermissionGroup {
  name: string;
  label: string;
  permissions: Permission[];
  selectedCount: number;
  totalCount: number;
}

// Função para extrair o nome raiz da permissão
const getPermissionRoot = (permissionName: string): string => {
  return permissionName.split('.')[0];
};

// Função para obter o label do grupo baseado no nome raiz
const getGroupLabel = (rootName: string): string => {
  const groupLabels: Record<string, string> = {
    dashboard: 'Dashboard',
    users: 'Usuários',
    leads: 'Leads',
    clients: 'Clientes',
    settings: 'Configurações',
    cases: 'Casos',
    profile: 'Perfil',
    mediations: 'Mediações',
    reports: 'Relatórios',
    schedule: 'Agenda',
    documents: 'Documentos',
    arbitrations: 'Arbitragens',
    companies: 'Empresas',
    logs: 'Logs e Auditoria',
  };

  return groupLabels[rootName] || rootName.charAt(0).toUpperCase() + rootName.slice(1);
};

// Função para agrupar permissões
const groupPermissions = (
  permissions: Permission[],
  selectedPermissions: string[],
): PermissionGroup[] => {
  const groups: Record<string, Permission[]> = {};

  // Agrupar permissões por nome raiz
  permissions.forEach(permission => {
    const root = getPermissionRoot(permission.name);
    if (!groups[root]) {
      groups[root] = [];
    }
    groups[root].push(permission);
  });

  // Converter para array de grupos
  return Object.entries(groups)
    .map(([root, perms]) => {
      const selectedCount = perms.filter(p => selectedPermissions.includes(p.id)).length;
      return {
        name: root,
        label: getGroupLabel(root),
        permissions: perms.sort((a, b) => a.name.localeCompare(b.name)),
        selectedCount,
        totalCount: perms.length,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
};

const roleLabels: Record<string, string> = {
  // User roles
  MASTER: 'Master',
  ADMIN: 'Administrador',
  CLIENT: 'Cliente',
  USER: 'Usuário',
  // Conflict party roles
  CLAIMANT: 'REQUERENTE',
  RESPONDENT: 'REQUERIDO',
  APPLICANT: 'SOLICITANTE',
  MEDIATOR: 'Mediador',
  ARBITRATOR: 'Árbitro',
  SECRETARY: 'Secretário',
};

const roleColors: Record<string, string> = {
  // User roles
  MASTER: 'bg-purple-100 text-purple-800',
  ADMIN: 'bg-red-100 text-red-800',
  CLIENT: 'bg-yellow-100 text-yellow-800',
  USER: 'bg-gray-100 text-gray-800',
  // Conflict party roles
  CLAIMANT: 'bg-blue-100 text-blue-800',
  RESPONDENT: 'bg-orange-100 text-orange-800',
  MEDIATOR: 'bg-green-100 text-green-800',
  ARBITRATOR: 'bg-indigo-100 text-indigo-800',
  SECRETARY: 'bg-pink-100 text-pink-800',
  APPLICANT: 'bg-teal-100 text-teal-800',
};

export default function RolePermissionsSettings() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState<string>('MASTER');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [groupedPermissions, setGroupedPermissions] = useState<PermissionGroup[]>([]);

  const fetchPermissions = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;
      const response = await axios.get(`${apiBaseUrl}/permissions`);
      setPermissions(response.data);
    } catch (error) {
      console.error('Erro ao buscar permissões:', error);
      toast.error('Erro ao carregar permissões');
    }
  };

  const fetchRolePermissions = async (role: string) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // Usar o endpoint unificado para todos os roles
      const endpoint = `${apiBaseUrl}/role-permissions/role/${role}`;

      console.log('🔍 Buscando permissões para role:', role);
      console.log('🔍 Endpoint:', endpoint);

      const response = await axios.get(endpoint);
      console.log('🔍 Resposta da API:', response.data);

      setRolePermissions(response.data);

      // Mapear permissões - agora todos os roles usam a mesma estrutura
      setSelectedPermissions(response.data.map((rp: RolePermission) => rp.permission_id));

      console.log('🔍 Permissões selecionadas:', selectedPermissions);
    } catch (error) {
      console.error('Erro ao buscar permissões do perfil:', error);
      console.error('Detalhes do erro:', error.response?.data);
      toast.error('Erro ao carregar permissões do perfil');
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchPermissions();
      await fetchRolePermissions(selectedRole);
      setLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    if (selectedRole) {
      fetchRolePermissions(selectedRole);
    }
  }, [selectedRole]);

  // Atualizar grupos quando permissões ou seleções mudarem
  useEffect(() => {
    const groups = groupPermissions(permissions, selectedPermissions);
    setGroupedPermissions(groups);

    // Iniciar com todos os grupos fechados
    setExpandedGroups(new Set());
  }, [permissions, selectedPermissions]);

  const handleSavePermissions = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;
      console.log('🔍 API Base URL:', apiBaseUrl);

      // Usar o endpoint unificado para todos os roles
      const endpoint = `${apiBaseUrl}/role-permissions/assign/${selectedRole}`;

      console.log('🔍 Role selecionado:', selectedRole);
      console.log('🔍 Endpoint final:', endpoint);
      console.log('🔍 Permissões selecionadas:', selectedPermissions);
      console.log('🔍 Número de permissões:', selectedPermissions.length);

      // Verificar se há token de autenticação
      const token = localStorage.getItem('auth-token');
      console.log('🔍 Token presente:', !!token);

      const payload = {
        permissionIds: selectedPermissions,
      };

      console.log('🔍 Payload sendo enviado:', payload);

      const response = await axios.post(endpoint, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('✅ Resposta do servidor:', response.data);
      toast.success('Permissões salvas com sucesso!');
      await fetchRolePermissions(selectedRole);
    } catch (error) {
      console.error('❌ Erro ao salvar permissões:', error);
      console.error('❌ Status do erro:', error.response?.status);
      console.error('❌ Dados do erro:', error.response?.data);
      console.error('❌ Mensagem do erro:', error.message);
      toast.error(`Erro ao salvar permissões: ${error.response?.data?.message || error.message}`);
    }
  };

  const handlePermissionToggle = (permissionId: string) => {
    setSelectedPermissions(prev => {
      if (prev.includes(permissionId)) {
        return prev.filter(id => id !== permissionId);
      } else {
        return [...prev, permissionId];
      }
    });
  };

  const handleSelectAll = () => {
    setSelectedPermissions(permissions.map(p => p.id));
  };

  const handleDeselectAll = () => {
    setSelectedPermissions([]);
  };

  const handleExpandAll = () => {
    const allGroupNames = groupedPermissions.map(group => group.name);
    setExpandedGroups(new Set(allGroupNames));
  };

  const handleCollapseAll = () => {
    setExpandedGroups(new Set());
  };

  const handleToggleGroup = (groupName: string, open: boolean) => {
    setExpandedGroups(prev => {
      const newSet = new Set(prev);
      if (open) {
        newSet.add(groupName);
      } else {
        newSet.delete(groupName);
      }
      return newSet;
    });
  };

  const handleSelectGroup = (group: PermissionGroup) => {
    const groupPermissionIds = group.permissions.map(p => p.id);
    const allSelected = group.permissions.every(p => selectedPermissions.includes(p.id));

    if (allSelected) {
      // Desmarcar todas as permissões do grupo
      setSelectedPermissions(prev => prev.filter(id => !groupPermissionIds.includes(id)));
    } else {
      // Marcar todas as permissões do grupo
      setSelectedPermissions(prev => {
        const newSelected = [...prev];
        groupPermissionIds.forEach(id => {
          if (!newSelected.includes(id)) {
            newSelected.push(id);
          }
        });
        return newSelected;
      });
    }
  };

  const handleDeselectGroup = (group: PermissionGroup) => {
    const groupPermissionIds = group.permissions.map(p => p.id);
    setSelectedPermissions(prev => prev.filter(id => !groupPermissionIds.includes(id)));
  };

  const handlePermissionChange = (permissionId: string, checked: boolean) => {
    if (checked) {
      setSelectedPermissions(prev => [...prev, permissionId]);
    } else {
      setSelectedPermissions(prev => prev.filter(id => id !== permissionId));
    }
  };

  const filteredGroups = groupedPermissions.filter(group =>
    group.permissions.some(
      permission =>
        permission.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (permission.description &&
          permission.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        group.label.toLowerCase().includes(searchTerm.toLowerCase()),
    ),
  );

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
            <h2 className="text-2xl font-bold text-gray-900">Permissões por Perfil</h2>
            <p className="text-gray-600">
              Gerencie as permissões atribuídas a cada perfil do sistema
            </p>
          </div>
          <Button onClick={handleSavePermissions} className="flex items-center gap-2">
            <Save className="w-4 h-4" />
            Salvar Permissões
          </Button>
        </div>
      </div>

      {/* Role Selection Section */}
      <div className="flex-shrink-0 mb-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              Selecionar Perfil
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.entries(roleLabels).map(([role, label]) => (
                <Button
                  key={role}
                  variant={selectedRole === role ? 'default' : 'outline'}
                  onClick={() => setSelectedRole(role)}
                  className="flex items-center gap-2"
                >
                  <Badge className={roleColors[role]}>{label}</Badge>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Current Role Info Section */}
      <div className="flex-shrink-0 mb-4">
        <Card>
          <CardHeader>
            <CardTitle>
              Permissões do Perfil:{' '}
              <Badge className={roleColors[selectedRole]}>{roleLabels[selectedRole]}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm text-gray-600">
                {selectedPermissions.length} de {permissions.length} permissões selecionadas
                {expandedGroups.size > 0 && (
                  <span className="ml-2 text-blue-600">
                    • {expandedGroups.size} grupo{expandedGroups.size > 1 ? 's' : ''} expandido
                    {expandedGroups.size > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleSelectAll}>
                  Selecionar Todas
                </Button>
                <Button variant="outline" size="sm" onClick={handleDeselectAll}>
                  Desmarcar Todas
                </Button>
                <Button variant="outline" size="sm" onClick={handleExpandAll}>
                  Expandir Todos
                </Button>
                <Button variant="outline" size="sm" onClick={handleCollapseAll}>
                  Recolher Todos
                </Button>
              </div>
            </div>

            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Buscar permissões..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Permissions Groups Section - Ocupa todo o espaço restante */}
      <div className="flex-1 flex flex-col min-h-0">
        <div className="bg-white rounded-lg shadow flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-auto p-6">
            <div className="space-y-4">
              {filteredGroups.map(group => (
                <Card key={group.name}>
                  <Collapsible
                    open={expandedGroups.has(group.name)}
                    onOpenChange={open => handleToggleGroup(group.name, open)}
                  >
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {expandedGroups.has(group.name) ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                            <CardTitle className="text-lg">{group.label}</CardTitle>
                            <Badge variant="secondary">
                              {group.selectedCount}/{group.totalCount}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={e => {
                                e.stopPropagation();
                                handleSelectGroup(group);
                              }}
                            >
                              Selecionar Grupo
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={e => {
                                e.stopPropagation();
                                handleDeselectGroup(group);
                              }}
                            >
                              Desmarcar Grupo
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {group.permissions.map(permission => (
                            <div
                              key={permission.id}
                              className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50"
                            >
                              <Checkbox
                                id={permission.id}
                                checked={selectedPermissions.includes(permission.id)}
                                onCheckedChange={checked =>
                                  handlePermissionChange(permission.id, checked as boolean)
                                }
                              />
                              <div className="flex-1 min-w-0">
                                <Label
                                  htmlFor={permission.id}
                                  className="text-sm font-medium cursor-pointer"
                                >
                                  {permission.label}
                                </Label>
                                <p className="text-xs text-gray-500 truncate">{permission.name}</p>
                                {permission.description && (
                                  <p className="text-xs text-gray-400 mt-1">
                                    {permission.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

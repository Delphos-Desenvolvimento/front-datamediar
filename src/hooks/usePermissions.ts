import { useAuthStore } from './useAuthStore';
import { useEffect, useState } from 'react';
import axios from 'axios';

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

export function usePermissions() {
  const { user, loading: userLoading, token } = useAuthStore();
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUserPermissions = async () => {
    if (!user?.id || !token) {
      setUserPermissions([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      // Buscar permissões do contexto do usuário (incluindo user_role e conflict_party_role)
      const response = await axios.get(`${apiBaseUrl}/role-permissions/context-permissions`);

      const permissions = response.data.map((rp: any) => rp.name);
      setUserPermissions(permissions);
    } catch (error) {
      console.error('❌ usePermissions - Erro ao buscar permissões do usuário:', error);
      setUserPermissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Buscar permissões quando o usuário e token estiverem carregados
    if (!userLoading && user?.id && token) {
      fetchUserPermissions();
    } else if (!user?.id && !userLoading) {
      setUserPermissions([]);
      setLoading(false);
    }
  }, [user?.id, userLoading, token]);

  const hasPermission = (permission: string): boolean => {
    if (!user || !user.is_active) {
      console.log('❌ hasPermission - User not active or missing:', {
        user: !!user,
        is_active: user?.is_active,
      });
      return false;
    }

    return userPermissions.includes(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return permissions.some(permission => hasPermission(permission));
  };

  const hasAllPermissions = (permissions: string[]): boolean => {
    return permissions.every(permission => hasPermission(permission));
  };

  return {
    userPermissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    loading: loading || userLoading,
    refetch: fetchUserPermissions,
  };
}

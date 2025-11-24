import { useState, useEffect } from 'react';
import { usePermissions } from './usePermissions';
import { PERMISSIONS } from '@/utils/permissions';

export function useLeadsEnabled() {
  const [isEnabled, setIsEnabled] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { hasPermission } = usePermissions();

  useEffect(() => {
    const checkLeadsEnabled = async () => {
      // Se o usuário não tem permissão para visualizar configurações, não fazer a chamada
      if (!hasPermission(PERMISSIONS.SETTINGS_VIEW)) {
        setIsEnabled(false);
        setLoading(false);
        setError(null);
        return;
      }

      // Como o endpoint artificial-key foi removido, sempre retornar false
      setIsEnabled(false);
      setLoading(false);
      setError(null);
    };

    checkLeadsEnabled();
  }, [hasPermission]);

  return { isEnabled, loading, error };
}

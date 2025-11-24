import React, { useState, useEffect } from 'react';
import { EmailSystem } from '@/components/Email/EmailSystem';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { useAuthStore } from '@/hooks/useAuthStore';
import api from '@/services/api';

interface Chamber {
  id: string;
  name: string;
  description?: string;
  status: string;
}

export default function ChamberEmails() {
  const { user } = useAuthStore();
  const [chamber, setChamber] = useState<Chamber | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchChamberData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Buscar a câmara do usuário ADMIN usando a API correta
        const response = await api.get(`/chambers/user/${user?.id}`);

        if (response.data) {
          setChamber(response.data);
        } else {
          throw new Error('Dados da câmara não encontrados');
        }
      } catch (err: any) {
        console.error('Erro ao buscar câmara:', err);
        setError(err.response?.data?.message || err.message || 'Erro ao carregar dados da câmara');
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchChamberData();
    } else {
      setError('Usuário não autenticado');
      setLoading(false);
    }
  }, [user?.id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando sistema de emails...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <Alert className="w-full max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!chamber) {
    return (
      <div className="flex items-center justify-center h-full">
        <Alert className="w-full max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Nenhuma câmara encontrada para este usuário. Entre em contato com o administrador.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <EmailSystem
        context={{ type: 'CHAMBER', id: chamber.id }}
        title={`Sistema de Emails - ${chamber.name}`}
        description={`Gerencie emails, templates e configurações da câmara ${chamber.name}`}
      />
    </div>
  );
}

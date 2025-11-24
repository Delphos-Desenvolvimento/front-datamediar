import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { EmailSystem } from '@/components/Email/EmailSystem';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Building2 } from 'lucide-react';
import api from '@/services/api';

interface Chamber {
  id: string;
  name: string;
  description?: string;
  status: string;
}

export default function ChamberEmails() {
  const { chamberId } = useParams<{ chamberId: string }>();
  const [chamber, setChamber] = useState<Chamber | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (chamberId) {
      loadChamber();
    }
  }, [chamberId]);

  const loadChamber = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/chambers/${chamberId}`);
      setChamber(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar dados da câmara');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Carregando dados da câmara...</p>
        </div>
      </div>
    );
  }

  if (error || !chamber) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error || 'Câmara não encontrada'}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Chamber Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Building2 className="h-6 w-6 text-amber-600" />
            <div>
              <CardTitle className="text-xl">{chamber.name}</CardTitle>
              <CardDescription>Sistema de emails específico desta câmara</CardDescription>
            </div>
            <Badge variant={chamber.status === 'ACTIVE' ? 'default' : 'secondary'}>
              {chamber.status === 'ACTIVE' ? 'Ativa' : 'Inativa'}
            </Badge>
          </div>
        </CardHeader>
        {chamber.description && (
          <CardContent>
            <p className="text-gray-600">{chamber.description}</p>
          </CardContent>
        )}
      </Card>

      {/* Email System */}
      <EmailSystem
        context={{
          type: 'CHAMBER',
          id: chamber.id,
        }}
        title={`Sistema de Emails - ${chamber.name}`}
        description={`Gerencie emails específicos da câmara ${chamber.name}`}
      />
    </div>
  );
}

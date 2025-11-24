import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Conflict } from './ConflictsList';
import api from '@/services/api';
import toast from 'react-hot-toast';

// Função para traduzir tipo de conflito
const translateConflictType = (type: string): string => {
  const translations: { [key: string]: string } = {
    FAMILY: 'Família',
    DEBT: 'Dívida',
    CONDOMINIUM: 'Condomínio',
    CONSUMER: 'Consumidor',
    LABOR: 'Trabalhista',
    BUSINESS: 'Empresarial',
    CONTRACTUAL: 'Contratual',
    OTHER: 'Outro',
  };
  return translations[type] || type;
};

// Função para formatar valor monetário
const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

interface User {
  id: string;
  email: string;
  profile?: {
    name: string;
  };
}

interface AssignConflictModalProps {
  conflict: Conflict | null;
  isOpen: boolean;
  onClose: () => void;
  onAssign: () => void;
}

export const AssignConflictModal: React.FC<AssignConflictModalProps> = ({
  conflict,
  isOpen,
  onClose,
  onAssign,
}) => {
  const [mediatorId, setMediatorId] = useState('');
  const [arbitratorId, setArbitratorId] = useState('');
  const [mediators, setMediators] = useState<User[]>([]);
  const [arbitrators, setArbitrators] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Buscar usuários disponíveis quando o modal abrir
  useEffect(() => {
    if (isOpen && conflict?.chamber_id) {
      fetchUsers();
    }
  }, [isOpen, conflict?.chamber_id]);

  // Limpar estado quando o modal fechar
  useEffect(() => {
    if (!isOpen) {
      setMediatorId('none');
      setArbitratorId('none');
    }
  }, [isOpen]);

  const fetchUsers = async () => {
    if (!conflict?.chamber_id) return;

    setLoadingUsers(true);
    try {
      const [mediatorsRes, arbitratorsRes] = await Promise.all([
        api.get(`/users/filter?role=MEDIATOR&chamber_id=${conflict.chamber_id}`),
        api.get(`/users/filter?role=ARBITRATOR&chamber_id=${conflict.chamber_id}`),
      ]);

      setMediators(mediatorsRes.data);
      setArbitrators(arbitratorsRes.data);
    } catch (error) {
      console.error('Erro ao buscar usuários:', error);
      toast.error('Erro ao carregar usuários disponíveis');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAssign = async () => {
    if (!conflict) return;

    // Verificar se pelo menos um foi selecionado (excluindo "none")
    const hasMediator = mediatorId && mediatorId !== 'none';
    const hasArbitrator = arbitratorId && arbitratorId !== 'none';

    if (!hasMediator && !hasArbitrator) {
      toast.error('Selecione pelo menos um mediador ou árbitro');
      return;
    }

    setLoading(true);
    try {
      // Associar mediador se selecionado
      if (hasMediator) {
        await api.post(`/conflicts/${conflict.id}/assign`, {
          userId: mediatorId,
          role: 'MEDIATOR',
        });
      }

      // Associar árbitro se selecionado
      if (hasArbitrator) {
        await api.post(`/conflicts/${conflict.id}/assign`, {
          userId: arbitratorId,
          role: 'ARBITRATOR',
        });
      }

      toast.success('Processo distribuído com sucesso!');
      onAssign();
      onClose();
    } catch (error) {
      console.error('Erro ao distribuir processo:', error);
      toast.error('Erro ao distribuir processo');
    } finally {
      setLoading(false);
    }
  };

  const getUserDisplayName = (user: User) => {
    return user.profile?.name || user.email;
  };

  if (!conflict) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Distribuir Processo</DialogTitle>
          <DialogDescription>
            Selecione o mediador e/ou árbitro responsável por este processo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="mediator">Mediador:</Label>
            <Select value={mediatorId} onValueChange={setMediatorId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um mediador" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {loadingUsers ? (
                  <SelectItem value="loading" disabled>
                    Carregando...
                  </SelectItem>
                ) : (
                  mediators.map(mediator => (
                    <SelectItem key={mediator.id} value={mediator.id}>
                      {getUserDisplayName(mediator)}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="arbitrator">Árbitro:</Label>
            <Select value={arbitratorId} onValueChange={setArbitratorId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um árbitro" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {loadingUsers ? (
                  <SelectItem value="loading" disabled>
                    Carregando...
                  </SelectItem>
                ) : (
                  arbitrators.map(arbitrator => (
                    <SelectItem key={arbitrator.id} value={arbitrator.id}>
                      {getUserDisplayName(arbitrator)}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Informações do processo */}
          <div className="bg-gray-50 p-3 rounded-lg">
            <h4 className="font-medium text-sm mb-2">Processo:</h4>
            <div className="text-sm space-y-1">
              <div>
                <strong>Número:</strong> {conflict.process_number || 'N/A'}
              </div>
              <div>
                <strong>Tipo:</strong> {translateConflictType(conflict.conflict_type)}
              </div>
              <div>
                <strong>Valor:</strong>{' '}
                {conflict.cause_value ? formatCurrency(conflict.cause_value) : 'N/A'}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button onClick={handleAssign} disabled={loading}>
            {loading ? 'Distribuindo...' : 'Distribuir'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthStore } from '@/hooks/useAuthStore';
import { getPriorityRole } from '@/utils/roleUtils';
import { FileText, Calendar, Clock, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ClaimantDashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const priorityRole = getPriorityRole(user);

  const getRoleLabel = () => {
    switch (priorityRole) {
      case 'CLAIMANT':
        return 'Requerente';
      case 'RESPONDENT':
        return 'Requerido';
      case 'APPLICANT':
        return 'Solicitante';
      default:
        return 'Participante';
    }
  };

  const getWelcomeMessage = () => {
    const name = user?.profile?.name || user?.email || 'Usuário';
    return `Bem-vindo(a), ${name}!`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Painel</h1>
          <p className="text-gray-600 mt-2">
            {getWelcomeMessage()} - {getRoleLabel()}
          </p>
        </div>
      </div>

      {/* Cards de Acesso Rápido */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Meus Conflitos */}
        <Card
          className="cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => navigate('/my-cases')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meus Conflitos</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Ver Conflitos</div>
            <p className="text-xs text-muted-foreground">
              Acesse seus processos e acompanhe o andamento
            </p>
          </CardContent>
        </Card>

        {/* Sessões Agendadas */}
        <Card
          className="cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => navigate('/my-cases')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sessões</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Agendadas</div>
            <p className="text-xs text-muted-foreground">
              Visualize suas sessões de mediação/arbitragem
            </p>
          </CardContent>
        </Card>

        {/* Meu Perfil */}
        <Card
          className="cursor-pointer hover:shadow-lg transition-shadow"
          onClick={() => navigate('/perfil')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meu Perfil</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Dados</div>
            <p className="text-xs text-muted-foreground">Atualize suas informações pessoais</p>
          </CardContent>
        </Card>
      </div>

      {/* Informações do Sistema */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Informações do Sistema</CardTitle>
            <CardDescription>Dados sobre sua participação nos processos</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Status:</span>
              <span className="text-sm text-green-600 font-medium">Ativo</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Câmara:</span>
              <span className="text-sm text-gray-600">{user?.chamber?.name || 'Não definida'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Tipo de Usuário:</span>
              <span className="text-sm text-gray-600">{getRoleLabel()}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suporte</CardTitle>
            <CardDescription>Precisa de ajuda? Entre em contato conosco</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <span className="text-sm">Horário de atendimento: Seg-Sex, 8h-18h</span>
            </div>
            <div className="text-sm text-gray-600">
              Para dúvidas sobre seus processos, entre em contato com a câmara responsável.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

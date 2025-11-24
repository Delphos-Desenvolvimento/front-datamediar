import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Home from '@/pages/LandingPage/Home';
import { LayoutPage } from '@/pages/LayoutPage/LayoutPage';
import AdminDashboard from '@/pages/ADMIN/AdminDashboard';
import MasterDashboard from '@/pages/MASTER/MasterDashboard';
import { LeadCard, StatCard } from '@/components/ADMIN/Cards/LeadCard';
import ConfirmarCadastro from '@/components/Auth/ConfirmarCadastro';
import { useAuthStore } from '@/hooks/useAuthStore';
import { Users, CheckCircle2, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import ClientsList from '@/components/ADMIN/ClientsList';
import LeadsList from '@/components/ADMIN/LeadsList';
import { Profile } from '@/components/Common/Profile';
import MyCauses from '@/components/CLAIMANT/MyCauses';
import Settings from '@/components/Common/Settings/Settings';
import MasterSettings from '@/pages/MASTER/Settings';
import AuditLogs from '@/pages/Common/AuditLogs/AuditLogs';
import UsersPage from '@/pages/ADMIN/Users';
import Chamber from '@/pages/MASTER/Chamber';
import ChamberEmails from '@/pages/MASTER/ChamberEmails';
import AdminChamberEmails from '@/pages/ADMIN/ChamberEmails';
import MediatorsArbitratorsPage from '@/pages/ADMIN/MediatorsArbitrators';
import UsersSettings from '@/components/Common/Settings/UsersSettings';
import ConflictsList from '@/components/shared/ConflictsList';
import MediatorArbitratorDashboard from '@/pages/MEDIATOR_ARBITRATOR/MediatorArbitratorDashboard';
import ClaimantDashboard from '@/pages/CLAIMANT/ClaimantDashboard';
import Archived from '@/components/Common/archived/Archived';
import { getPriorityRole, hasAnyRole } from '@/utils/roleUtils';

interface Lead {
  id: string;
  status: 'PENDING' | 'CONFIRMED' | 'DISCARDED';
  document_urls: string[];
  claimant_name: string;
  claimant_email: string;
  claimant_whatsapp: string;
  description: string;
  created_at: string;
  conflict_type:
    | 'FAMILY'
    | 'CONDOMINIUM'
    | 'CONSUMER'
    | 'LABOR'
    | 'BUSINESS'
    | 'CONTRACTUAL'
    | 'OTHER';
  resolution_type: 'MEDIATION' | 'ARBITRATION';
  respondent_name?: string;
  respondent_email?: string;
  source?: string;
  token?: string;
  token_expiry?: string;
}

// Componente de placeholder para rotas em desenvolvimento
function Placeholder({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-4">{title}</h2>
        <p className="text-gray-600">Esta funcionalidade está em desenvolvimento.</p>
      </div>
    </div>
  );
}

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: string[];
}) {
  const user = useAuthStore(state => state.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  const priorityRole = getPriorityRole(user);
  if (!hasAnyRole(user, allowedRoles)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function DashboardComponent() {
  const user = useAuthStore(state => state.user);
  const priorityRole = getPriorityRole(user);

  // Componente de dashboard baseado no role do usuário

  if (priorityRole === 'MASTER') {
    return <MasterDashboard />;
  }

  if (priorityRole === 'MEDIATOR' || priorityRole === 'ARBITRATOR') {
    return <MediatorArbitratorDashboard />;
  }

  if (
    priorityRole === 'CLAIMANT' ||
    priorityRole === 'RESPONDENT' ||
    priorityRole === 'APPLICANT'
  ) {
    return <ClaimantDashboard />;
  }

  return <AdminDashboard />;
}

function MyCausesWrapper() {
  const user = useAuthStore(state => state.user);
  const priorityRole = getPriorityRole(user);

  // Determinar o título baseado no role
  const getTitle = () => {
    switch (priorityRole) {
      case 'ADMIN':
        return 'Conflitos da Câmara';
      case 'MEDIATOR':
        return 'Meus Processos (Mediador)';
      case 'ARBITRATOR':
        return 'Meus Processos (Árbitro)';
      case 'APPLICANT':
        return 'Minhas Solicitações';
      default:
        return 'Meus Conflitos';
    }
  };

  // Determinar se deve filtrar por usuário específico
  const shouldFilterByUser =
    priorityRole !== 'ADMIN' && priorityRole !== 'MEDIATOR' && priorityRole !== 'ARBITRATOR';

  return (
    <ConflictsList
      title={getTitle()}
      filterByUser={shouldFilterByUser} // MEDIATOR e ARBITRATOR não filtram por usuário específico (usam mediator_id/arbitrator_id)
      role={priorityRole || 'CLAIMANT'}
      showAddButton={priorityRole === 'CLAIMANT' || priorityRole === 'APPLICANT'}
    />
  );
}

function LeadsPage() {
  const location = useLocation();
  const leads = location.state?.leads || [];
  const totalLeads = leads.length;
  const totalPendentes = leads.filter(l => l.status === 'PENDING').length;
  const totalConfirmados = leads.filter(l => l.status === 'CONFIRMED').length;

  const [filter, setFilter] = useState<'ALL' | 'CONFIRMED' | 'PENDING'>('ALL');

  let filteredLeads = leads;
  if (filter === 'CONFIRMED') {
    filteredLeads = leads.filter(l => l.status === 'CONFIRMED');
  } else if (filter === 'PENDING') {
    filteredLeads = leads.filter(l => l.status === 'PENDING');
  }

  return (
    <div className="space-y-6">
      {/* Cards de resumo profissionais com filtro */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <button
          className={`focus:outline-none ${filter === 'ALL' ? 'ring-2 ring-blue-400' : ''}`}
          onClick={() => setFilter('ALL')}
        >
          <StatCard
            icon={<Users className="w-5 h-5 text-blue-400" />}
            label="Total"
            value={totalLeads}
          />
        </button>
        <button
          className={`focus:outline-none ${filter === 'CONFIRMED' ? 'ring-2 ring-green-400' : ''}`}
          onClick={() => setFilter('CONFIRMED')}
        >
          <StatCard
            icon={<CheckCircle2 className="w-5 h-5 text-green-400" />}
            label="Confirmados"
            value={totalConfirmados}
          />
        </button>
        <button
          className={`focus:outline-none ${filter === 'PENDING' ? 'ring-2 ring-yellow-400' : ''}`}
          onClick={() => setFilter('PENDING')}
        >
          <StatCard
            icon={<AlertCircle className="w-5 h-5 text-yellow-400" />}
            label="Pendentes"
            value={totalPendentes}
          />
        </button>
      </div>
      <div className="grid gap-6">
        {filteredLeads.length === 0 ? (
          <div className="text-gray-500 text-center">Nenhum lead encontrado.</div>
        ) : (
          filteredLeads.map((lead: Lead, idx: number) => (
            <LeadCard key={lead.id || idx} {...lead} />
          ))
        )}
      </div>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      {/* Removido redirecionamento desnecessário - todos os dashboards agora usam /admin/dashboard */}
      <Route path="/confirmar-cadastro" element={<ConfirmarCadastro />} />
      <Route path="/admin" element={<LayoutPage />}>
        <Route
          path="dashboard"
          element={
            <ProtectedRoute
              allowedRoles={[
                'MASTER',
                'ADMIN',
                'MEDIATOR',
                'ARBITRATOR',
                'CLAIMANT',
                'RESPONDENT',
                'APPLICANT',
              ]}
            >
              <DashboardComponent />
            </ProtectedRoute>
          }
        />
        <Route
          path="leads"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <LeadsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="clients"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <ClientsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="mediations"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <Placeholder title="Mediações" />
            </ProtectedRoute>
          }
        />
        <Route
          path="users"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <UsersSettings />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="api-settings"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <MasterSettings />
            </ProtectedRoute>
          }
        />
        <Route
          path="chambers"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <Chamber />
            </ProtectedRoute>
          }
        />
        <Route
          path="chambers/:chamberId/emails"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <ChamberEmails />
            </ProtectedRoute>
          }
        />
        {/* Sistema de Emails da Câmara para ADMIN */}
        <Route
          path="chamber-emails"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AdminChamberEmails />
            </ProtectedRoute>
          }
        />
        {/* Redirecionamento temporário para /admin/emails - agora acessado através de câmaras */}
        <Route
          path="emails"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-gray-800 mb-4">
                    Sistema de Emails Atualizado
                  </h2>
                  <p className="text-gray-600 mb-4">
                    O sistema de emails agora é específico por câmara. Redirecionando para a gestão
                    de câmaras...
                  </p>
                  <Navigate to="/admin/chambers" replace />
                </div>
              </div>
            </ProtectedRoute>
          }
        />
        <Route
          path="logs"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <AuditLogs />
            </ProtectedRoute>
          }
        />
        <Route
          path="mediators-arbitrators"
          element={
            <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
              <MediatorsArbitratorsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="archived"
          element={
            <ProtectedRoute
              allowedRoles={[
                'MASTER',
                'ADMIN',
                'CLAIMANT',
                'RESPONDENT',
                'APPLICANT',
                'MEDIATOR',
                'ARBITRATOR',
              ]}
            >
              <Archived />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/mediator-arbitrator" element={<LayoutPage />}>
        <Route
          index
          element={
            <ProtectedRoute allowedRoles={['MEDIATOR', 'ARBITRATOR', 'MASTER', 'ADMIN']}>
              <MediatorArbitratorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="archived"
          element={
            <ProtectedRoute allowedRoles={['MEDIATOR', 'ARBITRATOR', 'MASTER', 'ADMIN']}>
              <Archived />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/reports" element={<LayoutPage />}>
        <Route
          index
          element={
            <ProtectedRoute allowedRoles={['MEDIATOR', 'ARBITRATOR', 'MASTER']}>
              <Placeholder title="Relatórios" />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/my-cases" element={<LayoutPage />}>
        <Route
          index
          element={
            <ProtectedRoute
              allowedRoles={[
                'RESPONDENT',
                'CLAIMANT',
                'APPLICANT',
                'ADMIN',
                'MEDIATOR',
                'ARBITRATOR',
              ]}
            >
              <MyCausesWrapper />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="/perfil" element={<LayoutPage />}>
        <Route
          index
          element={
            <ProtectedRoute
              allowedRoles={[
                'MASTER',
                'ADMIN',
                'CLAIMANT',
                'APPLICANT',
                'ARBITRATOR',
                'MEDIATOR',
                'RESPONDENT',
              ]}
            >
              <Profile />
            </ProtectedRoute>
          }
        />
      </Route>
      {/* Adicione outras rotas conforme necessário */}
    </Routes>
  );
}

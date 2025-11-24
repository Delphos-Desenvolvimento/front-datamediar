/**
 * SidebarPage - Sistema de Navegação com RBAC
 *
 * IMPORTANTE: Todos os perfis (incluindo MASTER) seguem o sistema RBAC.
 * MASTER não tem mais acesso fixo a Leads.
 * Todas as funcionalidades precisam de permissões específicas.
 */

import { cn } from '@/lib/utils';
import { memo } from 'react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { usePermissions } from '@/hooks/usePermissions';
import { toast } from 'react-hot-toast';
import { useLeadsEnabled } from '@/hooks/useLeadsEnabled';
import { PERMISSIONS } from '@/utils/permissions';
import { getPriorityRole } from '@/utils/roleUtils';
import { useLocation, useNavigate } from 'react-router-dom';

import {
  FileText,
  Settings,
  Users,
  Briefcase,
  Building2,
  Home,
  Activity,
  FileSpreadsheet,
  Mail,
  Menu,
  Scale,
  Archive,
} from 'lucide-react';

// Função utilitária para path do dashboard
function getDashboardPath(role: string) {
  // Todos os roles agora usam /admin/dashboard
  return '/admin/dashboard';
}

const menuItemsWithPermissions = [
  // Dashboard (path dinâmico)
  {
    icon: Home,
    label: 'Dashboard',
    getPath: (role: string) => getDashboardPath(role),
    permissions: [PERMISSIONS.DASHBOARD_VIEW],
  },

  // Gestão de Clientes
  {
    icon: Users,
    label: 'Clientes',
    path: '/admin/clients',
    permissions: [PERMISSIONS.CLIENTS_VIEW, PERMISSIONS.CLIENTS_MANAGE],
  },
  // Gestão de Leads
  {
    icon: FileSpreadsheet,
    label: 'Leads',
    path: '/admin/leads',
    permissions: [PERMISSIONS.LEADS_VIEW],
  },
  // Conflitos (CLAIMANT, RESPONDENT)
  {
    icon: FileText,
    label: 'Conflitos',
    path: '/my-cases',
    permissions: [PERMISSIONS.CASES_VIEW, PERMISSIONS.CASES_MANAGE],
  },
  // Gestão de Câmaras
  {
    icon: Building2,
    label: 'Câmaras',
    path: '/admin/chambers',
    permissions: [
      PERMISSIONS.CHAMBERS_VIEW,
      PERMISSIONS.CHAMBERS_CREATE,
      PERMISSIONS.CHAMBERS_EDIT,
    ],
  },
  // Usuários
  {
    icon: Users,
    label: 'Usuários',
    path: '/admin/users',
    permissions: [
      PERMISSIONS.USERS_VIEW,
      PERMISSIONS.USERS_CREATE,
      PERMISSIONS.USERS_EDIT,
      PERMISSIONS.USERS_DELETE,
    ],
  },
  // Logs
  {
    icon: Activity,
    label: 'Logs',
    path: '/admin/logs',
    permissions: [PERMISSIONS.LOGS_VIEW, PERMISSIONS.LOGS_MANAGE],
  },
  // Email/Template
  {
    icon: Mail,
    label: 'Email/Template',
    path: '/admin/chamber-emails',
    permissions: [PERMISSIONS.EMAILS_MANAGE_TEMPLATES],
  },
  // Arquivados
  {
    icon: Archive,
    label: 'Arquivados',
    path: '/admin/archived',
    permissions: [PERMISSIONS.ARCHIVED_VIEW],
    getPath: (role: string) => {
      if (role === 'MEDIATOR' || role === 'ARBITRATOR') {
        return '/mediator-arbitrator/archived';
      }
      return '/admin/archived';
    },
  },
  // Configurações
  {
    icon: Settings,
    label: 'Configurações',
    path: '/admin/settings',
    permissions: [
      PERMISSIONS.SETTINGS_VIEW,
      PERMISSIONS.SETTINGS_CREATE,
      PERMISSIONS.SETTINGS_EDIT,
      PERMISSIONS.SETTINGS_DELETE,
    ],
  },
  // Mediadores/Árbitros
  {
    icon: Scale,
    label: 'Mediadores/Árbitros',
    path: '/admin/mediators-arbitrators',
    permissions: [PERMISSIONS.MEDIATOR_ARBITRATOR_VIEW],
  },
  // Relatórios (MEDIATOR, ARBITRATOR)
  {
    icon: FileText,
    label: 'Relatórios',
    path: '/reports',
    permissions: [PERMISSIONS.REPORTS_VIEW],
  },
];

// Componente para o logo
function SidebarLogo({ isOpen }: { isOpen: boolean }) {
  return (
    <div className="flex items-center justify-center">
      {isOpen ? (
        <img
          src="/images/datamediar.png"
          alt="Datamediar"
          className="h-16 w-auto brightness-0 invert transition-opacity duration-200 hover:opacity-80"
          onError={e => {
            console.error('Erro ao carregar logo:', e);
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : (
        <div className="w-12 h-12 flex items-center justify-center">
          <img
            src="/images/icon.png"
            alt="Datamediar"
            className="h-10 w-10 brightness-0 invert transition-opacity duration-200 hover:opacity-80"
            onError={e => {
              console.error('Erro ao carregar ícone:', e);
              e.currentTarget.style.display = 'none';
              // Mostrar fallback "D" se o ícone não carregar
              const parent = e.currentTarget.parentNode as HTMLElement;
              if (parent) {
                parent.innerHTML = '<span class="text-amber-600 font-bold text-2xl">D</span>';
              }
            }}
          />
        </div>
      )}
    </div>
  );
}

// Componente para item do menu
function MenuItem({
  item,
  isActive,
  onClick,
  isOpen,
}: {
  item: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    path: string;
    isActive?: boolean;
  };
  isActive: boolean;
  onClick: () => void;
  isOpen: boolean;
}) {
  const Icon = item.icon;

  return (
    <li>
      <button
        onClick={onClick}
        className={cn(
          'w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 group',
          'hover:bg-white/10 hover:scale-[1.02] active:scale-[0.98]',
          isActive
            ? 'bg-white text-amber-600 shadow-lg shadow-amber-600/20'
            : 'text-white hover:text-white',
          !isOpen && 'justify-center',
        )}
        title={!isOpen ? item.label : undefined}
      >
        <Icon
          className={cn(
            'h-5 w-5 transition-colors duration-200 flex-shrink-0',
            isActive ? 'text-amber-600' : 'text-white group-hover:text-amber-200',
          )}
        />
        {isOpen && (
          <span className="font-medium transition-opacity duration-200">{item.label}</span>
        )}
      </button>
    </li>
  );
}

// Componente de loading
function SidebarLoading() {
  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="text-white text-sm flex items-center gap-2">
        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
        Carregando...
      </div>
    </div>
  );
}

const SidebarPageComponent = ({
  isOpen,
  toggleSidebar,
}: {
  isOpen: boolean;
  toggleSidebar: () => void;
}) => {
  const { user, loading: userLoading } = useAuthStore();
  const { hasAnyPermission, loading: permLoading, userPermissions, refetch } = usePermissions();
  const { isEnabled: leadsEnabled, loading: leadsLoading } = useLeadsEnabled();

  const location = useLocation();
  const navigate = useNavigate();

  const priorityRole = getPriorityRole(user);
  const isLoading = userLoading || permLoading || leadsLoading;

  // Debug de roles removido para melhor performance

  // Debug das permissões
  // Sidebar rendering logic

  // Função para verificar se um item deve ser exibido
  const shouldShowItem = (item: {
    label: string;
    permissions: string[];
    path?: string;
    getPath?: (role: string) => string;
  }) => {
    // ✅ CORREÇÃO: Usar priorityRole para determinar o menu, não as permissões RBAC

    // Dashboard sempre visível
    if (item.label === 'Dashboard') {
      return true;
    }

    // ✅ CORREÇÃO: Para roles de conflito (CLAIMANT, RESPONDENT, APPLICANT),
    // verificar permissões RBAC em vez de lista fixa
    if (['CLAIMANT', 'RESPONDENT', 'APPLICANT'].includes(priorityRole)) {
      // Para roles de conflito, verificar permissões RBAC
      const hasPermission = hasAnyPermission(item.permissions);
      // Verificação de permissão para role de conflito
      return hasPermission;
    }

    // Conflitos - Permitir acesso para CLAIMANT, RESPONDENT, APPLICANT, MEDIATOR, ARBITRATOR e ADMIN
    if (item.label === 'Conflitos') {
      const hasConflictRole =
        priorityRole === 'CLAIMANT' ||
        priorityRole === 'RESPONDENT' ||
        priorityRole === 'APPLICANT' ||
        priorityRole === 'MEDIATOR' ||
        priorityRole === 'ARBITRATOR' ||
        priorityRole === 'ADMIN';
      const hasPermission = hasAnyPermission(item.permissions);
      return hasConflictRole || hasPermission;
    }

    // Configurações - MASTER sempre tem acesso, outros roles verificam permissões RBAC
    if (item.label === 'Configurações') {
      // MASTER sempre tem acesso a Configurações
      if (priorityRole === 'MASTER') {
        return true;
      }

      // Para outros roles, verificar permissões RBAC
      const hasPermission = hasAnyPermission(item.permissions);
      return hasPermission;
    }

    // Usuários - verificar permissões RBAC
    if (item.label === 'Usuários') {
      const hasPermission = hasAnyPermission(item.permissions);
      return hasPermission;
    }

    // Logs - verificar permissões RBAC
    if (item.label === 'Logs') {
      const hasPermission = hasAnyPermission(item.permissions);
      return hasPermission;
    }

    // Email/Template - verificar permissões RBAC
    if (item.label === 'Email/Template') {
      const hasPermission = hasAnyPermission(item.permissions);
      return hasPermission;
    }

    // Arquivados - todos os perfis têm acesso
    if (item.label === 'Arquivados') {
      return true;
    }

    // Câmaras - obrigatório para MASTER, verificar permissões RBAC para outros
    if (item.label === 'Câmaras') {
      // MASTER sempre tem acesso a Câmaras
      if (priorityRole === 'MASTER') {
        return true;
      }

      // Para outros roles, verificar permissões RBAC
      const hasPermission = hasAnyPermission(item.permissions);
      return hasPermission;
    }

    // Leads - Verificar permissões RBAC (MASTER e ADMIN precisam de permissão)
    if (item.label === 'Leads') {
      const hasPermission = hasAnyPermission(item.permissions);
      const hasRoleAccess = priorityRole === 'MASTER' || priorityRole === 'ADMIN';

      // Para ADMIN, sempre mostrar Leads se tiver permissão (independente de leadsEnabled)
      if (priorityRole === 'ADMIN') {
        return hasPermission;
      }

      // Para outros roles, verificar se leads está habilitado
      return hasRoleAccess && leadsEnabled && hasPermission;
    }

    // Para ADMIN, verificar permissões específicas
    if (priorityRole === 'ADMIN') {
      // Para todos os itens, verificar permissões RBAC
      const hasPermission = hasAnyPermission(item.permissions);

      // Itens básicos que ADMIN sempre tem acesso (se tiver permissão)
      const adminBasicItems = [
        'Dashboard',
        'Conflitos',
        'Usuários',
        'Leads',
        'Mediadores/Árbitros',
      ];
      const isBasicItem = adminBasicItems.includes(item.label);

      return isBasicItem && hasPermission;
    }

    // Para outros roles, verificar permissões
    return hasAnyPermission(item.permissions);
  };

  // Função para obter o menu filtrado
  const getFilteredMenu = () => {
    const filteredItems = menuItemsWithPermissions.filter(shouldShowItem);

    const mappedItems = filteredItems.map(item => ({
      ...item,
      path: item.getPath ? item.getPath(priorityRole) : item.path,
      isActive: location.pathname === (item.getPath ? item.getPath(priorityRole) : item.path),
    }));

    const uniqueItems = mappedItems.filter(
      (item, index, self) => index === self.findIndex(t => t.path === item.path),
    );
    // Items únicos processados

    const sortedItems = uniqueItems.sort((a, b) => {
      if (a.label === 'Dashboard') return -1;
      if (b.label === 'Dashboard') return 1;
      return 0;
    });

    return sortedItems;
  };

  // Se ainda está carregando, mostrar loading
  if (isLoading || !user) {
    return (
      <nav className="h-screen flex flex-col bg-amber-500 min-w-[280px] shadow-xl">
        <SidebarLogo isOpen={isOpen} />
        <SidebarLoading />
      </nav>
    );
  }

  const userMenu = getFilteredMenu();

  return (
    <nav
      className={cn(
        'h-screen flex flex-col bg-gradient-to-b from-amber-500 to-amber-600',
        'shadow-xl transition-all duration-300',
        'border-r border-amber-600/30',
        isOpen ? 'min-w-[256px]' : 'min-w-[64px]',
      )}
    >
      <div className="flex items-center justify-center p-4 border-b border-amber-600/30">
        <SidebarLogo isOpen={isOpen} />
      </div>

      {/* Menu items */}
      <div className="flex-1 px-4 py-6">
        <ul className="space-y-2">
          {userMenu.map(item => (
            <MenuItem
              key={item.path}
              item={item}
              isActive={item.isActive}
              isOpen={isOpen}
              onClick={() => {
                navigate(item.path);
                if (window.innerWidth < 768) {
                  toggleSidebar();
                }
              }}
            />
          ))}
        </ul>
      </div>

      {/* Footer com informações do usuário */}
      {isOpen && (
        <div className="p-4 border-t border-amber-600/30">
          <div className="text-white/80 text-xs text-center">
            <div className="font-medium mb-1">{user.email}</div>
            <div className="text-white/60 capitalize">
              {priorityRole.toLowerCase()}
              {/* ✅ DEBUG: Mostrar informações detalhadas do role */}
              <div className="text-xs text-white/40 mt-1">
                Role: {user.role} | Conflict: {user.conflict_role || 'N/A'}
              </div>
              {/* Botão para refresh das permissões */}
              <button
                onClick={async () => {
                  try {
                    await refetch();
                    toast.success('Permissões atualizadas!');
                  } catch (error) {
                    toast.error('Erro ao atualizar permissões');
                  }
                }}
                className="mt-2 px-2 py-1 bg-white/10 hover:bg-white/20 rounded text-xs transition-colors"
              >
                🔄 Refresh Permissões
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

// ✅ OTIMIZAÇÃO: Memoizar componente para evitar re-renderizações desnecessárias
export default memo(SidebarPageComponent);

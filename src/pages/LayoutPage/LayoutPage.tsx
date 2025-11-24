import { useState, useEffect, memo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { HeaderPage } from './HeaderPage';
import SidebarPage from './SidebarPage';
import { useAuthStore } from '@/hooks/useAuthStore';
import MyCauses from '@/components/CLAIMANT/MyCauses';
import { cn } from '@/lib/utils';

const LayoutPageComponent = () => {
  const user = useAuthStore(state => state.user);
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  // Layout rendering logic

  useEffect(() => {
    // Redireciona RESPONDENT para /my-cases se não estiver já lá
    if (
      user?.role === 'RESPONDENT' &&
      location.pathname !== '/my-cases' &&
      location.pathname !== '/'
    ) {
      navigate('/my-cases', { replace: true });
    }

    // Redireciona CLAIMANT para /my-cases se não estiver já lá
    if (
      user?.role === 'CLAIMANT' &&
      location.pathname !== '/my-cases' &&
      location.pathname !== '/'
    ) {
      navigate('/my-cases', { replace: true });
    }
  }, [user, navigate, location.pathname]);

  const toggleSidebar = () => {
    setSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex" data-testid="layout-page">
      {/* Sidebar */}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-40 transition-all duration-300 ease-in-out h-screen',
          isSidebarOpen ? 'w-64' : 'w-16',
        )}
      >
        <SidebarPage isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      </div>

      {/* Main content */}
      <div
        className={cn(
          'flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out',
          isSidebarOpen ? 'ml-64' : 'ml-16',
        )}
      >
        {/* Header - Fixed at top */}
        <div
          className={cn(
            'fixed top-0 right-0 z-30 transition-all duration-300 ease-in-out bg-white',
            isSidebarOpen ? 'left-64' : 'left-16',
          )}
        >
          <HeaderPage toggleSidebar={toggleSidebar} isSidebarOpen={isSidebarOpen} />
        </div>

        {/* Main content area */}
        <main className="flex-1 p-6 pt-20 overflow-auto">
          <div data-testid="outlet-container" className="mx-4 my-4 mr-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

// ✅ OTIMIZAÇÃO: Memoizar componente para evitar re-renderizações desnecessárias
export const LayoutPage = memo(LayoutPageComponent);

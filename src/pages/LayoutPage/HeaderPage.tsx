import { useState, useEffect } from 'react';
import { Menu, X, User, LogOut } from 'lucide-react';
import { useAuthStore, useAuthStoreHydrated } from '@/hooks/useAuthStore';
import { useProfileModalContext } from '@/components/Common/Profile/ProfileModalProvider';
import { getPriorityRole, getRoleLabel } from '@/utils/roleUtils';

const HeaderPageComponent = ({
  toggleSidebar,
  isSidebarOpen,
}: {
  toggleSidebar: () => void;
  isSidebarOpen: boolean;
}) => {
  const { user, logout } = useAuthStore();
  const isHydrated = useAuthStoreHydrated();
  const [menuOpen, setMenuOpen] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  // Removido forceUpdate para melhor performance

  // Debug removido para melhor performance

  // Verificação de segurança para o ProfileModalProvider
  let openProfileModal: (() => void) | null = null;
  try {
    const profileContext = useProfileModalContext();
    openProfileModal = profileContext.openProfileModal;
  } catch (error) {
    // Fallback: não fazer nada quando clicar no avatar
    openProfileModal = () => {
      // ProfileModal não disponível
    };
  }

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
  };

  const priorityRole = getPriorityRole(user);
  const userName = user?.name || user?.profile?.name || 'Usuário';

  // Função para gerar iniciais do nome
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Verificar se há foto de perfil - mais robusta
  const hasProfilePhoto = user?.profile?.photos && user.profile.photos.length > 0;
  const hasUserPhoto = user?.photo && (user.photo.photo_base64 || user.photo.photo_url);

  // Photo detection logic

  // Buscar foto primária do perfil
  const primaryPhoto = hasProfilePhoto
    ? user.profile.photos.find(
        (p: { is_primary: boolean; is_active: boolean }) => p.is_primary && p.is_active,
      )
    : null;

  // Se não há foto primária, usar a primeira foto ativa
  const fallbackPhoto = hasProfilePhoto
    ? user.profile.photos.find((p: { is_active: boolean }) => p.is_active)
    : null;

  // Se não há foto ativa, usar a primeira foto disponível
  const anyPhoto = hasProfilePhoto ? user.profile.photos[0] : null;

  // Usar foto do usuário se disponível, senão usar foto do perfil
  const photoUrl = hasUserPhoto
    ? user.photo.photo_base64 || user.photo.photo_url
    : primaryPhoto?.photo_base64 ||
      primaryPhoto?.photo_url ||
      fallbackPhoto?.photo_base64 ||
      fallbackPhoto?.photo_url ||
      anyPhoto?.photo_base64 ||
      anyPhoto?.photo_url;

  // Photo selection logic

  // Reset image loading state when photoUrl changes
  useEffect(() => {
    if (photoUrl) {
      setImageLoading(true);
      setImageError(false);
    } else {
      setImageLoading(false);
      setImageError(false);
    }
  }, [photoUrl]);

  // User change effect - otimizado
  useEffect(() => {
    // Reset image states when user changes
    if (user?.id && isHydrated) {
      setImageLoading(true);
      setImageError(false);
    }
  }, [
    isHydrated,
    user?.id,
    user?.photo?.id,
    user?.profile?.photos?.length,
    user?.photo?.photo_base64,
    user?.photo?.photo_url,
  ]);

  // Fallback timer para image loading
  useEffect(() => {
    if (photoUrl && imageLoading) {
      const timer = setTimeout(() => {
        setImageLoading(false);
      }, 2000); // 2 segundos

      return () => clearTimeout(timer);
    }
  }, [photoUrl, imageLoading]);

  // Render logic

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Sidebar toggle button */}
          <button
            onClick={toggleSidebar}
            className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors duration-200"
            title={isSidebarOpen ? 'Recolher menu' : 'Expandir menu'}
          >
            <Menu className="h-6 w-6" />
          </button>

          {/* Spacer */}
          <div className="flex-1"></div>

          {/* User menu */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="w-8 h-8 bg-white border-2 border-gray-200 rounded-full flex items-center justify-center overflow-hidden relative">
                  {/* Imagem do usuário - só renderiza após hidratação */}
                  {isHydrated && photoUrl && !imageError && (
                    <img
                      src={photoUrl}
                      alt={userName}
                      className="w-full h-full object-cover"
                      onLoad={() => {
                        setImageLoading(false);
                      }}
                      onError={e => {
                        setImageError(true);
                        setImageLoading(false);
                      }}
                      onLoadStart={() => {}}
                    />
                  )}

                  {/* Fallback - Iniciais ou ícone */}
                  <div
                    className={`w-full h-full flex items-center justify-center absolute inset-0 ${
                      !isHydrated || !photoUrl || imageError ? 'flex' : 'hidden'
                    }`}
                  >
                    <User className="h-4 w-4 text-gray-600" />
                  </div>
                </div>
                <div className="flex flex-col">
                  <span className="text-base font-semibold text-gray-800">{userName}</span>
                  {priorityRole && (
                    <span className="text-sm text-gray-600" style={{ lineHeight: 1.2 }}>
                      {getRoleLabel(priorityRole)}
                    </span>
                  )}
                </div>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-gray-200 shadow-lg rounded-md z-50 py-2">
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => {
                      openProfileModal();
                      setMenuOpen(false);
                    }}
                  >
                    <User className="inline-block w-4 h-4 mr-2" />
                    Perfil
                  </button>
                  <button
                    className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={() => {
                      handleLogout();
                      setMenuOpen(false);
                    }}
                  >
                    <LogOut className="inline-block w-4 h-4 mr-2" />
                    Sair
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
};

// ✅ OTIMIZAÇÃO: Removido memo para permitir re-renderizações quando o usuário muda
export const HeaderPage = HeaderPageComponent;

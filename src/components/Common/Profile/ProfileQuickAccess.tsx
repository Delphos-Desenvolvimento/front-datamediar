import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Edit, Settings } from 'lucide-react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useProfileModalContext } from './ProfileModalProvider';

const ProfileQuickAccess = () => {
  const { user } = useAuthStore();
  const { openProfileModal } = useProfileModalContext();

  return (
    <Card className="w-full bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          Meu Perfil
        </CardTitle>
        <CardDescription>Gerencie suas informações pessoais e configurações</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <p className="font-medium">{user?.profile?.name || user?.name || 'Usuário'}</p>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
            <p className="text-xs text-muted-foreground capitalize">
              {user?.role?.toLowerCase() || 'Usuário'}
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button onClick={() => openProfileModal('Editar Perfil')} size="sm" className="flex-1">
            <Edit className="h-4 w-4 mr-2" />
            Editar Perfil
          </Button>

          <Button onClick={() => openProfileModal('Configurações')} variant="outline" size="sm">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileQuickAccess;

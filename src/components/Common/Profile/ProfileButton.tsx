import { Button } from '@/components/ui/button';
import { User } from 'lucide-react';
import { useProfileModalContext } from './ProfileModalProvider';

interface ProfileButtonProps {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  children?: React.ReactNode;
  className?: string;
  title?: string;
}

const ProfileButton = ({
  variant = 'outline',
  size = 'default',
  children,
  className,
  title = 'Meu Perfil',
}: ProfileButtonProps) => {
  const { openProfileModal } = useProfileModalContext();

  const handleClick = () => {
    openProfileModal(title);
  };

  return (
    <Button variant={variant} size={size} onClick={handleClick} className={className}>
      {children || (
        <>
          <User className="h-4 w-4 mr-2" />
          Perfil
        </>
      )}
    </Button>
  );
};

export default ProfileButton;

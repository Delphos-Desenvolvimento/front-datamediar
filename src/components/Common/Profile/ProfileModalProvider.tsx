import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import ProfileModal from './ProfileModal';

interface ProfileModalContextType {
  openProfileModal: (title?: string) => void;
  closeProfileModal: () => void;
  isOpen: boolean;
  title: string;
}

const ProfileModalContext = createContext<ProfileModalContextType | undefined>(undefined);

interface ProfileModalProviderProps {
  children: ReactNode;
}

export const ProfileModalProvider = ({ children }: ProfileModalProviderProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('Meu Perfil');

  const openProfileModal = useCallback((customTitle?: string) => {
    if (customTitle) {
      setTitle(customTitle);
    }
    setIsOpen(true);
  }, []);

  const closeProfileModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = {
    openProfileModal,
    closeProfileModal,
    isOpen,
    title,
  };

  return (
    <ProfileModalContext.Provider value={value}>
      {children}
      <ProfileModal isOpen={isOpen} onClose={closeProfileModal} title={title} />
    </ProfileModalContext.Provider>
  );
};

export const useProfileModalContext = () => {
  const context = useContext(ProfileModalContext);
  if (context === undefined) {
    throw new Error('useProfileModalContext must be used within a ProfileModalProvider');
  }
  return context;
};

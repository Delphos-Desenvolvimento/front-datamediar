import { useState, useCallback } from 'react';

export const useProfileModal = () => {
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

  return {
    isOpen,
    title,
    openProfileModal,
    closeProfileModal,
  };
};

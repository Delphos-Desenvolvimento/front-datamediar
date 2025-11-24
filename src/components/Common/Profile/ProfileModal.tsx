import { useState } from 'react';
import { X } from 'lucide-react';

import Profile from './Profile';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
}

const ProfileModal = ({ isOpen, onClose, title = 'Meu Perfil' }: ProfileModalProps) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4">
      <div className="bg-white rounded-lg max-w-4xl max-h-[90vh] overflow-y-auto w-full">
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            <p className="text-sm text-gray-500">
              Gerencie suas informações pessoais e foto de perfil.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="h-6 w-6" />
          </button>
        </div>
        <div className="p-6">
          <Profile onSaveSuccess={onClose} />
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;

import React from 'react';
import { X } from 'lucide-react';

interface SuccessLeadModalProps {
  open: boolean;
  onClose: () => void;
}

export const SuccessLeadModal: React.FC<SuccessLeadModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-md mx-4 relative flex flex-col items-center p-8">
        <button
          onClick={onClose}
          className="text-black hover:text-black absolute right-2 top-2 bg-white/80 rounded-full p-1 shadow transition"
          aria-label="Fechar"
        >
          <X className="h-6 w-6" />
        </button>
        <div className="flex flex-col items-center gap-4 mt-4">
          <div className="bg-green-100 rounded-full p-4">
            <svg
              className="h-12 w-12 text-green-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-center text-green-700">
            ✅ Conflito registrado com sucesso!
          </h2>
          <p className="text-gray-700 text-center">
            Parabéns pela atitude — dar o primeiro passo já te coloca mais perto da solução.
            <br />
            Nosso time vai te chamar em até 24h úteis para agilizar tudo com você.
            <br />
            Fique de olho no seu WhatsApp! 📲
          </p>
        </div>
      </div>
    </div>
  );
};

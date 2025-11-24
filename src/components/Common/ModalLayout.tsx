import React, { useEffect, useRef, ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export interface ModalLayoutProps {
  /**
   * Determina se o modal está aberto
   */
  isOpen: boolean;
  
  /**
   * Função chamada ao fechar o modal
   */
  onClose: () => void;
  
  /**
   * Título do modal
   */
  title?: string;
  
  /**
   * Conteúdo do modal
   */
  children: ReactNode;
  
  /**
   * Largura do modal
   * @default 'md'
   */
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  
  /**
   * Botões de ação para o rodapé do modal
   */
  footerButtons?: ReactNode;
  
  /**
   * Classe personalizada para o cabeçalho
   */
  headerClassName?: string;
  
  /**
   * Classe personalizada para o conteúdo
   */
  contentClassName?: string;
  
  /**
   * Classe personalizada para o rodapé
   */
  footerClassName?: string;
  
  /**
   * Fecha o modal ao clicar fora
   * @default true
   */
  closeOnOutsideClick?: boolean;
  
  /**
   * Fecha o modal ao pressionar ESC
   * @default true
   */
  closeOnEsc?: boolean;
  
  /**
   * Mostra botão de fechar
   * @default true
   */
  showCloseButton?: boolean;
  
  /**
   * Altura máxima do conteúdo (com scroll)
   * @default 'max-h-[70vh]'
   */
  maxContentHeight?: string;
  
  /**
   * Cor de fundo personalizado
   */
  backgroundColor?: string;
  
  /**
   * Ícone personalizado para o modal
   */
  icon?: ReactNode;
}

export default function ModalLayout({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  footerButtons,
  headerClassName,
  contentClassName,
  footerClassName,
  closeOnOutsideClick = true,
  closeOnEsc = true,
  showCloseButton = true,
  maxContentHeight = 'max-h-[70vh]',
  backgroundColor,
  icon,
}: ModalLayoutProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  // Mapeia o tamanho para classes CSS
  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    full: 'max-w-[90%] w-full',
  };

  // Fecha o modal quando a tecla ESC é pressionada
  useEffect(() => {
    const handleEscKey = (event: KeyboardEvent) => {
      if (isOpen && closeOnEsc && event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscKey);
    }

    return () => {
      document.removeEventListener('keydown', handleEscKey);
    };
  }, [isOpen, closeOnEsc, onClose]);

  // Trava o scroll do body quando o modal está aberto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Fecha o modal quando clica fora dele
  const handleOutsideClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (
      closeOnOutsideClick &&
      modalRef.current &&
      !modalRef.current.contains(event.target as Node)
    ) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 overflow-y-auto">
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center w-full" onClick={handleOutsideClick}>
        <div 
          ref={modalRef}
          className={cn(
            'bg-white rounded-lg shadow-xl overflow-hidden w-full transform transition-all',
            sizeClasses[size],
            backgroundColor
          )}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho do Modal */}
          {(title || showCloseButton) && (
            <div 
              className={cn(
                'flex items-center justify-between px-6 py-4 border-b',
                headerClassName
              )}
            >
              <div className="flex items-center gap-3">
                {icon && <div className="text-gray-700">{icon}</div>}
                {title && <h3 className="text-xl font-semibold text-gray-900">{title}</h3>}
              </div>
              {showCloseButton && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="rounded-full hover:bg-gray-100"
                >
                  <X className="h-5 w-5 text-gray-500" />
                  <span className="sr-only">Fechar</span>
                </Button>
              )}
            </div>
          )}

          {/* Conteúdo do Modal */}
          <div 
            className={cn(
              'p-6 overflow-y-auto',
              maxContentHeight,
              contentClassName
            )}
          >
            {children}
          </div>

          {/* Rodapé do Modal (opcional) */}
          {footerButtons && (
            <div 
              className={cn(
                'px-6 py-4 border-t flex justify-end gap-3 items-center',
                footerClassName
              )}
            >
              {footerButtons}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

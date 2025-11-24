import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { IMaskInput } from 'react-imask';
import axios from 'axios';
import toast from 'react-hot-toast';

interface MediatorArbitratorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const MediatorArbitratorModal = ({ isOpen, onClose }: MediatorArbitratorModalProps) => {
  const [selectedProfileType, setSelectedProfileType] = useState<'MEDIADOR' | 'ARBITRO' | null>(
    null,
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Resetar o estado quando o modal for aberto
  useEffect(() => {
    if (isOpen) {
      setSelectedProfileType(null);
      setName('');
      setEmail('');
      setWhatsapp('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleProfileSelect = (type: 'MEDIADOR' | 'ARBITRO') => {
    setSelectedProfileType(type);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProfileType) return;

    setIsSubmitting(true);

    try {
      const formData = {
        profileType: selectedProfileType,
        name,
        email,
        whatsapp: whatsapp.replace(/\D/g, ''), // Enviar apenas dígitos
      };

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api'}/users/professional-interest`,
        formData,
      );

      toast.success(response.data.message, {
        duration: 4000,
        position: 'top-center',
      });
      onClose(); // Fechar modal após envio bem-sucedido
    } catch (error) {
      console.error('Erro ao enviar formulário:', error);
      toast.error(
        error.response?.data?.message ||
          'Ocorreu um erro ao enviar seu interesse. Por favor, tente novamente.',
        {
          duration: 4000,
          position: 'top-center',
        },
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-md mx-4 relative max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-xl font-bold text-black">Quero Atuar como Mediador/Árbitro</h2>
          <button
            onClick={onClose}
            className="text-gray-600 hover:text-gray-900"
            aria-label="Fechar"
            disabled={isSubmitting}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {!selectedProfileType ? (
            // Initial selection screen
            <div className="flex flex-col space-y-4">
              <p className="text-gray-800 text-lg font-semibold text-center">
                Que tipo de profissional você é?
              </p>
              <Button
                className="w-full bg-brand-gold text-brand-black hover:bg-brand-gold/90 font-semibold py-6 text-lg"
                onClick={() => handleProfileSelect('MEDIADOR')}
                disabled={isSubmitting}
              >
                Sou Mediador
              </Button>
              <Button
                className="w-full bg-brand-gold text-brand-black hover:bg-brand-gold/90 font-semibold py-6 text-lg"
                onClick={() => handleProfileSelect('ARBITRO')}
                disabled={isSubmitting}
              >
                Sou Árbitro
              </Button>
            </div>
          ) : (
            // Contact form after selection
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-gray-800 mb-4 text-center">
                Deixe seus contatos para que nossa equipe entre em contato e explique como você pode
                se juntar à nossa rede de profissionais como um{' '}
                <strong>{selectedProfileType}</strong>.
              </p>
              <div>
                <Label htmlFor="name">Nome Completo</Label>
                <Input
                  id="name"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <Label htmlFor="whatsapp">WhatsApp</Label>
                <IMaskInput
                  mask="(00) 00000-0000"
                  value={whatsapp}
                  onAccept={(value, mask) => setWhatsapp(mask.unmaskedValue)}
                  unmask={true}
                  type="tel"
                  inputMode="tel"
                  placeholder="(99) 99999-9000"
                  maxLength={15}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  required
                  disabled={isSubmitting}
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-brand-gold text-brand-black hover:bg-brand-gold/90 font-semibold"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Enviando...' : 'Enviar Contato'}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default MediatorArbitratorModal;

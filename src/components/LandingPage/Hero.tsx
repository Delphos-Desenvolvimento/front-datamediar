import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import RegisterConflictModal from './Form/RegisterConflictModal';
import MediatorArbitratorModal from './Form/MediatorArbitratorModal';

const Hero = () => {
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isMediatorModalOpen, setIsMediatorModalOpen] = useState(false);

  return (
    <header className="relative text-brand-black overflow-hidden h-screen">
      {/* Video Background */}
      <div className="absolute inset-0 w-full h-full">
        <video autoPlay loop muted playsInline className="w-full h-full object-cover">
          <source src="/videos/datamediar.mp4" type="video/mp4" />
        </video>
        {/* Overlay para melhorar a legibilidade do texto */}
        <div className="absolute inset-0 bg-black/50"></div>
      </div>

      {/* Conteúdo */}
      <div className="container mx-auto px-4 h-full flex items-center relative z-10">
        <div className="max-w-3xl">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 text-white leading-tight">
            Resolva Conflitos ou Atue como Mediador/Árbitro— Tudo de forma 100% digital, sem
            depender do Judiciário.
          </h1>
          <p className="text-lg md:text-xl lg:text-2xl mb-8 text-slate-200">
            DATA MEDIAR é a plataforma que conecta pessoas e empresas a mediadores e árbitros
            profissionais, para resolver disputas de forma rápida, acessível e com segurança
            jurídica.
          </p>
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              onClick={() => setIsRegisterModalOpen(true)}
              className="bg-brand-gold hover:bg-brand-gold/90 text-brand-black font-semibold px-8 py-3 md:py-4 rounded-lg text-base md:text-lg flex items-center gap-2 shadow-lg transition-all duration-300 hover:scale-105 flex-1"
            >
              Quero Resolver um Conflito
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="bg-white/10 backdrop-blur-sm border-white text-white hover:bg-white hover:text-brand-black px-8 py-3 md:py-4 rounded-lg text-base md:text-lg flex items-center gap-2 shadow-lg transition-all duration-300 hover:scale-105 flex-1"
              onClick={() => {
                setIsMediatorModalOpen(true);
              }}
            >
              Quero Atuar como Mediador/Árbitro
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Modais */}
      <RegisterConflictModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
      />
      <MediatorArbitratorModal
        isOpen={isMediatorModalOpen}
        onClose={() => setIsMediatorModalOpen(false)}
      />
    </header>
  );
};

export default Hero;

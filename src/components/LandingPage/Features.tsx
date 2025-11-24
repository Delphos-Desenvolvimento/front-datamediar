import { ArrowRight, CheckCircle, Users, FileText, ArrowDownCircle, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import RegisterConflictModal from './Form/RegisterConflictModal';

const Features = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section id="features" className="py-20 container mx-auto px-4">
      <h2 className="text-3xl font-bold text-center mb-12 text-brand-black">Como Funciona</h2>

      <div className="flex flex-col items-center">
        {/* Process Steps with Visual Flow */}
        <div className="flex flex-col md:flex-row justify-between items-center w-full max-w-4xl mx-auto mb-16 relative">
          {/* Step 1 */}
          <div className="bg-slate-50 p-6 rounded-lg shadow-sm border border-slate-100 w-full md:w-72 relative z-10 mb-10 md:mb-0">
            <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 bg-brand-gold rounded-full w-10 h-10 flex items-center justify-center text-white font-bold">
              1
            </div>
            <FileText className="h-12 w-12 text-brand-gold mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-3 text-brand-black text-center">
              Cadastre seu conflito
            </h3>
            <p className="text-brand-gray text-center">
              Preencha nosso formulário em menos de 3 minutos, descrevendo a situação e o valor em
              disputa.
            </p>
          </div>

          {/* Arrow 1 */}
          <div className="hidden md:flex items-center justify-center w-16">
            <ArrowRight className="h-8 w-8 text-brand-gold" />
          </div>
          <div className="md:hidden mb-6">
            <ArrowDownCircle className="h-8 w-8 text-brand-gold" />
          </div>

          {/* Step 2 */}
          <div className="bg-slate-50 p-6 rounded-lg shadow-sm border border-slate-100 w-full md:w-72 relative z-10 mb-10 md:mb-0">
            <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 bg-brand-gold rounded-full w-10 h-10 flex items-center justify-center text-white font-bold">
              2
            </div>
            <UserCheck className="h-12 w-12 text-brand-gold mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-3 text-brand-black text-center">
              Um mediador/árbitro qualificado é designado
            </h3>
            <p className="text-brand-gray text-center">
              Nosso sistema localiza o profissional ideal de forma automática para conduzir o
              conflito da melhor maneira possível.
            </p>
          </div>

          {/* Arrow 2 */}
          <div className="hidden md:flex items-center justify-center w-16">
            <ArrowRight className="h-8 w-8 text-brand-gold" />
          </div>
          <div className="md:hidden mb-6">
            <ArrowDownCircle className="h-8 w-8 text-brand-gold" />
          </div>

          {/* Step 3 */}
          <div className="bg-slate-50 p-6 rounded-lg shadow-sm border border-slate-100 w-full md:w-72 relative z-10">
            <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 bg-brand-gold rounded-full w-10 h-10 flex items-center justify-center text-white font-bold">
              3
            </div>
            <Users className="h-12 w-12 text-brand-gold mb-4 mx-auto" />
            <h3 className="text-xl font-bold mb-3 text-brand-black text-center">
              Participe da mediação/arbitragem e resolva
            </h3>
            <p className="text-brand-gray text-center">
              A sessão acontece por videoconferência. Em pouco tempo, o conflito pode ser resolvido
              com acordo validado juridicamente.
            </p>
          </div>

          {/* Progress Line */}
          <div className="absolute top-16 left-0 right-0 h-1 bg-brand-gold/30 hidden md:block"></div>
        </div>
      </div>

      {/* Indicadores estatísticos */}
      <section className="bg-slate-50 py-12 mt-8">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-brand-black mb-2">95%</div>
              <div className="text-slate-500 text-lg">Taxa de resolução</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-brand-black mb-2">30 dias</div>
              <div className="text-slate-500 text-lg">Tempo médio de resolução</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-brand-black mb-2">+1.200</div>
              <div className="text-slate-500 text-lg">Mediadores e Árbitros certificados</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-brand-black mb-2">+12.000</div>
              <div className="text-slate-500 text-lg">Casos resolvidos extrajudicialmente</div>
            </div>
          </div>
        </div>
      </section>

      {/* Botão CTA */}
      <div className="mt-16 text-center">
        <Button
          onClick={() => setIsModalOpen(true)}
          className="w-full md:w-auto bg-brand-gold hover:bg-brand-gold/90 text-brand-black font-semibold px-12 py-6 rounded-lg text-xl flex items-center gap-2 shadow-lg transition-all duration-300 hover:scale-105 mx-auto"
        >
          Quero Resolver um Conflito Agora
          <ArrowRight className="ml-2 w-6 h-6" />
        </Button>
      </div>

      {/* Modal de Registro de Conflito */}
      <RegisterConflictModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
};

export default Features;

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, Check } from 'lucide-react';
import RegisterConflictModal from './Form/RegisterConflictModal';

const Price = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <section className="py-16 md:py-20 bg-slate-50">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl md:text-4xl font-bold text-center mb-4 text-brand-black">
          Preços transparentes para todos
        </h2>
        <p className="text-center text-brand-gray text-lg mb-12 max-w-2xl mx-auto">
          Valores justos para partes envolvidas e mediadores, sem surpresas ou taxas ocultas
        </p>

        <div className="flex justify-center">
          <div className="bg-white rounded-xl shadow-lg border border-brand-gold/20 max-w-md w-full overflow-hidden transition-all duration-300 hover:shadow-xl hover:border-brand-gold/40">
            {/* Topo premium e explicação conectada ao adicional */}
            <div className="mb-8 px-4 md:px-6">
              <div className="text-xs text-brand-gray mb-4 mt-3 font-medium text-left">
                A partir de:
              </div>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2 md:gap-0">
                <span className="text-lg md:text-xl font-bold text-brand-black text-center md:text-left">
                  Taxa de Ingresso
                </span>
                <span className="text-4xl md:text-5xl font-bold text-brand-gold text-center">
                  R$ 99,90
                </span>
                <div className="flex flex-col items-center md:items-end">
                  <span className="text-sm md:text-base font-semibold text-brand-gold text-center md:text-right">
                    + R$ 19,90
                  </span>
                  <span className="text-xs md:text-xs text-slate-600 text-center md:text-right bg-brand-gold/10 rounded px-2 py-1 mt-1 max-w-[180px]">
                    Valor referente à notificação da outra parte com AR, caso necessário.
                  </span>
                </div>
              </div>
            </div>

            {/* Card Body */}
            <div className="p-6">
              <p className="text-brand-gray mb-8 text-base md:text-lg">
                Com a taxa de ingresso, você registra oficialmente seu conflito e dá início à
                mediação ou arbitragem online para resolver disputas de até R$ 20 mil. Conectamos
                você a profissionais certificados de forma ágil, segura e descomplicada.
              </p>

              {/* Features List */}
              <div className="bg-slate-50 rounded-lg p-4 md:p-6 mb-8">
                <h4 className="font-medium text-brand-black mb-4 text-lg md:text-xl">
                  O que está incluso:
                </h4>
                <ul className="space-y-3 md:space-y-4">
                  <li className="flex items-center">
                    <div className="bg-brand-gold/20 rounded-full p-1 mr-3">
                      <CheckCircle className="h-4 w-4 md:h-5 md:w-5 text-brand-gold" />
                    </div>
                    <span className="text-brand-gray text-base md:text-lg">
                      Acesso à plataforma
                    </span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-brand-gold/20 rounded-full p-1 mr-3">
                      <CheckCircle className="h-4 w-4 md:h-5 md:w-5 text-brand-gold" />
                    </div>
                    <span className="text-brand-gray text-base md:text-lg">
                      Cadastro do conflito
                    </span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-brand-gold/20 rounded-full p-1 mr-3">
                      <CheckCircle className="h-4 w-4 md:h-5 md:w-5 text-brand-gold" />
                    </div>
                    <span className="text-brand-gray text-base md:text-lg">
                      Armazenamento de documentos
                    </span>
                  </li>
                  <li className="flex items-center">
                    <div className="bg-brand-gold/20 rounded-full p-1 mr-3">
                      <CheckCircle className="h-4 w-4 md:h-5 md:w-5 text-brand-gold" />
                    </div>
                    <span className="text-brand-gray text-base md:text-lg">Sessão de Mediação</span>
                  </li>
                </ul>
              </div>

              {/* CTA Button */}
              <Button
                className="w-full bg-brand-black text-white hover:bg-brand-black/80 py-4 md:py-6 rounded-lg transition-all duration-300 hover:translate-y-[-2px] text-base md:text-lg"
                onClick={() => setIsModalOpen(true)}
              >
                Registre seu conflito agora
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Registro de Conflito */}
      <RegisterConflictModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
};

export default Price;

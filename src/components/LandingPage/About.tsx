import { Shield, Clock, Globe, Handshake, Briefcase, CheckCircle } from 'lucide-react';

const About = () => {
  return (
    <section id="about" className="py-20 bg-slate-50">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl font-bold text-center mb-2 text-brand-black">Para Quem É</h2>
        <span className="text-brand-gray mb-12 block max-w-3xl mx-auto text-lg">
          A DATA MEDIAR conecta dois mundos: quem precisa resolver conflitos e quem está pronto para
          atuar profissionalmente.
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Sou Parte de um Conflito */}
          <div className="bg-white p-8 rounded-lg shadow-xl border border-slate-200 text-left">
            <Handshake className="h-12 w-12 text-brand-gold mb-4" />
            <h3 className="text-xl font-bold mb-4 text-brand-black">✅ Sou Parte de um Conflito</h3>
            <p className="text-brand-gray text-base leading-relaxed">
              Você pode usar a DATA MEDIAR se:
            </p>
            <ul className="list-none text-brand-gray text-base leading-relaxed mt-2 space-y-2">
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  Está enfrentando um <strong>conflito pessoal, familiar ou empresarial</strong>
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  Precisa resolver disputas com{' '}
                  <strong>fornecedores, prestadores ou clientes</strong>
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  Deseja uma solução com <strong>validade legal</strong> e mais controle sobre o
                  resultado
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  É um(a) advogado(a) que{' '}
                  <strong>não quer entrar com um processo na justiça</strong>
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  Quer evitar <strong>custos, demora e burocracia do Judiciário</strong>, com
                  segurança jurídica
                </span>
              </li>
            </ul>
          </div>

          {/* Quero Atuar na Plataforma */}
          <div className="bg-white p-8 rounded-lg shadow-xl border border-slate-200 text-left">
            <Briefcase className="h-12 w-12 text-brand-gold mb-4" />
            <h3 className="text-xl font-bold mb-4 text-brand-black">
              ✅ Quero Atuar na Plataforma
            </h3>
            <p className="text-brand-gray text-base leading-relaxed">
              Você pode atuar na DATA MEDIAR se:
            </p>
            <ul className="list-none text-brand-gray text-base leading-relaxed mt-2 space-y-2">
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  É <strong>bacharel em Direito</strong> ou estudante próximo da conclusão
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  Já se formou e quer uma <strong>fonte de renda sem depender da OAB</strong>
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  Quer construir uma <strong>carreira prática em Mediação e Arbitragem</strong>
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  É um(a) advogado(a) <strong>insatisfeito com o Judiciário</strong>
                </span>
              </li>
              <li className="flex items-start">
                <CheckCircle className="h-5 w-5 text-brand-gold mr-2 flex-shrink-0" />
                <span>
                  Busca atuar com <strong>autonomia, de forma online e validada</strong>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default About;

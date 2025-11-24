import { Facebook, Instagram, Linkedin } from 'lucide-react';
import { Mail, Phone } from 'lucide-react';

const Footer = () => {
  const quickLinks = [
    { href: '/sobre', label: 'Sobre Nós' },
    { href: '/servicos', label: 'Serviços' },
    { href: '/contato', label: 'Contato' },
  ];

  const socialLinks = [
    { href: '#', icon: Facebook },
    { href: '#', icon: Instagram },
    { href: '#', icon: Linkedin },
  ];

  return (
    <footer id="footer" className="bg-brand-black text-white py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-12">
          {/* Logo e Descrição */}
          <div className="col-span-1 md:col-span-2">
            <img src="/images/icon.png" alt="Datamediar" className="h-16 md:h-20 w-auto mb-4" />
            <p className="text-sm md:text-base text-slate-300 mb-4">
              Transformando a resolução de conflitos através da tecnologia e mediação.
            </p>
          </div>

          {/* Links Rápidos */}
          <div>
            <h3 className="text-lg md:text-xl font-bold mb-4">Links Rápidos</h3>
            <ul className="space-y-2 md:space-y-3">
              <li>
                <a
                  href="/sobre"
                  className="text-sm md:text-base text-slate-300 hover:text-white transition-colors"
                >
                  Sobre Nós
                </a>
              </li>
              <li>
                <a
                  href="/servicos"
                  className="text-sm md:text-base text-slate-300 hover:text-white transition-colors"
                >
                  Serviços
                </a>
              </li>
              <li>
                <a
                  href="/contato"
                  className="text-sm md:text-base text-slate-300 hover:text-white transition-colors"
                >
                  Contato
                </a>
              </li>
            </ul>
          </div>

          {/* Contato */}
          <div>
            <h3 className="text-lg md:text-xl font-bold mb-4">Contato</h3>
            <ul className="space-y-2 md:space-y-3">
              <li className="text-sm md:text-base text-slate-300">contato@datamediar.com.br</li>
              <li className="text-sm md:text-base text-slate-300">(86) 98159-4807</li>
              <li className="text-sm md:text-base text-slate-300">Teresina, PI</li>
            </ul>
          </div>
        </div>

        {/* Redes Sociais e Copyright */}
        <div className="border-t border-slate-700 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <div className="flex space-x-4 mb-4 md:mb-0">
            <a href="#" className="text-slate-300 hover:text-white transition-colors">
              <Facebook className="h-5 w-5 md:h-6 md:w-6" />
            </a>
            <a href="#" className="text-slate-300 hover:text-white transition-colors">
              <Instagram className="h-5 w-5 md:h-6 md:w-6" />
            </a>
            <a href="#" className="text-slate-300 hover:text-white transition-colors">
              <Linkedin className="h-5 w-5 md:h-6 md:w-6" />
            </a>
          </div>
          <p className="text-sm md:text-base text-slate-300">
            © {new Date().getFullYear()} DataMediar. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

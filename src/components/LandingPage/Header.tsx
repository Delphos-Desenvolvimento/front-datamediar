import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import AuthModal from '@/components/Auth/AuthModal';
import { Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

const Header = () => {
  const [scrolled, setScrolled] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Função para scroll suave
  function handleSmoothScroll(e) {
    e.preventDefault();
    const targetId = e.currentTarget.getAttribute('href').replace('#', '');
    const target = document.getElementById(targetId);
    if (target) {
      window.scrollTo({
        top: target.offsetTop - 80,
        behavior: 'smooth',
      });
      setIsMobileMenuOpen(false); // Fecha o menu mobile após clicar
    }
  }

  const navLinks = [
    {
      href: '#',
      label: 'Home',
      onClick: e => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setIsMobileMenuOpen(false);
      },
    },
    { href: '#features', label: 'Como Funciona', onClick: handleSmoothScroll },
    { href: '#about', label: 'Nossa Plataforma', onClick: handleSmoothScroll },
    { href: '#footer', label: 'Contato', onClick: handleSmoothScroll },
  ];

  return (
    <header
      className={`fixed top-0 left-0 w-full z-50 transition-colors duration-300 ${
        scrolled ? 'bg-[#ecd095] shadow-md' : 'bg-transparent'
      }`}
    >
      <div className="container mx-auto px-4 py-2 md:py-4">
        <div className="flex justify-between items-center">
          <Link to="/">
            <img
              src="/images/datamediar.png"
              alt="DataMediar Logo"
              className={`h-16 md:h-24 transition-opacity duration-300 ${
                scrolled ? 'opacity-100' : 'opacity-40 hover:opacity-100'
              }`}
              style={
                scrolled
                  ? {
                      filter:
                        'brightness(0) saturate(100%) sepia(100%) hue-rotate(10deg) brightness(0.7)',
                    }
                  : { filter: 'brightness(0) invert(1)' }
              }
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8 items-center">
            {navLinks.map(link => (
              <a
                key={link.href}
                href={link.href}
                className={`${
                  scrolled ? 'text-[#5c4326] hover:text-white' : 'text-white hover:text-[#ecd095]'
                } transition-colors cursor-pointer`}
                onClick={link.onClick}
              >
                {link.label}
              </a>
            ))}
            <button
              className="ml-4 px-4 py-2 rounded bg-brand-gold text-brand-black font-semibold hover:bg-brand-black hover:text-white transition"
              onClick={() => setShowAuthModal(true)}
            >
              Login
            </button>
          </nav>

          {/* Mobile Navigation */}
          <div className="md:hidden flex items-center gap-4">
            <button
              className="px-3 py-2 rounded bg-brand-gold text-brand-black font-semibold hover:bg-brand-black hover:text-white transition"
              onClick={() => setShowAuthModal(true)}
            >
              Login
            </button>
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`${scrolled ? 'text-[#5c4326]' : 'text-white'} hover:bg-brand-gold/20`}
                >
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[400px] bg-white">
                <nav className="flex flex-col space-y-4 mt-8">
                  {navLinks.map(link => (
                    <a
                      key={link.href}
                      href={link.href}
                      className="text-brand-black hover:text-brand-gold text-lg font-medium transition-colors"
                      onClick={link.onClick}
                    >
                      {link.label}
                    </a>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </header>
  );
};

export default Header;

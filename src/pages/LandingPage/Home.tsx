import About from '@/components/LandingPage/About';
import Features from '@/components/LandingPage/Features';
import Footer from '@/components/LandingPage/Footer';
import Header from '@/components/LandingPage/Header';
import Hero from '@/components/LandingPage/Hero';
import { MessageCircle } from 'lucide-react';

const Home = () => {
  const handleWhatsAppClick = () => {
    const phoneNumber = '5586981594807';
    const message = 'Oi, tudo bem? Tenho algumas dúvidas e gostaria de falar com vocês!';
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="min-h-screen bg-white">
      <Header />
      <Hero />
      <Features />
      <About />
      <Footer />

      {/* WhatsApp Flutuante */}
      <button
        onClick={handleWhatsAppClick}
        className="fixed bottom-6 right-6 z-50 bg-green-500 hover:bg-green-600 text-white p-4 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110"
        aria-label="Tirar dúvidas no WhatsApp"
        title="Tirar dúvidas no WhatsApp"
      >
        <MessageCircle className="w-6 h-6" />
      </button>
    </div>
  );
};

export default Home;

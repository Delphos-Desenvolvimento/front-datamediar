import React, { useEffect, useRef } from 'react';
import { useAuthStore } from './hooks/useAuthStore';
import AppRoutes from './routes/AppRoutes';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ProfileModalProvider } from './components/Common/Profile';

function App() {
  const { loading, checkAuth } = useAuthStore();
  const hasCheckedAuth = useRef(false);

  useEffect(() => {
    // Evitar chamadas múltiplas do checkAuth
    if (!hasCheckedAuth.current) {
      checkAuth();
      hasCheckedAuth.current = true;
    }
  }, [checkAuth]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <span className="text-lg text-gray-600">Carregando...</span>
      </div>
    );
  }

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ProfileModalProvider>
        <AppRoutes />
        <Toaster position="top-center" />
      </ProfileModalProvider>
    </BrowserRouter>
  );
}

export default App;

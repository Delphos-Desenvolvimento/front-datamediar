import { useState, useEffect } from 'react';
import { useAuthStore } from './useAuthStore';

export interface HeaderConfig {
  id?: string;
  logo_url?: string;
  chamber_name: string;
  address: string;
  cnpj: string;
  phone: string;
  custom_styles?: string;
}

export interface UseHeaderConfigReturn {
  headerConfig: HeaderConfig | null;
  loading: boolean;
  error: string | null;
  saveHeaderConfig: (config: HeaderConfig) => Promise<boolean>;
  loadHeaderConfig: () => Promise<void>;
  clearError: () => void;
}

export function useHeaderConfig(
  chamberId?: string | { type: string; id: string },
): UseHeaderConfigReturn {
  const { token } = useAuthStore();
  const [headerConfig, setHeaderConfig] = useState<HeaderConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extrair o ID do chamberId, seja string ou objeto
  const effectiveChamberId = typeof chamberId === 'string' ? chamberId : chamberId?.id;

  const loadHeaderConfig = async () => {
    console.log('🔍 useHeaderConfig - Iniciando carregamento...');
    console.log('🔍 useHeaderConfig - chamberId original:', chamberId);
    console.log('🔍 useHeaderConfig - effectiveChamberId extraído:', effectiveChamberId);
    console.log('🔍 useHeaderConfig - token:', token ? 'Presente' : 'Ausente');

    if (!effectiveChamberId || !token) {
      console.log('🔍 useHeaderConfig - Parando carregamento: chamberId ou token ausente');
      return;
    }

    console.log('🔍 useHeaderConfig - Continuando carregamento...');

    setLoading(true);
    setError(null);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      // Remover /api se já estiver presente na URL base
      const baseUrl = apiUrl.endsWith('/api') ? apiUrl.replace('/api', '') : apiUrl;
      const url = `${baseUrl}/api/email/chambers/${effectiveChamberId}/header-config`;

      console.log('🔍 useHeaderConfig - Fazendo requisição para:', url);

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('🔍 useHeaderConfig - Resposta recebida:', response.status, response.statusText);
      console.log(
        '🔍 useHeaderConfig - Response headers:',
        Object.fromEntries(response.headers.entries()),
      );

      if (!response.ok) {
        console.log('🔍 useHeaderConfig - Resposta não OK:', response.status, response.statusText);
        if (response.status === 404 || response.status === 403) {
          console.log('🔍 useHeaderConfig - Usando configuração padrão (404/403)');
          // Configuração não encontrada ou sem permissão, usar valores padrão
          setHeaderConfig({
            chamber_name: 'CÂMARA DE MEDIAÇÃO E ARBITRAGEM - DATA MEDIAR',
            address: 'R. JOÃO EMILIO FALCÃO, 603 - FÁTIMA, TERESINA - PI',
            cnpj: 'CNPJ: 61.180.904/0001-30',
            phone: '(86) 8159-4807',
          });
          return;
        }
        throw new Error(`Erro ao carregar configuração: ${response.statusText}`);
      }

      // Verificar se a resposta tem conteúdo antes de tentar fazer parse do JSON
      const contentLength = response.headers.get('content-length');
      const text = await response.text();

      console.log('🔍 useHeaderConfig - Content-Length:', contentLength);
      console.log('🔍 useHeaderConfig - Response text length:', text.length);
      console.log('🔍 useHeaderConfig - Response text preview:', text.substring(0, 200));

      if (!text || text.trim() === '' || contentLength === '0') {
        console.log('🔍 useHeaderConfig - Resposta vazia, usando configuração padrão');
        console.log('🔍 useHeaderConfig - text:', text);
        console.log('🔍 useHeaderConfig - contentLength:', contentLength);
        // Resposta vazia, usar valores padrão
        setHeaderConfig({
          chamber_name: 'CÂMARA DE MEDIAÇÃO E ARBITRAGEM - DATA MEDIAR',
          address: 'R. JOÃO EMILIO FALCÃO, 603 - FÁTIMA, TERESINA - PI',
          cnpj: 'CNPJ: 61.180.904/0001-30',
          phone: '(86) 8159-4807',
        });
        return;
      }

      try {
        const data = JSON.parse(text);
        console.log('🔍 useHeaderConfig - Dados carregados do backend:', data);
        console.log('🔍 useHeaderConfig - logo_url carregada:', data.logo_url);
        console.log('🔍 useHeaderConfig - logo_url type:', typeof data.logo_url);
        console.log('🔍 useHeaderConfig - logo_url length:', data.logo_url?.length || 0);
        console.log(
          '🔍 useHeaderConfig - logo_url startsWith data:',
          data.logo_url?.startsWith('data:') || false,
        );
        setHeaderConfig(data);
      } catch (parseError) {
        console.warn('Erro ao fazer parse do JSON, usando valores padrão:', parseError);
        console.log('🔍 useHeaderConfig - Text que causou erro:', text);
        // Em caso de erro de parse, usar valores padrão
        setHeaderConfig({
          chamber_name: 'CÂMARA DE MEDIAÇÃO E ARBITRAGEM - DATA MEDIAR',
          address: 'R. JOÃO EMILIO FALCÃO, 603 - FÁTIMA, TERESINA - PI',
          cnpj: 'CNPJ: 61.180.904/0001-30',
          phone: '(86) 8159-4807',
        });
      }
    } catch (err: any) {
      console.error('Erro ao carregar configuração do cabeçalho:', err);
      console.log('🔍 useHeaderConfig - Erro details:', err.name, err.message);
      // Em caso de erro, usar valores padrão e não mostrar erro para o usuário
      setHeaderConfig({
        chamber_name: 'CÂMARA DE MEDIAÇÃO E ARBITRAGEM - DATA MEDIAR',
        address: 'R. JOÃO EMILIO FALCÃO, 603 - FÁTIMA, TERESINA - PI',
        cnpj: 'CNPJ: 61.180.904/0001-30',
        phone: '(86) 8159-4807',
      });
      // Só definir erro se for um problema de rede ou similar
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        setError('Erro de conexão com o servidor');
      }
    } finally {
      setLoading(false);
    }
  };

  const saveHeaderConfig = async (config: HeaderConfig): Promise<boolean> => {
    if (!effectiveChamberId || !token) {
      setError('Token ou ID da câmara não disponível');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      // Remover /api se já estiver presente na URL base
      const baseUrl = apiUrl.endsWith('/api') ? apiUrl.replace('/api', '') : apiUrl;
      const response = await fetch(
        `${baseUrl}/api/email/chambers/${effectiveChamberId}/header-config/upsert`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(config),
        },
      );

      if (!response.ok) {
        throw new Error(`Erro ao salvar configuração: ${response.statusText}`);
      }

      const savedConfig = await response.json();
      console.log('🔍 useHeaderConfig - Configuração salva no backend:', savedConfig);
      console.log('🔍 useHeaderConfig - logo_url salva:', savedConfig.logo_url);
      console.log('🔍 useHeaderConfig - logo_url type:', typeof savedConfig.logo_url);
      console.log('🔍 useHeaderConfig - logo_url length:', savedConfig.logo_url?.length || 0);
      setHeaderConfig(savedConfig);
      return true;
    } catch (err: any) {
      console.error('Erro ao salvar configuração do cabeçalho:', err);
      setError(err.message || 'Erro ao salvar configuração');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const clearError = () => {
    setError(null);
  };

  useEffect(() => {
    console.log('🔍 useHeaderConfig - useEffect disparado');
    console.log('🔍 useHeaderConfig - effectiveChamberId:', effectiveChamberId);
    console.log('🔍 useHeaderConfig - token:', token ? 'Presente' : 'Ausente');
    console.log('🔍 useHeaderConfig - token length:', token?.length || 0);
    console.log('🔍 useHeaderConfig - token preview:', token?.substring(0, 50) + '...');

    if (effectiveChamberId && token) {
      console.log('🔍 useHeaderConfig - Chamando loadHeaderConfig...');
      loadHeaderConfig();
    } else {
      console.log('🔍 useHeaderConfig - Não chamando loadHeaderConfig - condições não atendidas');
    }
  }, [effectiveChamberId, token]);

  return {
    headerConfig,
    loading,
    error,
    saveHeaderConfig,
    loadHeaderConfig,
    clearError,
  };
}

// Função utilitária para fazer upload de arquivo
export const uploadImageFile = async (file: File, token: string): Promise<string> => {
  const formData = new FormData();
  formData.append('image', file);

  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const baseUrl = apiUrl.endsWith('/api') ? apiUrl.replace('/api', '') : apiUrl;

  const response = await fetch(`${baseUrl}/api/email/upload-image`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Erro ao fazer upload da imagem');
  }

  const result = await response.json();
  return result.filePath; // Retorna o caminho do arquivo
};

// Função utilitária para converter arquivo para base64 (mantida para compatibilidade)
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;

      // Otimizar a imagem se for muito grande
      if (file.size > 500000) {
        // Se maior que 500KB
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          // Calcular novas dimensões mantendo proporção
          const maxWidth = 200;
          const maxHeight = 200;
          let { width, height } = img;

          if (width > height) {
            if (width > maxWidth) {
              height = (height * maxWidth) / width;
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width = (width * maxHeight) / height;
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          // Desenhar imagem redimensionada
          ctx?.drawImage(img, 0, 0, width, height);

          // Converter para base64 com qualidade otimizada
          const optimizedBase64 = canvas.toDataURL('image/jpeg', 0.8);
          resolve(optimizedBase64);
        };
        img.onerror = () => resolve(result);
        img.src = result;
      } else {
        resolve(result);
      }
    };
    reader.onerror = error => reject(error);
  });
};

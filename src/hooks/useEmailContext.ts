import { useState, useEffect } from 'react';
import api from '@/services/api';

export interface EmailContext {
  type: 'CHAMBER';
  id: string; // ID da câmara
}

export interface EmailSettings {
  id: string;
  api_url: string;
  api_key: string;
  sender_email: string;
  sender_name: string;
  is_configured: boolean;
  context_type: string;
  context_id?: string | null;
  created_at: Date;
  updated_at: Date;
  created_by?: string | null;
  updated_by?: string | null;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  html_content: string;
  body: string;
  // Novos campos para separar conteúdo do email do conteúdo do PDF
  email_html_content?: string | null;
  email_body?: string | null;
  pdf_html_content?: string | null;
  category: string;
  is_default: boolean;
  context_type: string;
  context_id?: string | null;
  created_at: Date;
  updated_at: Date;
  created_by?: string | null;
  updated_by?: string | null;
}

export interface EmailHistory {
  id: string;
  recipients: any;
  subject: string;
  body: string;
  html_content: string;
  template_id?: string | null;
  template_name?: string | null;
  status: string;
  sent_at: Date;
  error_message?: string | null;
  sent_by_id: string;
  sent_by_name: string;
  sent_by_email: string;
  context_type: string;
  context_id?: string | null;
}

export interface EmailStats {
  total_sent: number;
  total_failed: number;
  success_rate: number;
  last_sent: string | null;
  templates_count: number;
}

export interface PDFHeaderConfig {
  id: string;
  logo_url?: string;
  chamber_name: string;
  address: string;
  cnpj: string;
  phone: string;
  custom_styles?: string;
  context_type: string;
  context_id: string;
  created_at: Date;
  updated_at: Date;
  created_by?: string;
  updated_by?: string;
}

export function useEmailContext(context: EmailContext) {
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [history, setHistory] = useState<EmailHistory[]>([]);
  const [stats, setStats] = useState<EmailStats | null>(null);
  const [headerConfig, setHeaderConfig] = useState<PDFHeaderConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Helper function to get the correct API endpoint
  const getEndpoint = (path: string) => {
    return `/email/chambers/${context.id}${path}`;
  };

  // Load email settings
  const loadSettings = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(getEndpoint('/settings'));
      setSettings(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  };

  // Load email templates
  const loadTemplates = async (filters?: any) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(getEndpoint('/templates'), { params: filters });
      setTemplates(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar templates');
    } finally {
      setLoading(false);
    }
  };

  // Load email history
  const loadHistory = async (filters?: any) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(getEndpoint('/history'), { params: filters });
      setHistory(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar histórico');
    } finally {
      setLoading(false);
    }
  };

  // Get email details by ID
  const getEmailDetails = async (id: string): Promise<EmailHistory> => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(getEndpoint(`/history/${id}`));
      return response.data;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar detalhes do email');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Load email statistics
  const loadStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(getEndpoint('/stats'));
      setStats(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Erro ao carregar estatísticas');
    } finally {
      setLoading(false);
    }
  };

  // Load PDF header configuration
  const loadHeaderConfig = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(getEndpoint('/header-config'));
      setHeaderConfig(response.data);
    } catch (err: any) {
      // Não é um erro crítico se não houver configuração de cabeçalho
      console.log('Configuração de cabeçalho não encontrada:', err.response?.data?.message);
      setHeaderConfig(null);
    } finally {
      setLoading(false);
    }
  };

  // Save email settings
  const saveSettings = async (data: Partial<EmailSettings>) => {
    try {
      setLoading(true);
      setError(null);

      if (settings?.id) {
        const response = await api.put(getEndpoint(`/settings/${settings.id}`), data);
        setSettings(response.data);
      } else {
        const response = await api.post(getEndpoint('/settings'), data);
        setSettings(response.data);
      }

      return { success: true };
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao salvar configurações';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Test email connection
  const testConnection = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.post(getEndpoint('/settings/test'));
      return response.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao testar conexão';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Create email template
  const createTemplate = async (data: Partial<EmailTemplate>) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.post(getEndpoint('/templates'), data);
      setTemplates(prev => [response.data, ...prev]);
      return { success: true, template: response.data };
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao criar template';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Update email template
  const updateTemplate = async (id: string, data: Partial<EmailTemplate>) => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.put(getEndpoint(`/templates/${id}`), data);
      setTemplates(prev => prev.map(t => (t.id === id ? response.data : t)));
      return { success: true, template: response.data };
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao atualizar template';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Delete email template
  const deleteTemplate = async (id: string) => {
    try {
      setLoading(true);
      setError(null);
      await api.delete(getEndpoint(`/templates/${id}`));
      setTemplates(prev => prev.filter(t => t.id !== id));
      return { success: true };
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao excluir template';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Send email
  const sendEmail = async (data: any) => {
    try {
      setLoading(true);
      setError(null);

      // Transformar recipients de string[] para EmailRecipientDto[]
      const transformedData = {
        ...data,
        recipients: data.recipients.map((email: string) => ({
          email: email.trim(),
          name: undefined, // Opcional, pode ser adicionado depois se necessário
        })),
        // Garantir que os campos específicos do email sejam enviados
        email_html_content: data.email_html_content,
        email_body: data.email_body,
        pdf_html_content: data.pdf_html_content,
        // Incluir dados do lead se disponíveis
        lead_data: data.lead_data,
      };

      const response = await api.post(getEndpoint('/send'), transformedData);
      return response.data;
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || 'Erro ao enviar email';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Carregar dados em paralelo para melhor performance
        await Promise.all([
          loadSettings(),
          loadTemplates(),
          loadHistory(),
          loadStats(),
          loadHeaderConfig(),
        ]);
      } catch (error) {
        console.error('❌ useEmailContext - Erro ao carregar dados iniciais:', error);
      }
    };

    // Só carregar se temos um context.id válido
    if (context.id) {
      loadInitialData();
    }
  }, [context.id]); // Removido context.type da dependência para evitar re-renders desnecessários

  return {
    // State
    settings,
    templates,
    history,
    stats,
    loading,
    error,
    headerConfig,

    // Actions
    loadSettings,
    loadTemplates,
    loadHistory,
    loadStats,
    saveSettings,
    testConnection,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    sendEmail,
    getEmailDetails,
    clearError: () => setError(null),

    // Context info
    context,
  };
}

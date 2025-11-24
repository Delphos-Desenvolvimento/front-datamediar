import { useState, useCallback } from 'react';
import api from '@/services/api';
import { convertImagesToBase64 } from '@/utils/image';
import {
  SendEmailRequest,
  SendEmailResponse,
  EmailTemplate,
  EmailHistory,
  EmailSettings,
  EmailStats,
  EmailFormData,
  TemplateFormData,
  EmailHistoryFilters,
  EmailTemplateFilters,
} from '@/types/email';

interface UseEmailReturn {
  // Estados
  loading: boolean;
  error: string | null;

  // Funções de envio
  sendEmail: (data: EmailFormData) => Promise<SendEmailResponse>;
  sendTemplate: (
    templateId: string,
    recipients: string[],
    customData?: Partial<EmailFormData>,
  ) => Promise<SendEmailResponse>;
  bulkSend: (data: EmailFormData[]) => Promise<SendEmailResponse[]>;

  // Funções de template
  getTemplates: (filters?: EmailTemplateFilters) => Promise<EmailTemplate[]>;
  createTemplate: (data: TemplateFormData) => Promise<EmailTemplate>;
  updateTemplate: (id: string, data: Partial<TemplateFormData>) => Promise<EmailTemplate>;
  deleteTemplate: (id: string) => Promise<void>;
  getTemplate: (id: string) => Promise<EmailTemplate>;

  // Funções de histórico
  getHistory: (filters?: EmailHistoryFilters) => Promise<EmailHistory[]>;
  getEmailDetails: (id: string) => Promise<EmailHistory>;

  // Funções de configuração
  getSettings: () => Promise<EmailSettings>;
  updateSettings: (settings: Partial<EmailSettings>) => Promise<EmailSettings>;
  testConnection: () => Promise<{ success: boolean; message: string }>;

  // Funções de estatísticas
  getStats: () => Promise<EmailStats>;

  // Utilitários
  clearError: () => void;
}

export function useEmail(): UseEmailReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const handleApiCall = useCallback(
    async <T>(apiCall: () => Promise<T>, errorMessage: string = 'Erro na operação'): Promise<T> => {
      setLoading(true);
      setError(null);

      try {
        const result = await apiCall();
        return result;
      } catch (err: any) {
        const errorMsg = err.response?.data?.message || err.message || errorMessage;
        setError(errorMsg);
        throw new Error(errorMsg);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Funções de envio
  const sendEmail = useCallback(
    async (data: EmailFormData): Promise<SendEmailResponse> => {
      return handleApiCall(async () => {
        // Converter imagens para base64 se houver conteúdo HTML
        let htmlContent = data.html_content;
        if (htmlContent) {
          try {
            console.log('🔄 Convertendo imagens para base64...');
            htmlContent = await convertImagesToBase64(htmlContent);
            console.log('✅ Conversão concluída');
          } catch (error) {
            console.warn('⚠️ Erro ao converter imagens, enviando sem conversão:', error);
          }
        }

        const response = await api.post<SendEmailResponse>('/email/send', {
          ...data,
          html_content: htmlContent,
        });
        return response.data;
      }, 'Erro ao enviar email');
    },
    [handleApiCall],
  );

  const sendTemplate = useCallback(
    async (
      templateId: string,
      recipients: string[],
      customData?: Partial<EmailFormData>,
    ): Promise<SendEmailResponse> => {
      return handleApiCall(async () => {
        // Converter imagens para base64 se houver conteúdo HTML personalizado
        let htmlContent = customData?.html_content;
        if (htmlContent) {
          try {
            console.log('🔄 Convertendo imagens do template para base64...');
            htmlContent = await convertImagesToBase64(htmlContent);
            console.log('✅ Conversão do template concluída');
          } catch (error) {
            console.warn(
              '⚠️ Erro ao converter imagens do template, enviando sem conversão:',
              error,
            );
          }
        }

        const response = await api.post<SendEmailResponse>('/email/send', {
          template_id: templateId,
          recipients: recipients.map(email => ({ email })),
          ...customData,
          html_content: htmlContent,
        });
        return response.data;
      }, 'Erro ao enviar template');
    },
    [handleApiCall],
  );

  const bulkSend = useCallback(
    async (data: EmailFormData[]): Promise<SendEmailResponse[]> => {
      return handleApiCall(async () => {
        // Processar cada email para converter imagens
        const processedEmails = await Promise.all(
          data.map(async emailData => {
            let htmlContent = emailData.html_content;
            if (htmlContent) {
              try {
                console.log('🔄 Convertendo imagens para base64 (bulk)...');
                htmlContent = await convertImagesToBase64(htmlContent);
                console.log('✅ Conversão concluída (bulk)');
              } catch (error) {
                console.warn(
                  '⚠️ Erro ao converter imagens no bulk, enviando sem conversão:',
                  error,
                );
              }
            }

            return {
              ...emailData,
              html_content: htmlContent,
            };
          }),
        );

        // Enviar emails em paralelo usando o endpoint /send
        const promises = processedEmails.map(emailData =>
          api.post<SendEmailResponse>('/email/send', emailData).then(res => res.data),
        );
        return Promise.all(promises);
      }, 'Erro no envio em massa');
    },
    [handleApiCall],
  );

  // Funções de template
  const getTemplates = useCallback(
    async (filters?: EmailTemplateFilters): Promise<EmailTemplate[]> => {
      return handleApiCall(async () => {
        const params = filters ? new URLSearchParams(filters as any).toString() : '';
        const response = await api.get<EmailTemplate[]>(
          `/email/templates${params ? `?${params}` : ''}`,
        );
        return response.data;
      }, 'Erro ao carregar templates');
    },
    [handleApiCall],
  );

  const createTemplate = useCallback(
    async (data: TemplateFormData): Promise<EmailTemplate> => {
      return handleApiCall(async () => {
        const response = await api.post<EmailTemplate>('/email/templates', data);
        return response.data;
      }, 'Erro ao criar template');
    },
    [handleApiCall],
  );

  const updateTemplate = useCallback(
    async (id: string, data: Partial<TemplateFormData>): Promise<EmailTemplate> => {
      return handleApiCall(async () => {
        const response = await api.put<EmailTemplate>(`/email/templates/${id}`, data);
        return response.data;
      }, 'Erro ao atualizar template');
    },
    [handleApiCall],
  );

  const deleteTemplate = useCallback(
    async (id: string): Promise<void> => {
      return handleApiCall(async () => {
        await api.delete(`/email/templates/${id}`);
      }, 'Erro ao excluir template');
    },
    [handleApiCall],
  );

  const getTemplate = useCallback(
    async (id: string): Promise<EmailTemplate> => {
      return handleApiCall(async () => {
        const response = await api.get<EmailTemplate>(`/email/templates/${id}`);
        return response.data;
      }, 'Erro ao carregar template');
    },
    [handleApiCall],
  );

  // Funções de histórico
  const getHistory = useCallback(
    async (filters?: EmailHistoryFilters): Promise<EmailHistory[]> => {
      return handleApiCall(async () => {
        const params = filters ? new URLSearchParams(filters as any).toString() : '';
        const response = await api.get<EmailHistory[]>(
          `/email/history${params ? `?${params}` : ''}`,
        );
        return response.data;
      }, 'Erro ao carregar histórico');
    },
    [handleApiCall],
  );

  const getEmailDetails = useCallback(
    async (id: string): Promise<EmailHistory> => {
      return handleApiCall(async () => {
        const response = await api.get<EmailHistory>(`/email/history/${id}`);
        return response.data;
      }, 'Erro ao carregar detalhes do email');
    },
    [handleApiCall],
  );

  // Funções de configuração
  const getSettings = useCallback(async (): Promise<EmailSettings> => {
    return handleApiCall(async () => {
      const response = await api.get<EmailSettings>('/email/settings');
      return response.data;
    }, 'Erro ao carregar configurações');
  }, [handleApiCall]);

  const updateSettings = useCallback(
    async (settings: Partial<EmailSettings>): Promise<EmailSettings> => {
      return handleApiCall(async () => {
        // Primeiro, obter as configurações existentes para pegar o ID
        const currentSettings = await api.get<EmailSettings>('/email/settings');
        const settingsId = currentSettings.data?.id;

        if (!settingsId) {
          // Se não existem configurações, criar novas
          const response = await api.post<EmailSettings>('/email/settings', settings);
          return response.data;
        } else {
          // Se existem, atualizar
          const response = await api.put<EmailSettings>(`/email/settings/${settingsId}`, settings);
          return response.data;
        }
      }, 'Erro ao atualizar configurações');
    },
    [handleApiCall],
  );

  const testConnection = useCallback(async (): Promise<{ success: boolean; message: string }> => {
    return handleApiCall(async () => {
      const response = await api.post<{ success: boolean; message: string }>(
        '/email/settings/test',
      );
      return response.data;
    }, 'Erro ao testar conexão');
  }, [handleApiCall]);

  // Funções de estatísticas
  const getStats = useCallback(async (): Promise<EmailStats> => {
    return handleApiCall(async () => {
      const response = await api.get<EmailStats>('/email/stats');
      return response.data;
    }, 'Erro ao carregar estatísticas');
  }, [handleApiCall]);

  return {
    // Estados
    loading,
    error,

    // Funções de envio
    sendEmail,
    sendTemplate,
    bulkSend,

    // Funções de template
    getTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    getTemplate,

    // Funções de histórico
    getHistory,
    getEmailDetails,

    // Funções de configuração
    getSettings,
    updateSettings,
    testConnection,

    // Funções de estatísticas
    getStats,

    // Utilitários
    clearError,
  };
}

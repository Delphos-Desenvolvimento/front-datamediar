import axios, { AxiosError, AxiosResponse } from 'axios';
import { notifications, SYSTEM_MESSAGES, getPermissionMessage } from '@/utils/notificationSystem';

/**
 * Interceptor global para capturar e tratar erros de API automaticamente
 */

// Função para determinar mensagem específica de permissão baseada na URL e método
const getSpecificPermissionMessage = (url?: string, method?: string): string => {
  if (!url) return SYSTEM_MESSAGES.ERROR.FORBIDDEN;

  const urlLower = url.toLowerCase();
  const methodUpper = method?.toUpperCase();

  // Mapear URLs para permissões específicas
  if (urlLower.includes('/conflicts')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.CASES_VIEW;
    } else if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.CASES_CREATE;
    } else if (methodUpper === 'PATCH' || methodUpper === 'PUT') {
      return SYSTEM_MESSAGES.PERMISSIONS.CASES_EDIT;
    } else if (methodUpper === 'DELETE') {
      return SYSTEM_MESSAGES.PERMISSIONS.CASES_DELETE;
    }
  }

  if (urlLower.includes('/leads')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.LEADS_VIEW;
    } else if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.LEADS_CREATE;
    } else if (methodUpper === 'PATCH' || methodUpper === 'PUT') {
      return SYSTEM_MESSAGES.PERMISSIONS.LEADS_EDIT;
    } else if (methodUpper === 'DELETE') {
      return SYSTEM_MESSAGES.PERMISSIONS.LEADS_DELETE;
    }
  }

  if (urlLower.includes('/users')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.USERS_VIEW;
    } else if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.USERS_CREATE;
    } else if (methodUpper === 'PATCH' || methodUpper === 'PUT') {
      return SYSTEM_MESSAGES.PERMISSIONS.USERS_EDIT;
    } else if (methodUpper === 'DELETE') {
      return SYSTEM_MESSAGES.PERMISSIONS.USERS_DELETE;
    }
  }

  if (urlLower.includes('/email')) {
    if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.EMAILS_SEND;
    } else if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.EMAILS_VIEW_HISTORY;
    }
  }

  if (urlLower.includes('/settings') && !urlLower.includes('/email/settings')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.SETTINGS_VIEW;
    } else if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.SETTINGS_CREATE;
    } else if (methodUpper === 'PATCH' || methodUpper === 'PUT') {
      return SYSTEM_MESSAGES.PERMISSIONS.SETTINGS_EDIT;
    } else if (methodUpper === 'DELETE') {
      return SYSTEM_MESSAGES.PERMISSIONS.SETTINGS_DELETE;
    }
  }

  if (urlLower.includes('/chambers')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.CHAMBERS_VIEW;
    } else if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.CHAMBERS_CREATE;
    } else if (methodUpper === 'PATCH' || methodUpper === 'PUT') {
      return SYSTEM_MESSAGES.PERMISSIONS.CHAMBERS_EDIT;
    } else if (methodUpper === 'DELETE') {
      return SYSTEM_MESSAGES.PERMISSIONS.CHAMBERS_DELETE;
    }
  }

  if (urlLower.includes('/sessions')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.CASES_VIEW_DETAILS;
    } else if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.CASES_CREATE_SESSIONS;
    } else if (methodUpper === 'PATCH' || methodUpper === 'PUT') {
      return SYSTEM_MESSAGES.PERMISSIONS.CASES_MANAGE_SESSIONS;
    }
  }

  if (urlLower.includes('/documents')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.DOCUMENTS_VIEW;
    } else if (methodUpper === 'POST') {
      return SYSTEM_MESSAGES.PERMISSIONS.DOCUMENTS_MANAGE;
    } else if (methodUpper === 'DELETE') {
      return SYSTEM_MESSAGES.PERMISSIONS.DOCUMENTS_MANAGE;
    }
  }

  if (urlLower.includes('/reports')) {
    return SYSTEM_MESSAGES.PERMISSIONS.REPORTS_VIEW;
  }

  if (urlLower.includes('/dashboard')) {
    return SYSTEM_MESSAGES.PERMISSIONS.DASHBOARD_VIEW;
  }

  if (urlLower.includes('/profile')) {
    if (methodUpper === 'GET') {
      return SYSTEM_MESSAGES.PERMISSIONS.PROFILE_VIEW;
    } else if (methodUpper === 'PATCH' || methodUpper === 'PUT') {
      return SYSTEM_MESSAGES.PERMISSIONS.PROFILE_MANAGE;
    }
  }

  // Fallback para mensagem genérica
  return SYSTEM_MESSAGES.ERROR.FORBIDDEN;
};

// Interceptor de resposta para capturar erros
export const setupApiInterceptors = () => {
  // Interceptor de resposta para erros
  axios.interceptors.response.use(
    (response: AxiosResponse) => {
      // Sucesso - não fazer nada
      return response;
    },
    (error: AxiosError) => {
      console.error('🔍 API Error Interceptor:', error);

      // Não mostrar notificação se for erro de cancelamento
      if (axios.isCancel(error)) {
        return Promise.reject(error);
      }

      // Extrair informações do erro
      const status = error.response?.status;
      const data = error.response?.data as any;
      const message = data?.message || error.message;

      // Tratar diferentes tipos de erro
      switch (status) {
        case 400:
          // Erro de validação
          if (Array.isArray(message)) {
            // Múltiplos erros de validação
            message.forEach((errorMsg: string) => {
              notifications.error(errorMsg, { duration: 5000 });
            });
            notifications.warning(
              `Encontrados ${message.length} problema(s) no formulário. Verifique os campos destacados.`,
              { duration: 6000 },
            );
          } else {
            notifications.error(message || SYSTEM_MESSAGES.ERROR.VALIDATION_ERROR);
          }
          break;

        case 401:
          // Não autorizado
          notifications.error(SYSTEM_MESSAGES.ERROR.UNAUTHORIZED, {
            duration: 8000,
            position: 'top-center',
          });
          // Redirecionar para login se necessário
          if (window.location.pathname !== '/login') {
            setTimeout(() => {
              window.location.href = '/login';
            }, 2000);
          }
          break;

        case 403:
          // Proibido - tentar determinar a ação específica baseada na URL
          const specificMessage = getSpecificPermissionMessage(
            error.config?.url,
            error.config?.method,
          );
          notifications.error(specificMessage, {
            duration: 6000,
          });
          break;

        case 404:
          // Não encontrado
          notifications.error(SYSTEM_MESSAGES.ERROR.NOT_FOUND, {
            duration: 5000,
          });
          break;

        case 413:
          // Arquivo muito grande
          notifications.error(SYSTEM_MESSAGES.ERROR.FILE_TOO_LARGE, {
            duration: 6000,
          });
          break;

        case 422:
          // Erro de validação específico
          if (Array.isArray(message)) {
            message.forEach((errorMsg: string) => {
              notifications.error(errorMsg, { duration: 5000 });
            });
          } else {
            notifications.error(message || SYSTEM_MESSAGES.ERROR.VALIDATION_ERROR);
          }
          break;

        case 429:
          // Muitas requisições
          notifications.warning('Muitas tentativas. Aguarde um momento e tente novamente.', {
            duration: 8000,
          });
          break;

        case 500:
        case 502:
        case 503:
        case 504:
          // Erros do servidor
          notifications.error(SYSTEM_MESSAGES.ERROR.SERVER_ERROR, {
            duration: 8000,
          });
          break;

        default:
          // Erro de rede ou desconhecido
          if (!navigator.onLine) {
            notifications.error('Sem conexão com a internet. Verifique sua conexão.', {
              duration: 8000,
            });
          } else if (error.code === 'ECONNABORTED') {
            notifications.error('Tempo limite excedido. Tente novamente.', {
              duration: 6000,
            });
          } else {
            notifications.error(message || SYSTEM_MESSAGES.ERROR.UNKNOWN_ERROR, {
              duration: 6000,
            });
          }
          break;
      }

      return Promise.reject(error);
    },
  );

  // Interceptor de requisição para adicionar loading
  axios.interceptors.request.use(
    config => {
      // Adicionar timestamp para evitar cache
      if (config.method === 'get') {
        config.params = {
          ...config.params,
          _t: Date.now(),
        };
      }
      return config;
    },
    error => {
      return Promise.reject(error);
    },
  );
};

// Função para tratar erros específicos de upload
export const handleUploadError = (error: any) => {
  console.error('🔍 Upload Error:', error);

  if (error.code === 'FILE_TOO_LARGE') {
    notifications.error(SYSTEM_MESSAGES.ERROR.FILE_TOO_LARGE);
  } else if (error.code === 'FILE_TYPE_INVALID') {
    notifications.error(SYSTEM_MESSAGES.ERROR.FILE_TYPE_INVALID);
  } else if (error.response?.status === 413) {
    notifications.error('Arquivo muito grande para o servidor.');
  } else {
    notifications.error(SYSTEM_MESSAGES.ERROR.UPLOAD_FAILED);
  }
};

// Função para tratar erros de validação de formulário
export const handleValidationError = (error: any) => {
  console.error('🔍 Validation Error:', error);

  if (error.response?.data?.message && Array.isArray(error.response.data.message)) {
    const validationErrors = error.response.data.message;

    // Mostrar cada erro de validação
    validationErrors.forEach((errorMsg: string) => {
      notifications.error(errorMsg, { duration: 5000 });
    });

    // Mostrar mensagem geral
    notifications.warning(
      `Encontrados ${validationErrors.length} problema(s) no formulário. Verifique os campos destacados.`,
      { duration: 6000 },
    );
  } else {
    const errorMessage = error.response?.data?.message || error.message;
    notifications.error(errorMessage || SYSTEM_MESSAGES.ERROR.VALIDATION_ERROR);
  }
};

// Função para mostrar sucesso de operações
export const handleSuccess = (message: string, customMessage?: string) => {
  notifications.success(customMessage || message);
};

// Função para mostrar loading durante operações
export const showLoading = (message: string = 'Carregando...') => {
  return notifications.loading(message);
};

// Função para esconder loading
export const hideLoading = (toastId: string) => {
  notifications.dismiss(toastId);
};

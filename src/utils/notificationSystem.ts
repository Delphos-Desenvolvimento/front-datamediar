import toast from 'react-hot-toast';

/**
 * Sistema centralizado de notificações para o Data Mediar
 * Padroniza todas as mensagens de erro, sucesso, aviso e informação
 */

export interface NotificationOptions {
  duration?: number;
  position?:
    | 'top-center'
    | 'top-right'
    | 'top-left'
    | 'bottom-center'
    | 'bottom-right'
    | 'bottom-left';
  showIcon?: boolean;
  customStyle?: React.CSSProperties;
}

export class NotificationSystem {
  private static instance: NotificationSystem;

  private constructor() {}

  public static getInstance(): NotificationSystem {
    if (!NotificationSystem.instance) {
      NotificationSystem.instance = new NotificationSystem();
    }
    return NotificationSystem.instance;
  }

  /**
   * Notificação de sucesso (verde)
   */
  success(message: string, options: NotificationOptions = {}) {
    const { duration = 4000, position = 'top-center', showIcon = true } = options;

    toast.success(message, {
      duration,
      position,
      icon: showIcon ? '✅' : undefined,
      style: {
        background: '#f0fdf4',
        color: '#166534',
        border: '1px solid #bbf7d0',
        borderRadius: '8px',
        padding: '12px 16px',
        fontSize: '14px',
        fontWeight: '500',
        ...options.customStyle,
      },
    });
  }

  /**
   * Notificação de erro (vermelho)
   */
  error(message: string, options: NotificationOptions = {}) {
    const { duration = 6000, position = 'top-center', showIcon = true } = options;

    toast.error(message, {
      duration,
      position,
      icon: showIcon ? '❌' : undefined,
      style: {
        background: '#fef2f2',
        color: '#dc2626',
        border: '1px solid #fecaca',
        borderRadius: '8px',
        padding: '12px 16px',
        fontSize: '14px',
        fontWeight: '500',
        ...options.customStyle,
      },
    });
  }

  /**
   * Notificação de aviso (amarelo)
   */
  warning(message: string, options: NotificationOptions = {}) {
    const { duration = 5000, position = 'top-center', showIcon = true } = options;

    toast(message, {
      duration,
      position,
      icon: showIcon ? '⚠️' : undefined,
      style: {
        background: '#fffbeb',
        color: '#d97706',
        border: '1px solid #fed7aa',
        borderRadius: '8px',
        padding: '12px 16px',
        fontSize: '14px',
        fontWeight: '500',
        ...options.customStyle,
      },
    });
  }

  /**
   * Notificação informativa (azul)
   */
  info(message: string, options: NotificationOptions = {}) {
    const { duration = 4000, position = 'top-center', showIcon = true } = options;

    toast(message, {
      duration,
      position,
      icon: showIcon ? 'ℹ️' : undefined,
      style: {
        background: '#eff6ff',
        color: '#2563eb',
        border: '1px solid #bfdbfe',
        borderRadius: '8px',
        padding: '12px 16px',
        fontSize: '14px',
        fontWeight: '500',
        ...options.customStyle,
      },
    });
  }

  /**
   * Notificação de carregamento
   */
  loading(message: string = 'Carregando...') {
    return toast.loading(message, {
      style: {
        background: '#f8fafc',
        color: '#475569',
        border: '1px solid #e2e8f0',
        borderRadius: '8px',
        padding: '12px 16px',
        fontSize: '14px',
        fontWeight: '500',
      },
    });
  }

  /**
   * Dismissar notificação específica
   */
  dismiss(toastId: string) {
    toast.dismiss(toastId);
  }

  /**
   * Dismissar todas as notificações
   */
  dismissAll() {
    toast.dismiss();
  }
}

// Instância singleton
export const notifications = NotificationSystem.getInstance();

// Mensagens padronizadas para o sistema
export const SYSTEM_MESSAGES = {
  // Sucessos
  SUCCESS: {
    CONFLICT_CREATED: 'Conflito criado com sucesso!',
    CONFLICT_UPDATED: 'Conflito atualizado com sucesso!',
    CONFLICT_DELETED: 'Conflito removido com sucesso!',
    DOCUMENT_UPLOADED: 'Documento enviado com sucesso!',
    DOCUMENT_DELETED: 'Documento removido com sucesso!',
    USER_CREATED: 'Usuário criado com sucesso!',
    USER_UPDATED: 'Usuário atualizado com sucesso!',
    USER_DELETED: 'Usuário removido com sucesso!',
    EMAIL_SENT: 'Email enviado com sucesso!',
    SESSION_CREATED: 'Sessão criada com sucesso!',
    SESSION_UPDATED: 'Sessão atualizada com sucesso!',
    PAYMENT_PROCESSED: 'Pagamento processado com sucesso!',
    PROFILE_UPDATED: 'Perfil atualizado com sucesso!',
    SETTINGS_SAVED: 'Configurações salvas com sucesso!',
    LEAD_CONVERTED: 'Lead convertido com sucesso!',
    FILE_UPLOADED: 'Arquivo enviado com sucesso!',
    DATA_EXPORTED: 'Dados exportados com sucesso!',
    BACKUP_CREATED: 'Backup criado com sucesso!',
  },

  // Erros
  ERROR: {
    NETWORK_ERROR: 'Erro de conexão. Verifique sua internet e tente novamente.',
    SERVER_ERROR: 'Erro interno do servidor. Tente novamente mais tarde.',
    UNAUTHORIZED: 'Sessão expirada. Faça login novamente.',
    FORBIDDEN: 'Você não tem permissão para realizar esta ação.',
    NOT_FOUND: 'Recurso não encontrado.',
    VALIDATION_ERROR: 'Dados inválidos. Verifique os campos destacados.',
    FILE_TOO_LARGE: 'Arquivo muito grande. Tamanho máximo: 5MB.',
    FILE_TYPE_INVALID: 'Tipo de arquivo não permitido.',
    EMAIL_INVALID: 'Email inválido.',
    PASSWORD_WEAK: 'Senha muito fraca. Use pelo menos 8 caracteres.',
    USER_EXISTS: 'Usuário já existe com este email.',
    CONFLICT_NOT_FOUND: 'Conflito não encontrado.',
    DOCUMENT_NOT_FOUND: 'Documento não encontrado.',
    SESSION_EXPIRED: 'Sessão expirada. Faça login novamente.',
    PAYMENT_FAILED: 'Falha no processamento do pagamento.',
    UPLOAD_FAILED: 'Falha no upload do arquivo.',
    EXPORT_FAILED: 'Falha na exportação dos dados.',
    BACKUP_FAILED: 'Falha na criação do backup.',
    UNKNOWN_ERROR: 'Erro desconhecido. Tente novamente.',
  },

  // Permissões específicas
  PERMISSIONS: {
    // Casos/Conflitos
    CASES_VIEW: 'Você não tem permissão para visualizar conflitos.',
    CASES_CREATE: 'Você não tem permissão para criar novos conflitos.',
    CASES_EDIT: 'Você não tem permissão para editar conflitos.',
    CASES_DELETE: 'Você não tem permissão para excluir conflitos.',
    CASES_VIEW_DETAILS: 'Você não tem permissão para visualizar detalhes dos conflitos.',
    CASES_MANAGE: 'Você não tem permissão para gerenciar conflitos.',
    CASES_CREATE_SESSIONS: 'Você não tem permissão para criar sessões.',
    CASES_MANAGE_SESSIONS: 'Você não tem permissão para gerenciar sessões.',
    CASES_RESOLVE: 'Você não tem permissão para resolver conflitos.',
    CASES_DOWNLOAD_DOCUMENTS: 'Você não tem permissão para baixar documentos.',

    // Leads
    LEADS_VIEW: 'Você não tem permissão para visualizar leads.',
    LEADS_CREATE: 'Você não tem permissão para criar leads.',
    LEADS_EDIT: 'Você não tem permissão para editar leads.',
    LEADS_DELETE: 'Você não tem permissão para excluir leads.',
    LEADS_CONVERT: 'Você não tem permissão para converter leads.',
    LEADS_EXPORT: 'Você não tem permissão para exportar leads.',
    LEADS_NOTIFY: 'Você não tem permissão para enviar notificações de leads.',

    // Usuários
    USERS_VIEW: 'Você não tem permissão para visualizar usuários.',
    USERS_CREATE: 'Você não tem permissão para criar usuários.',
    USERS_EDIT: 'Você não tem permissão para editar usuários.',
    USERS_DELETE: 'Você não tem permissão para excluir usuários.',

    // Emails
    EMAILS_SEND: 'Você não tem permissão para enviar emails.',
    EMAILS_SEND_TERM: 'Você não tem permissão para enviar termos.',
    EMAILS_SEND_CONTRACT: 'Você não tem permissão para enviar contratos.',
    EMAILS_SEND_AGREEMENT: 'Você não tem permissão para enviar acordos.',
    EMAILS_MANAGE_TEMPLATES: 'Você não tem permissão para gerenciar templates de email.',
    EMAILS_VIEW_HISTORY: 'Você não tem permissão para visualizar histórico de emails.',

    // Configurações
    SETTINGS_VIEW: 'Você não tem permissão para visualizar configurações.',
    SETTINGS_EDIT: 'Você não tem permissão para editar configurações.',
    SETTINGS_CREATE: 'Você não tem permissão para criar configurações.',
    SETTINGS_DELETE: 'Você não tem permissão para excluir configurações.',

    // Dashboard
    DASHBOARD_VIEW: 'Você não tem permissão para visualizar o dashboard.',

    // Perfil
    PROFILE_VIEW: 'Você não tem permissão para visualizar perfis.',
    PROFILE_MANAGE: 'Você não tem permissão para gerenciar perfis.',

    // Relatórios
    REPORTS_VIEW: 'Você não tem permissão para visualizar relatórios.',

    // Câmaras
    CHAMBERS_VIEW: 'Você não tem permissão para visualizar câmaras.',
    CHAMBERS_CREATE: 'Você não tem permissão para criar câmaras.',
    CHAMBERS_EDIT: 'Você não tem permissão para editar câmaras.',
    CHAMBERS_DELETE: 'Você não tem permissão para excluir câmaras.',

    // Mediador/Árbitro
    MEDIATOR_ARBITRATOR_VIEW: 'Você não tem permissão para visualizar mediadores/árbitros.',
    MEDIATOR_ARBITRATOR_MANAGE: 'Você não tem permissão para gerenciar mediadores/árbitros.',
    MEDIATOR_ARBITRATOR_ASSIGN: 'Você não tem permissão para atribuir mediadores/árbitros.',

    // Documentos
    DOCUMENTS_VIEW: 'Você não tem permissão para visualizar documentos.',
    DOCUMENTS_MANAGE: 'Você não tem permissão para gerenciar documentos.',

    // Logs
    LOGS_VIEW: 'Você não tem permissão para visualizar logs.',
    LOGS_MANAGE: 'Você não tem permissão para gerenciar logs.',
  },

  // Avisos
  WARNING: {
    UNSAVED_CHANGES: 'Você tem alterações não salvas. Deseja continuar?',
    DELETE_CONFIRMATION: 'Esta ação não pode ser desfeita. Tem certeza?',
    FILE_SIZE_LARGE: 'Arquivo grande detectado. O upload pode demorar.',
    SESSION_TIMEOUT: 'Sua sessão expirará em breve.',
    STORAGE_LOW: 'Espaço de armazenamento baixo.',
    BACKUP_OLD: 'Último backup há mais de 7 dias.',
    EMAIL_NOT_CONFIGURED: 'Email não configurado. Configure para enviar notificações.',
    PERMISSIONS_INSUFFICIENT: 'Permissões insuficientes para esta ação.',
    DATA_OUTDATED: 'Dados podem estar desatualizados. Atualize a página.',
  },

  // Informações
  INFO: {
    LOADING: 'Carregando dados...',
    SAVING: 'Salvando alterações...',
    UPLOADING: 'Enviando arquivo...',
    PROCESSING: 'Processando solicitação...',
    SYNCING: 'Sincronizando dados...',
    BACKUP_IN_PROGRESS: 'Backup em andamento...',
    EMAIL_QUEUED: 'Email adicionado à fila de envio.',
    SESSION_STARTED: 'Sessão iniciada.',
    SESSION_ENDED: 'Sessão finalizada.',
    PAYMENT_PENDING: 'Pagamento pendente de confirmação.',
    DATA_UPDATED: 'Dados atualizados.',
    NEW_VERSION_AVAILABLE: 'Nova versão disponível.',
    MAINTENANCE_SCHEDULED: 'Manutenção programada para hoje às 23h.',
  },
};

// Funções de conveniência
export const notify = {
  success: (message: string, options?: NotificationOptions) =>
    notifications.success(message, options),
  error: (message: string, options?: NotificationOptions) => notifications.error(message, options),
  warning: (message: string, options?: NotificationOptions) =>
    notifications.warning(message, options),
  info: (message: string, options?: NotificationOptions) => notifications.info(message, options),
  loading: (message?: string) => notifications.loading(message),
  dismiss: (toastId: string) => notifications.dismiss(toastId),
  dismissAll: () => notifications.dismissAll(),
};

// Função para obter mensagem específica de permissão
export const getPermissionMessage = (permission: string): string => {
  const permissionKey = permission.toUpperCase().replace(/\./g, '_');
  return (
    SYSTEM_MESSAGES.PERMISSIONS[permissionKey as keyof typeof SYSTEM_MESSAGES.PERMISSIONS] ||
    SYSTEM_MESSAGES.ERROR.FORBIDDEN
  );
};

// Função para mostrar erro de permissão específico
export const showPermissionError = (permission: string) => {
  const message = getPermissionMessage(permission);
  notifications.error(message, { duration: 6000 });
};

// Hook para usar o sistema de notificações
export const useNotificationSystem = () => {
  return {
    notifications,
    notify,
    SYSTEM_MESSAGES,
    getPermissionMessage,
    showPermissionError,
  };
};

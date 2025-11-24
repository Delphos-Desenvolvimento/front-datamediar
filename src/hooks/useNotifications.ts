import { useNotificationSystem } from '@/utils/notificationSystem';

/**
 * Hook para gerenciar notificações do sistema
 * Agora usa o sistema centralizado de notificações
 *
 * Exemplo de uso:
 * const { success, error, warning, info } = useNotifications();
 *
 * // Notificações de sucesso (verde)
 * success('Usuário criado com sucesso!');
 *
 * // Notificações de erro (vermelho)
 * error('Erro ao salvar dados');
 *
 * // Notificações de aviso (amarelo)
 * warning('Ação requer atenção');
 *
 * // Notificações informativas (azul)
 * info('Processo iniciado');
 */
export const useNotifications = () => {
  const { notify, SYSTEM_MESSAGES, getPermissionMessage, showPermissionError } =
    useNotificationSystem();

  return {
    success: notify.success,
    error: notify.error,
    warning: notify.warning,
    info: notify.info,
    loading: notify.loading,
    dismiss: notify.dismiss,
    dismissAll: notify.dismissAll,
    SYSTEM_MESSAGES,
    getPermissionMessage,
    showPermissionError,
  };
};

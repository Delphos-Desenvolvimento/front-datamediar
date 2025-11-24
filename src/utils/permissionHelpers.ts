import { PERMISSIONS } from './permissions';
import { showPermissionError } from './notificationSystem';

/**
 * Funções auxiliares para verificar permissões e mostrar erros específicos
 */

/**
 * Verifica se o usuário tem permissão e mostra erro específico se não tiver
 * @param hasPermission - Função para verificar permissão
 * @param permission - Permissão a ser verificada
 * @param action - Ação que será executada se tiver permissão
 * @returns true se tiver permissão, false caso contrário
 */
export const checkPermissionAndExecute = (
  hasPermission: (permission: string) => boolean,
  permission: string,
  action: () => void,
): boolean => {
  if (hasPermission(permission)) {
    action();
    return true;
  } else {
    showPermissionError(permission);
    return false;
  }
};

/**
 * Verifica permissão para visualizar conflitos
 */
export const checkViewConflictsPermission = (
  hasPermission: (permission: string) => boolean,
  action: () => void,
): boolean => {
  return checkPermissionAndExecute(hasPermission, PERMISSIONS.CASES_VIEW, action);
};

/**
 * Verifica permissão para criar conflitos
 */
export const checkCreateConflictPermission = (
  hasPermission: (permission: string) => boolean,
  action: () => void,
): boolean => {
  return checkPermissionAndExecute(hasPermission, PERMISSIONS.CASES_CREATE, action);
};

/**
 * Verifica permissão para editar conflitos
 */
export const checkEditConflictPermission = (
  hasPermission: (permission: string) => boolean,
  action: () => void,
): boolean => {
  return checkPermissionAndExecute(hasPermission, PERMISSIONS.CASES_EDIT, action);
};

/**
 * Verifica permissão para excluir conflitos
 */
export const checkDeleteConflictPermission = (
  hasPermission: (permission: string) => boolean,
  action: () => void,
): boolean => {
  return checkPermissionAndExecute(hasPermission, PERMISSIONS.CASES_DELETE, action);
};

/**
 * Verifica permissão para visualizar detalhes dos conflitos
 */
export const checkViewConflictDetailsPermission = (
  hasPermission: (permission: string) => boolean,
  action: () => void,
): boolean => {
  return checkPermissionAndExecute(hasPermission, PERMISSIONS.CASES_VIEW_DETAILS, action);
};

/**
 * Verifica permissão para enviar emails
 */
export const checkSendEmailPermission = (
  hasPermission: (permission: string) => boolean,
  emailType: 'term' | 'contract' | 'agreement',
  action: () => void,
): boolean => {
  let permission: string;
  switch (emailType) {
    case 'term':
      permission = PERMISSIONS.EMAILS_SEND_TERM;
      break;
    case 'contract':
      permission = PERMISSIONS.EMAILS_SEND_CONTRACT;
      break;
    case 'agreement':
      permission = PERMISSIONS.EMAILS_SEND_AGREEMENT;
      break;
    default:
      permission = PERMISSIONS.EMAILS_SEND;
  }
  return checkPermissionAndExecute(hasPermission, permission, action);
};

/**
 * Verifica permissão para gerenciar usuários
 */
export const checkManageUsersPermission = (
  hasPermission: (permission: string) => boolean,
  action: 'view' | 'create' | 'edit' | 'delete',
  callback: () => void,
): boolean => {
  let permission: string;
  switch (action) {
    case 'view':
      permission = PERMISSIONS.USERS_VIEW;
      break;
    case 'create':
      permission = PERMISSIONS.USERS_CREATE;
      break;
    case 'edit':
      permission = PERMISSIONS.USERS_EDIT;
      break;
    case 'delete':
      permission = PERMISSIONS.USERS_DELETE;
      break;
    default:
      permission = PERMISSIONS.USERS_VIEW;
  }
  return checkPermissionAndExecute(hasPermission, permission, callback);
};

/**
 * Verifica permissão para gerenciar leads
 */
export const checkManageLeadsPermission = (
  hasPermission: (permission: string) => boolean,
  action: 'view' | 'create' | 'edit' | 'delete' | 'convert' | 'export',
  callback: () => void,
): boolean => {
  let permission: string;
  switch (action) {
    case 'view':
      permission = PERMISSIONS.LEADS_VIEW;
      break;
    case 'create':
      permission = PERMISSIONS.LEADS_CREATE;
      break;
    case 'edit':
      permission = PERMISSIONS.LEADS_EDIT;
      break;
    case 'delete':
      permission = PERMISSIONS.LEADS_DELETE;
      break;
    case 'convert':
      permission = PERMISSIONS.LEADS_CONVERT;
      break;
    case 'export':
      permission = PERMISSIONS.LEADS_EXPORT;
      break;
    default:
      permission = PERMISSIONS.LEADS_VIEW;
  }
  return checkPermissionAndExecute(hasPermission, permission, callback);
};

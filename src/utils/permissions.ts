/**
 * Sistema de Permissões do Datamediar
 *
 * Este arquivo documenta todas as permissões disponíveis no sistema
 * e como elas são utilizadas para controlar o acesso às funcionalidades.
 */

export const PERMISSIONS = {
  // Dashboard
  DASHBOARD_VIEW: 'dashboard.view',

  // Leads
  LEADS_VIEW: 'leads.view',
  LEADS_CREATE: 'leads.create',
  LEADS_EDIT: 'leads.edit',
  LEADS_DELETE: 'leads.delete',
  LEADS_EXPORT: 'leads.export',
  LEADS_CONTRACT: 'leads.contract',
  LEADS_NOTIFY: 'leads.notify',
  LEADS_CONVERT: 'leads.convert',

  // Clientes
  CLIENTS_VIEW: 'clients.view',
  CLIENTS_MANAGE: 'clients.manage',

  // Usuários
  USERS_VIEW: 'users.view',
  USERS_CREATE: 'users.create',
  USERS_EDIT: 'users.edit',
  USERS_DELETE: 'users.delete',

  // Configurações
  SETTINGS_VIEW: 'settings.view',
  SETTINGS_CREATE: 'settings.create',
  SETTINGS_EDIT: 'settings.edit',
  SETTINGS_DELETE: 'settings.delete',

  // Emails
  EMAILS_VIEW: 'emails.view',
  EMAILS_SEND: 'emails.send',
  EMAILS_MANAGE_TEMPLATES: 'emails.manage_templates',
  EMAILS_VIEW_HISTORY: 'emails.view_history',
  EMAILS_MANAGE_SETTINGS: 'emails.manage_settings',
  CHAMBER_EMAILS_MANAGE: 'chamber_emails.manage',

  // Emails específicos por tipo
  EMAILS_SEND_TERM: 'emails.send_term',
  EMAILS_SEND_CONTRACT: 'emails.send_contract',
  EMAILS_SEND_AGREEMENT: 'emails.send_agreement',

  // Casos
  CASES_VIEW: 'cases.view',
  CASES_MANAGE: 'cases.manage',
  CASES_CREATE: 'cases.create',
  CASES_EDIT: 'cases.edit',
  CASES_DELETE: 'cases.delete',
  CASES_DOWNLOAD_DOCUMENTS: 'cases.download_documents',
  CASES_VIEW_DETAILS: 'cases.view_details',
  CASES_CREATE_SESSIONS: 'cases.create_sessions',
  CASES_RESOLVE: 'cases.resolve',
  CASES_MANAGE_SESSIONS: 'cases.manage_sessions',
  CASES_EDIT_COMPLETED_SESSIONS: 'cases.edit_completed_sessions',

  // Perfil
  PROFILE_VIEW: 'profile.view',
  PROFILE_MANAGE: 'profile.manage',

  // Mediações
  MEDIATIONS_VIEW: 'mediations.view',
  MEDIATIONS_MANAGE: 'mediations.manage',

  // Relatórios
  REPORTS_VIEW: 'reports.view',

  // Agenda
  SCHEDULE_VIEW: 'schedule.view',
  SCHEDULE_MANAGE: 'schedule.manage',

  // Documentos
  DOCUMENTS_VIEW: 'documents.view',
  DOCUMENTS_MANAGE: 'documents.manage',

  // Arbitragens
  ARBITRATIONS_VIEW: 'arbitrations.view',
  ARBITRATIONS_MANAGE: 'arbitrations.manage',

  // Empresas
  COMPANIES_VIEW: 'companies.view',
  COMPANIES_MANAGE: 'companies.manage',

  // Logs
  LOGS_VIEW: 'logs.view',
  LOGS_MANAGE: 'logs.manage',

  // Câmaras
  CHAMBERS_VIEW: 'chambers.view',
  CHAMBERS_CREATE: 'chambers.create',
  CHAMBERS_EDIT: 'chambers.edit',
  CHAMBERS_DELETE: 'chambers.delete',

  // Mediador/Árbitro
  MEDIATOR_ARBITRATOR_VIEW: 'mediator_arbitrator.view',
  MEDIATOR_ARBITRATOR_MANAGE: 'mediator_arbitrator.manage',
  MEDIATOR_ARBITRATOR_CREATE: 'mediator_arbitrator.create',
  MEDIATOR_ARBITRATOR_EDIT: 'mediator_arbitrator.edit',
  MEDIATOR_ARBITRATOR_DELETE: 'mediator_arbitrator.delete',
  MEDIATOR_ARBITRATOR_ASSIGN: 'mediator_arbitrator.assign',
  MEDIATOR_ARBITRATOR_SESSIONS: 'mediator_arbitrator.sessions',
  MEDIATOR_ARBITRATOR_REPORTS: 'mediator_arbitrator.reports',

  // Arquivados
  ARCHIVED_VIEW: 'archived.view',
  ARCHIVED_MANAGE: 'archived.manage',
  ARCHIVED_RESTORE: 'archived.restore',
  ARCHIVED_DELETE: 'archived.delete',
} as const;

/**
 * Mapeamento de permissões por funcionalidade
 */
export const PERMISSION_GROUPS = {
  DASHBOARD: [PERMISSIONS.DASHBOARD_VIEW],
  LEADS: [
    PERMISSIONS.LEADS_VIEW,
    PERMISSIONS.LEADS_CREATE,
    PERMISSIONS.LEADS_EDIT,
    PERMISSIONS.LEADS_DELETE,
    PERMISSIONS.LEADS_EXPORT,
    PERMISSIONS.LEADS_CONTRACT,
    PERMISSIONS.LEADS_NOTIFY,
    PERMISSIONS.LEADS_CONVERT,
  ],
  CLIENTS: [PERMISSIONS.CLIENTS_VIEW, PERMISSIONS.CLIENTS_MANAGE],
  USERS: [
    PERMISSIONS.USERS_VIEW,
    PERMISSIONS.USERS_CREATE,
    PERMISSIONS.USERS_EDIT,
    PERMISSIONS.USERS_DELETE,
  ],
  SETTINGS: [
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_CREATE,
    PERMISSIONS.SETTINGS_EDIT,
    PERMISSIONS.SETTINGS_DELETE,
  ],
  EMAILS: [
    PERMISSIONS.EMAILS_VIEW,
    PERMISSIONS.EMAILS_SEND,
    PERMISSIONS.EMAILS_MANAGE_TEMPLATES,
    PERMISSIONS.EMAILS_VIEW_HISTORY,
    PERMISSIONS.EMAILS_MANAGE_SETTINGS,
    PERMISSIONS.CHAMBER_EMAILS_MANAGE,
    PERMISSIONS.EMAILS_SEND_TERM,
    PERMISSIONS.EMAILS_SEND_CONTRACT,
    PERMISSIONS.EMAILS_SEND_AGREEMENT,
  ],
  CASES: [
    PERMISSIONS.CASES_VIEW,
    PERMISSIONS.CASES_MANAGE,
    PERMISSIONS.CASES_CREATE,
    PERMISSIONS.CASES_EDIT,
    PERMISSIONS.CASES_DELETE,
    PERMISSIONS.CASES_DOWNLOAD_DOCUMENTS,
    PERMISSIONS.CASES_VIEW_DETAILS,
    PERMISSIONS.CASES_CREATE_SESSIONS,
    PERMISSIONS.CASES_RESOLVE,
    PERMISSIONS.CASES_MANAGE_SESSIONS,
    PERMISSIONS.CASES_EDIT_COMPLETED_SESSIONS,
  ],
  PROFILE: [PERMISSIONS.PROFILE_VIEW, PERMISSIONS.PROFILE_MANAGE],
  MEDIATIONS: [PERMISSIONS.MEDIATIONS_VIEW, PERMISSIONS.MEDIATIONS_MANAGE],
  REPORTS: [PERMISSIONS.REPORTS_VIEW],
  SCHEDULE: [PERMISSIONS.SCHEDULE_VIEW, PERMISSIONS.SCHEDULE_MANAGE],
  DOCUMENTS: [PERMISSIONS.DOCUMENTS_VIEW, PERMISSIONS.DOCUMENTS_MANAGE],
  ARBITRATIONS: [PERMISSIONS.ARBITRATIONS_VIEW, PERMISSIONS.ARBITRATIONS_MANAGE],
  COMPANIES: [PERMISSIONS.COMPANIES_VIEW, PERMISSIONS.COMPANIES_MANAGE],
  LOGS: [PERMISSIONS.LOGS_VIEW, PERMISSIONS.LOGS_MANAGE],
  CHAMBERS: [
    PERMISSIONS.CHAMBERS_VIEW,
    PERMISSIONS.CHAMBERS_CREATE,
    PERMISSIONS.CHAMBERS_EDIT,
    PERMISSIONS.CHAMBERS_DELETE,
  ],
  MEDIATOR_ARBITRATOR: [
    PERMISSIONS.MEDIATOR_ARBITRATOR_VIEW,
    PERMISSIONS.MEDIATOR_ARBITRATOR_MANAGE,
    PERMISSIONS.MEDIATOR_ARBITRATOR_CREATE,
    PERMISSIONS.MEDIATOR_ARBITRATOR_EDIT,
    PERMISSIONS.MEDIATOR_ARBITRATOR_DELETE,
    PERMISSIONS.MEDIATOR_ARBITRATOR_ASSIGN,
    PERMISSIONS.MEDIATOR_ARBITRATOR_SESSIONS,
    PERMISSIONS.MEDIATOR_ARBITRATOR_REPORTS,
  ],
  ARCHIVED: [
    PERMISSIONS.ARCHIVED_VIEW,
    PERMISSIONS.ARCHIVED_MANAGE,
    PERMISSIONS.ARCHIVED_RESTORE,
    PERMISSIONS.ARCHIVED_DELETE,
  ],
} as const;

/**
 * Permissões padrão por role (para referência)
 *
 * MASTER: Todas as permissões
 * ADMIN: dashboard.view, leads.*, clients.*, users.*, settings.*, emails.*
 * CLAIMANT: cases.*, profile.*
 * RESPONDENT: dashboard.view, cases.*, profile.*
 * MEDIATOR: dashboard.view, mediations.*, reports.view, profile.*, emails.send, mediator_arbitrator.*
 * SECRETARY: dashboard.view, schedule.*, documents.*, profile.*, emails.send
 * ARBITRATOR: dashboard.view, arbitrations.*, reports.view, profile.*, emails.send, mediator_arbitrator.*
 * CLIENT: dashboard.view, cases.*, companies.*, profile.*
 * USER: dashboard.view, profile.*
 */

import { User } from '@/hooks/useAuthStore';

/**
 * Obtém o role prioritário do usuário.
 * Prioriza conflict_role sobre role do usuário.
 */
export function getPriorityRole(user: User | null): string {
  if (!user) return '';
  
  // Se tem conflict_role, usar ele (prioridade)
  if (user.conflict_role) {
    return user.conflict_role;
  }
  
  // Caso contrário, usar o role do usuário
  return user.role;
}

/**
 * Verifica se o usuário tem um role específico (considerando prioridade)
 */
export function hasRole(user: User | null, role: string): boolean {
  return getPriorityRole(user) === role;
}

/**
 * Verifica se o usuário tem algum dos roles especificados (considerando prioridade)
 */
export function hasAnyRole(user: User | null, roles: string[]): boolean {
  const priorityRole = getPriorityRole(user);
  return roles.includes(priorityRole);
}

/**
 * Obtém o label do role para exibição
 */
export function getRoleLabel(role: string): string {
  switch (role) {
    case 'MASTER':
      return 'Master Administrator';
    case 'ADMIN':
      return 'Administrador';
    case 'CLAIMANT':
      return 'Requerente';
    case 'RESPONDENT':
      return 'Requerido';
    case 'MEDIATOR':
      return 'Mediador';
    case 'ARBITRATOR':
      return 'Árbitro';
    case 'SECRETARY':
      return 'Secretário';
    case 'APPLICANT':
      return 'Solicitante';
    case 'CLIENT':
      return 'Cliente';
    case 'USER':
      return 'Usuário';
    default:
      return role;
  }
}

/**
 * Verifica se o usuário pode acessar rotas administrativas
 */
export function canAccessAdmin(user: User | null): boolean {
  const priorityRole = getPriorityRole(user);
  return ['MASTER', 'ADMIN', 'MEDIATOR', 'ARBITRATOR'].includes(priorityRole);
}

/**
 * Verifica se o usuário pode acessar rotas de conflitos
 */
export function canAccessConflicts(user: User | null): boolean {
  const priorityRole = getPriorityRole(user);
  return ['CLAIMANT', 'RESPONDENT', 'ADMIN'].includes(priorityRole);
} 
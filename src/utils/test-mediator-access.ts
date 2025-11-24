// Script para testar acesso do MEDIATOR no frontend
import { getPriorityRole, hasAnyRole } from './roleUtils';

// Simular dados do usuário MEDIATOR
const mockMediatorUser = {
  id: 'e5635197-c47e-4317-b4da-5c501703ad56',
  email: 'jjoao@gmil.co',
  role: 'MEDIATOR' as const,
  conflict_role: undefined,
  conflict_id: undefined,
  is_active: true,
};

// Simular dados do usuário MEDIATOR com conflict_role
const mockMediatorWithConflict = {
  id: 'e5635197-c47e-4317-b4da-5c501703ad56',
  email: 'jjoao@gmil.co',
  role: 'MEDIATOR' as const,
  conflict_role: 'RESPONDENT',
  conflict_id: 'some-conflict-id',
  is_active: true,
};

console.log('🧪 Testando acesso do MEDIATOR no frontend...');

// Teste 1: MEDIATOR sem conflito
console.log('\n📋 Teste 1: MEDIATOR sem conflito');
console.log('User:', mockMediatorUser);
console.log('Priority Role:', getPriorityRole(mockMediatorUser));
console.log('Has MEDIATOR role:', hasAnyRole(mockMediatorUser, ['MEDIATOR']));
console.log('Has ARBITRATOR role:', hasAnyRole(mockMediatorUser, ['ARBITRATOR']));
console.log('Has MASTER role:', hasAnyRole(mockMediatorUser, ['MASTER']));
console.log('Has ADMIN role:', hasAnyRole(mockMediatorUser, ['ADMIN']));

// Teste 2: MEDIATOR com conflict_role
console.log('\n📋 Teste 2: MEDIATOR com conflict_role');
console.log('User:', mockMediatorWithConflict);
console.log('Priority Role:', getPriorityRole(mockMediatorWithConflict));
console.log('Has MEDIATOR role:', hasAnyRole(mockMediatorWithConflict, ['MEDIATOR']));
console.log('Has RESPONDENT role:', hasAnyRole(mockMediatorWithConflict, ['RESPONDENT']));

// Teste 3: Verificar rotas acessíveis
console.log('\n🛣️ Teste 3: Verificar rotas acessíveis');

const routes = [
  { path: '/admin/dashboard', allowedRoles: ['MASTER', 'ADMIN', 'MEDIATOR', 'ARBITRATOR'] },
  { path: '/mediator-arbitrator', allowedRoles: ['MEDIATOR', 'ARBITRATOR', 'MASTER', 'ADMIN'] },
  { path: '/reports', allowedRoles: ['MEDIATOR', 'ARBITRATOR', 'MASTER'] },
  {
    path: '/perfil',
    allowedRoles: [
      'MASTER',
      'ADMIN',
      'CLAIMANT',
      'APPLICANT',
      'ARBITRATOR',
      'MEDIATOR',
      'RESPONDENT',
    ],
  },
  { path: '/my-cases', allowedRoles: ['RESPONDENT', 'CLAIMANT', 'ADMIN'] },
];

routes.forEach(route => {
  const canAccess = hasAnyRole(mockMediatorUser, route.allowedRoles);
  console.log(`${route.path}: ${canAccess ? '✅' : '❌'} (${route.allowedRoles.join(', ')})`);
});

// Teste 4: Verificar itens do sidebar
console.log('\n📋 Teste 4: Verificar itens do sidebar');

const sidebarItems = [
  { label: 'Dashboard', permissions: ['dashboard.view'] },
  {
    label: 'Mediador/Árbitro',
    permissions: ['mediator_arbitrator.view', 'mediator_arbitrator.manage'],
  },
  { label: 'Relatórios', permissions: ['reports.view'] },
  { label: 'Perfil', permissions: ['profile.view', 'profile.manage'] },
];

sidebarItems.forEach(item => {
  console.log(`${item.label}: ${item.permissions.join(', ')}`);
});

console.log('\n✅ Teste concluído!');

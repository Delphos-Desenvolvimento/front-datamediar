# AdminDashboard - Dashboard Administrativo com Dados por Câmara

## Visão Geral

O componente `AdminDashboard` foi modificado para exibir dados separados por câmara, permitindo uma visualização detalhada das estatísticas de cada câmara individualmente.

## Funcionalidades

### 1. Estatísticas Gerais
- Total de leads e clientes (com filtro por câmara opcional)
- Gráfico de leads por status e tipo de conflito

### 2. Estatísticas por Câmara (Nova Funcionalidade)
- Cards individuais para cada câmara
- Estatísticas detalhadas por câmara:
  - Número de leads, clientes e conflitos
  - Taxa de conversão
  - Valores totais e médios das causas
  - Gráficos de pizza para leads e conflitos por status

## Props do Componente

```typescript
interface AdminDashboardProps {
  chamberId?: string;                    // ID da câmara específica para filtrar
  showChamberFilter?: boolean;           // Mostrar seletor de câmara
  allowAllChambers?: boolean;            // Permitir visualização de todas as câmaras
  title?: string;                        // Título do dashboard
  filterByUser?: boolean;                // Filtrar por usuário específico
  showIndividualChambers?: boolean;      // Mostrar estatísticas individuais por câmara
}
```

## Exemplos de Uso

### 1. Dashboard Geral (Todas as Câmaras)
```tsx
<AdminDashboard 
  showIndividualChambers={true}
  title="Dashboard Administrativo Geral"
/>
```

### 2. Dashboard de Câmara Específica
```tsx
<AdminDashboard 
  chamberId="chamber-id-123"
  title="Dashboard da Câmara XYZ"
  showIndividualChambers={false}
/>
```

### 3. Dashboard com Filtro de Câmara
```tsx
<AdminDashboard 
  showChamberFilter={true}
  allowAllChambers={true}
  showIndividualChambers={true}
  title="Dashboard com Filtro"
/>
```

## Estrutura dos Dados

### Interface ChamberStats
```typescript
interface ChamberStats {
  id: string;
  name: string;
  description?: string;
  leadsCount: number;
  clientsCount: number;
  conflictsCount: number;
  leadsByStatus: { 
    PENDING: number; 
    CONFIRMED: number; 
    DISCARDED: number 
  };
  conflictsByStatus: { 
    UNDER_ANALYSIS: number; 
    RESOLVED: number; 
    PENDING: number 
  };
  totalCauseValue: number;
  averageCauseValue: number;
  conversionRate: number;
}
```

## Endpoints Utilizados

O componente faz chamadas para os seguintes endpoints:

1. **Câmaras**: `GET /chambers`
2. **Leads**: `GET /leads?chamber_id={id}`
3. **Estatísticas de Leads**: `GET /leads/dashboard/stats?chamber_id={id}`
4. **Usuários**: `GET /users/filter?role=CLIENT&chamber_id={id}`
5. **Conflitos**: `GET /conflicts?chamber_id={id}`

## Componentes Internos

### StatCard
Card simples para exibir estatísticas básicas (leads, clientes).

### ChamberStatsCard
Card detalhado para cada câmara com:
- Informações da câmara
- Estatísticas principais
- Valores das causas
- Gráficos de pizza para leads e conflitos

## Estados do Componente

- `leadsCount`: Total de leads
- `clientsCount`: Total de clientes
- `leadsByStatus`: Contagem de leads por status
- `chambers`: Lista de câmaras
- `selectedChamberId`: ID da câmara selecionada
- `chambersStats`: Estatísticas detalhadas por câmara
- `loading`: Estado de carregamento
- `stackedData`: Dados para o gráfico empilhado

## Funcionalidades de Carregamento

- **Loading State**: Indicador visual durante o carregamento das estatísticas
- **Error Handling**: Tratamento de erros para falhas nas requisições
- **Fallback**: Valores padrão quando os dados não estão disponíveis

## Responsividade

O componente é totalmente responsivo:
- Grid adaptativo para os cards de câmaras
- Gráficos responsivos
- Layout flexível para diferentes tamanhos de tela

## Melhorias Implementadas

1. **Separação por Câmara**: Dados organizados individualmente por câmara
2. **Visualização Detalhada**: Cards com estatísticas completas
3. **Gráficos Informativos**: Gráficos de pizza para status
4. **Filtros Flexíveis**: Múltiplas opções de filtro
5. **Performance**: Carregamento assíncrono e otimizado
6. **UX Melhorada**: Loading states e tratamento de erros

## Configuração

Para usar o componente, certifique-se de que:

1. Os endpoints do backend estão funcionando
2. As variáveis de ambiente estão configuradas (`VITE_API_URL`)
3. O usuário tem permissões adequadas para acessar os dados
4. As câmaras estão cadastradas no sistema

## Troubleshooting

### Problemas Comuns

1. **Dados não carregam**: Verificar se os endpoints estão funcionando
2. **Erro de permissão**: Verificar se o usuário tem role adequado
3. **Câmaras não aparecem**: Verificar se existem câmaras cadastradas
4. **Gráficos não renderizam**: Verificar se há dados válidos

### Logs de Debug

O componente inclui logs detalhados para debug:
- `🔍 AdminDashboard - Component rendering`
- `🔍 AdminDashboard - Buscando leads:`
- `🔍 AdminDashboard - Initial state:`

## Próximas Melhorias

1. **Exportação de Dados**: Funcionalidade para exportar relatórios
2. **Filtros Avançados**: Filtros por período, tipo de conflito, etc.
3. **Comparação entre Câmaras**: Gráficos comparativos
4. **Notificações**: Alertas para métricas importantes
5. **Personalização**: Temas e layouts customizáveis 
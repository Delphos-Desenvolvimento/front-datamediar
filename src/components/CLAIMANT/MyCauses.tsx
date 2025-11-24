import ConflictsList from '../shared/ConflictsList';

/**
 * Este componente foi refatorado para usar o componente reutilizável ConflictsList
 * A interface Conflict e todas as funções de processamento foram movidas para o componente ConflictsList
 */
export default function MyCauses() {
  return (
    <ConflictsList
      title="Meus Conflitos"
      showAddButton={true}
      filterByUser={true}
      emptyStateMessage="Nenhum conflito encontrado. Clique em 'Adicionar Conflito' para começar."
      className="p-4"
    />
  );
}

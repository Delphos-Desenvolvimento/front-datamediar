import { useState, useMemo } from 'react';

export interface UsePaginationProps {
  totalItems: number;
  initialPage?: number;
  initialItemsPerPage?: number;
  itemsPerPageOptions?: number[];
}

export interface UsePaginationReturn {
  // Estado da paginação
  currentPage: number;
  itemsPerPage: number;
  totalPages: number;

  // Handlers
  setPage: (page: number) => void;
  setItemsPerPage: (itemsPerPage: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  goToFirstPage: () => void;
  goToLastPage: () => void;

  // Informações calculadas
  startIndex: number;
  endIndex: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;

  // Props para o componente Pagination
  paginationProps: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (itemsPerPage: number) => void;
  };
}

export function usePagination({
  totalItems,
  initialPage = 1,
  initialItemsPerPage = 5,
  itemsPerPageOptions = [5, 10, 25, 50, 100],
}: UsePaginationProps): UsePaginationReturn {
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [itemsPerPage, setItemsPerPage] = useState(initialItemsPerPage);

  // Calcular total de páginas
  const totalPages = useMemo(() => {
    return Math.ceil(totalItems / itemsPerPage);
  }, [totalItems, itemsPerPage]);

  // Calcular índices de início e fim
  const startIndex = useMemo(() => {
    return (currentPage - 1) * itemsPerPage;
  }, [currentPage, itemsPerPage]);

  const endIndex = useMemo(() => {
    return Math.min(currentPage * itemsPerPage, totalItems);
  }, [currentPage, itemsPerPage, totalItems]);

  // Verificar se há páginas anterior/próxima
  const hasPreviousPage = currentPage > 1;
  const hasNextPage = currentPage < totalPages;

  // Handlers
  const setPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const setItemsPerPageHandler = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    // Resetar para primeira página quando mudar items por página
    setCurrentPage(1);
  };

  const nextPage = () => {
    if (hasNextPage) {
      setCurrentPage(currentPage + 1);
    }
  };

  const previousPage = () => {
    if (hasPreviousPage) {
      setCurrentPage(currentPage - 1);
    }
  };

  const goToFirstPage = () => {
    setCurrentPage(1);
  };

  const goToLastPage = () => {
    setCurrentPage(totalPages);
  };

  // Props para o componente Pagination
  const paginationProps = {
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    onPageChange: setPage,
    onItemsPerPageChange: setItemsPerPageHandler,
  };

  return {
    currentPage,
    itemsPerPage,
    totalPages,
    setPage,
    setItemsPerPage: setItemsPerPageHandler,
    nextPage,
    previousPage,
    goToFirstPage,
    goToLastPage,
    startIndex,
    endIndex,
    hasNextPage,
    hasPreviousPage,
    paginationProps,
  };
}

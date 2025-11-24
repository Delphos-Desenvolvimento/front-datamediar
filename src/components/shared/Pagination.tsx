import React from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (itemsPerPage: number) => void;
  itemsPerPageOptions?: number[];
  isLoading?: boolean;
}

const DEFAULT_ITEMS_PER_PAGE_OPTIONS = [5, 10, 25, 50, 100];

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  itemsPerPageOptions = DEFAULT_ITEMS_PER_PAGE_OPTIONS,
  isLoading = false,
}) => {
  console.log('🔍 Pagination - Props recebidos:', {
    currentPage,
    totalPages,
    totalItems,
    itemsPerPage,
    isLoading,
    itemsPerPageOptions,
  });
  // Calcular range de itens sendo exibidos
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  // Funções de navegação
  const goToFirstPage = () => {
    console.log('🔄 Pagination - goToFirstPage chamado');
    onPageChange(1);
  };
  const goToPreviousPage = () => {
    console.log('🔄 Pagination - goToPreviousPage chamado', {
      currentPage,
      newPage: currentPage - 1,
    });
    onPageChange(currentPage - 1);
  };
  const goToNextPage = () => {
    console.log('🔄 Pagination - goToNextPage chamado', { currentPage, newPage: currentPage + 1 });
    onPageChange(currentPage + 1);
  };
  const goToLastPage = () => {
    console.log('🔄 Pagination - goToLastPage chamado', { totalPages });
    onPageChange(totalPages);
  };

  // Gerar array de páginas para exibir
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      // Se há poucas páginas, mostrar todas
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Lógica para mostrar páginas com ellipsis
      if (currentPage <= 3) {
        // Páginas iniciais
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        // Páginas finais
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // Páginas do meio
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  // Se não há dados, não mostrar paginação
  if (totalPages === 0) {
    return null;
  }

  return (
    <div
      className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-3 bg-white border-t border-gray-200 mb-20"
      style={{ pointerEvents: 'auto' }}
    >
      {/* Informações dos itens */}
      <div className="flex items-center text-sm text-gray-700">
        <span>
          Mostrando <span className="font-medium">{startItem}</span> até{' '}
          <span className="font-medium">{endItem}</span> de{' '}
          <span className="font-medium">{totalItems}</span> resultados
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Seletor de itens por página */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-700">Itens por página:</span>
          <Select
            value={itemsPerPage.toString()}
            onValueChange={value => {
              console.log('🔄 Pagination - onValueChange chamado:', {
                value,
                parsed: parseInt(value),
              });
              onItemsPerPageChange(parseInt(value));
            }}
            disabled={isLoading}
            style={{ pointerEvents: 'auto' }}
          >
            <SelectTrigger className="w-20 h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {itemsPerPageOptions.map(option => (
                <SelectItem key={option} value={option.toString()}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Navegação de páginas */}
        <div className="flex items-center gap-1">
          {/* Primeira página */}
          <Button
            variant="outline"
            size="sm"
            onClick={goToFirstPage}
            disabled={currentPage === 1 || isLoading}
            className="h-8 w-8 p-0"
            style={{ pointerEvents: 'auto' }}
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>

          {/* Página anterior */}
          <Button
            variant="outline"
            size="sm"
            onClick={goToPreviousPage}
            disabled={currentPage === 1 || isLoading}
            className="h-8 w-8 p-0"
            style={{ pointerEvents: 'auto' }}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {/* Números das páginas */}
          <div className="flex items-center gap-1">
            {getPageNumbers().map((page, index) => (
              <React.Fragment key={index}>
                {page === '...' ? (
                  <span className="px-2 py-1 text-sm text-gray-500">...</span>
                ) : (
                  <Button
                    variant={currentPage === page ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => {
                      console.log('🔄 Pagination - Page button clicked:', { page, currentPage });
                      onPageChange(page as number);
                    }}
                    disabled={isLoading}
                    className="h-8 w-8 p-0"
                    style={{ pointerEvents: 'auto' }}
                  >
                    {page}
                  </Button>
                )}
              </React.Fragment>
            ))}
          </div>

          {/* Próxima página */}
          <Button
            variant="outline"
            size="sm"
            onClick={goToNextPage}
            disabled={currentPage === totalPages || isLoading}
            className="h-8 w-8 p-0"
            style={{ pointerEvents: 'auto' }}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          {/* Última página */}
          <Button
            variant="outline"
            size="sm"
            onClick={goToLastPage}
            disabled={currentPage === totalPages || isLoading}
            className="h-8 w-8 p-0"
            style={{ pointerEvents: 'auto' }}
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Pagination;

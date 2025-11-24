import React, { useState, useCallback } from 'react';
import {
  Upload,
  Search,
  Filter,
  Grid,
  List,
  X,
  FileText,
  File,
  Download,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export interface Document {
  id: string;
  name: string;
  type: 'PDF' | 'DOCUMENT' | 'IMAGE' | 'OTHER';
  size: string;
  date: string;
  stage: 'lead' | 'pre-mediation' | 'sessions' | 'closed';
  url?: string;
}

export interface DocumentManagerProps {
  documents: Document[];
  onUpload?: (files: File[]) => void;
  onDelete?: (documentId: string) => void;
  onStageChange?: (documentId: string, stage: Document['stage']) => void;
  onSearch?: (query: string) => void;
  onFilter?: (filters: any) => void;
  className?: string;
  loading?: boolean;
}

const getFileIcon = (type: Document['type']) => {
  switch (type) {
    case 'PDF':
      return <FileText className="h-8 w-8 text-red-500" />;
    case 'DOCUMENT':
      return <FileText className="h-8 w-8 text-blue-500" />;
    case 'IMAGE':
      return <FileText className="h-8 w-8 text-green-500" />;
    default:
      return <File className="h-8 w-8 text-gray-500" />;
  }
};

const getTypeColor = (type: Document['type']) => {
  switch (type) {
    case 'PDF':
      return 'bg-red-100 text-red-800';
    case 'DOCUMENT':
      return 'bg-blue-100 text-blue-800';
    case 'IMAGE':
      return 'bg-green-100 text-green-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

// Função para fazer download do documento
const downloadDocument = async (document: Document) => {
  if (!document.url) {
    console.error('URL do documento não disponível');
    return;
  }

  try {
    if (document.url.startsWith('data:')) {
      // Para URLs base64
      const link = window.document.createElement('a');
      link.href = document.url;
      link.download = document.name;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
    } else if (document.url.startsWith('/conflicts/')) {
      // Para URLs da API (download via fetch)
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const fullUrl = `${apiBaseUrl}${document.url}`;

      const token = localStorage.getItem('auth-token');
      console.log('📥 Fazendo download de:', fullUrl);
      console.log('🔑 Token disponível:', token ? 'Sim' : 'Não');
      console.log('🔑 Token (primeiros 20 chars):', token ? token.substring(0, 20) + '...' : 'N/A');

      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Erro no download: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = document.name;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log('✅ Download concluído:', document.name);
    } else {
      // Para URLs normais
      const link = window.document.createElement('a');
      link.href = document.url;
      link.download = document.name;
      link.target = '_blank';
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
    }
  } catch (error) {
    console.error('❌ Erro ao fazer download do documento:', error);
    alert('Erro ao fazer download do documento. Tente novamente.');
  }
};

export function DocumentManager({
  documents,
  onUpload,
  onDelete,
  onStageChange,
  onSearch,
  onFilter,
  className,
  loading = false,
}: DocumentManagerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [dragActive, setDragActive] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        const files = Array.from(e.dataTransfer.files);
        setUploadedFiles(prev => [...prev, ...files]);
        onUpload?.(files);
      }
    },
    [onUpload],
  );

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const files = Array.from(e.target.files);
      setUploadedFiles(prev => [...prev, ...files]);
      onUpload?.(files);
    }
  };

  // Função para abrir modal de confirmação de exclusão
  const handleDeleteClick = useCallback((documentId: string) => {
    setDocumentToDelete(documentId);
    setDeleteConfirmOpen(true);
  }, []);

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className={cn('flex h-full bg-white relative', className)}>
      {/* Barra Lateral */}
      <div className="w-80 border-r border-gray-200 p-6 relative z-10">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Documentos</h2>

        {/* Área de Upload */}
        <div className="mb-8">
          <div
            className={cn(
              'border-2 border-dashed rounded-lg p-6 text-center transition-colors',
              dragActive ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400',
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            {loading ? (
              <>
                <Loader2 className="h-8 w-8 text-blue-500 mx-auto mb-2 animate-spin" />
                <p className="text-sm text-blue-600 mb-2">Fazendo upload dos arquivos...</p>
              </>
            ) : (
              <>
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-2">Arraste arquivos aqui ou</p>
                <label className="inline-flex items-center px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded-md hover:bg-blue-600 cursor-pointer transition-colors">
                  Selecionar Arquivos
                  <input type="file" multiple className="hidden" onChange={handleFileSelect} />
                </label>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Área Principal */}
      <div className="flex-1 flex flex-col">
        {/* Barra Superior */}
        <div className="border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 flex-1">
              {/* Campo de Busca */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Pesquisar documentos..."
                  value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    onSearch?.(e.target.value);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Botão de Filtros */}
              <button className="flex items-center space-x-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors">
                <Filter className="h-4 w-4" />
                <span className="text-sm">Filtros</span>
              </button>
            </div>

            {/* Botões de Visualização */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'grid'
                    ? 'bg-blue-500 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100',
                )}
              >
                <Grid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  viewMode === 'list'
                    ? 'bg-blue-500 text-white'
                    : 'bg-white text-gray-600 hover:bg-gray-100',
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Área de Documentos */}
        <div className="flex-1 p-6 overflow-auto">
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredDocuments.map(document => (
                <DocumentCard
                  key={document.id}
                  document={document}
                  onDelete={onDelete}
                  onStageChange={onStageChange}
                  onDeleteClick={handleDeleteClick}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredDocuments.map(document => (
                <DocumentListItem
                  key={document.id}
                  document={document}
                  onDelete={onDelete}
                  onStageChange={onStageChange}
                  onDeleteClick={handleDeleteClick}
                />
              ))}
            </div>
          )}

          {filteredDocuments.length === 0 && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">Nenhum documento encontrado</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Exclusão</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir este documento? Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteConfirmOpen(false);
                setDocumentToDelete(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (documentToDelete && onDelete) {
                  onDelete(documentToDelete);
                }
                setDeleteConfirmOpen(false);
                setDocumentToDelete(null);
              }}
            >
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Componente do Card de Documento
function DocumentCard({
  document,
  onDelete,
  onStageChange,
  onDeleteClick,
}: {
  document: Document;
  onDelete?: (documentId: string) => void;
  onStageChange?: (documentId: string, stage: Document['stage']) => void;
  onDeleteClick?: (documentId: string) => void;
}) {
  const getStageColor = (stage: Document['stage']) => {
    switch (stage) {
      case 'lead':
        return 'bg-blue-100 text-blue-800';
      case 'pre-mediation':
        return 'bg-yellow-100 text-yellow-800';
      case 'sessions':
        return 'bg-green-100 text-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStageLabel = (stage: Document['stage']) => {
    switch (stage) {
      case 'lead':
        return 'Lead';
      case 'pre-mediation':
        return 'Causa - Pré-Mediação';
      case 'sessions':
        return 'Causa - Sessões';
      case 'closed':
        return 'Causa Encerrada';
      default:
        return stage;
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        {getFileIcon(document.type)}
        <div className="flex items-center space-x-2">
          <button
            onClick={async () => await downloadDocument(document)}
            className="text-gray-400 hover:text-blue-500 transition-colors"
            title="Baixar documento"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDeleteClick?.(document.id)}
            className="text-gray-400 hover:text-red-500 transition-colors"
            title="Excluir documento"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <h3 className="font-medium text-gray-900 mb-2 truncate" title={document.name}>
        {document.name}
      </h3>

      <div className="flex items-center justify-between mb-3">
        <span className={cn('px-2 py-1 text-xs font-medium rounded', getTypeColor(document.type))}>
          {document.type}
        </span>
      </div>

      <div className="text-sm text-gray-500 space-y-1">
        <p>{document.size}</p>
        <p>{document.date}</p>
      </div>
    </div>
  );
}

// Componente da Lista de Documentos
function DocumentListItem({
  document,
  onDelete,
  onStageChange,
  onDeleteClick,
}: {
  document: Document;
  onDelete?: (documentId: string) => void;
  onStageChange?: (documentId: string, stage: Document['stage']) => void;
  onDeleteClick?: (documentId: string) => void;
}) {
  const getStageColor = (stage: Document['stage']) => {
    switch (stage) {
      case 'lead':
        return 'bg-blue-100 text-blue-800';
      case 'pre-mediation':
        return 'bg-yellow-100 text-yellow-800';
      case 'sessions':
        return 'bg-green-100 text-green-800';
      case 'closed':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="flex items-center space-x-4 p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition-shadow">
      {getFileIcon(document.type)}

      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-gray-900 truncate">{document.name}</h3>
        <div className="flex items-center space-x-4 mt-1">
          <span
            className={cn('px-2 py-1 text-xs font-medium rounded', getTypeColor(document.type))}
          >
            {document.type}
          </span>
          <span className="text-sm text-gray-500">{document.size}</span>
          <span className="text-sm text-gray-500">{document.date}</span>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <button
          onClick={async () => await downloadDocument(document)}
          className="text-gray-400 hover:text-blue-500 transition-colors"
          title="Baixar documento"
        >
          <Download className="h-4 w-4" />
        </button>
        <button
          onClick={() => onDeleteClick?.(document.id)}
          className="text-gray-400 hover:text-red-500 transition-colors"
          title="Excluir documento"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

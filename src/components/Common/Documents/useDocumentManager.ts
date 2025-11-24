import { useState, useCallback } from 'react';
import { Document } from './DocumentManager';

export interface UseDocumentManagerOptions {
  initialDocuments?: Document[];
  onUpload?: (files: File[]) => Promise<void>;
  onDelete?: (documentId: string) => Promise<void>;
  onStageChange?: (documentId: string, stage: Document['stage']) => Promise<void>;
  onSearch?: (query: string) => Promise<Document[]>;
}

export function useDocumentManager(options: UseDocumentManagerOptions = {}) {
  const [documents, setDocuments] = useState<Document[]>(options.initialDocuments || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = useCallback(
    async (files: File[]) => {
      try {
        setLoading(true);
        setError(null);

        if (options.onUpload) {
          await options.onUpload(files);
        }

        // Aqui você poderia recarregar os documentos após o upload
        // ou adicionar os novos documentos ao estado
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao fazer upload');
      } finally {
        setLoading(false);
      }
    },
    [options.onUpload],
  );

  const handleDelete = useCallback(
    async (documentId: string) => {
      try {
        setLoading(true);
        setError(null);

        if (options.onDelete) {
          await options.onDelete(documentId);
        }

        setDocuments(prev => prev.filter(doc => doc.id !== documentId));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao deletar documento');
      } finally {
        setLoading(false);
      }
    },
    [options.onDelete],
  );

  const handleStageChange = useCallback(
    async (documentId: string, stage: Document['stage']) => {
      try {
        setLoading(true);
        setError(null);

        if (options.onStageChange) {
          await options.onStageChange(documentId, stage);
        }

        setDocuments(prev => prev.map(doc => (doc.id === documentId ? { ...doc, stage } : doc)));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao alterar estágio');
      } finally {
        setLoading(false);
      }
    },
    [options.onStageChange],
  );

  const handleSearch = useCallback(
    async (query: string) => {
      try {
        setLoading(true);
        setError(null);

        if (options.onSearch) {
          const results = await options.onSearch(query);
          setDocuments(results);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro na pesquisa');
      } finally {
        setLoading(false);
      }
    },
    [options.onSearch],
  );

  const addDocument = useCallback((document: Document) => {
    setDocuments(prev => [...prev, document]);
  }, []);

  const updateDocument = useCallback((documentId: string, updates: Partial<Document>) => {
    setDocuments(prev => prev.map(doc => (doc.id === documentId ? { ...doc, ...updates } : doc)));
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    documents,
    loading,
    error,
    handleUpload,
    handleDelete,
    handleStageChange,
    handleSearch,
    addDocument,
    updateDocument,
    clearError,
  };
}

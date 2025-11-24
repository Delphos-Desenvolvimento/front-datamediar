import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { DocumentManager } from './DocumentManager';
import { useLeadDocuments } from '@/hooks/useLeadDocuments';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/utils/permissions';
import { Document } from './index';

interface DocumentsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leadId?: string;
  conflictId?: string;
  leadData?: {
    document_urls?: string[];
  };
  title?: string;
  description?: string;
}

export function DocumentsModal({
  open,
  onOpenChange,
  leadId,
  conflictId,
  leadData,
  title = 'Gerenciar Documentos',
  description,
}: DocumentsModalProps) {
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const { hasPermission } = usePermissions();

  // Verificar permissões para documentos
  const canViewDocuments = hasPermission(PERMISSIONS.DOCUMENTS_VIEW);
  const canManageDocuments = hasPermission(PERMISSIONS.DOCUMENTS_MANAGE);

  // Configurar opções para o hook useLeadDocuments
  const documentsOptions = {
    leadId,
    conflictId,
    leadData,
  };

  const {
    documents,
    loading,
    error,
    uploadDocuments,
    deleteDocument,
    searchDocuments,
    handleStageChange,
  } = useLeadDocuments(documentsOptions);

  // Função para lidar com upload de arquivos
  const handleUpload = useCallback(
    async (files: File[]) => {
      try {
        console.log('📁 DocumentsModal - Iniciando upload de', files.length, 'arquivos');

        // Verificar permissão para upload
        if (!canManageDocuments) {
          throw new Error(
            'Você não tem permissão para fazer upload de documentos. Entre em contato com o administrador.',
          );
        }

        if (conflictId) {
          // Upload para conflito
          await uploadDocuments(files);
        } else if (leadId) {
          // Upload para lead
          console.log('📁 Upload para lead implementado');
          await uploadDocuments(files);
        }

        setUploadedFiles([]);
      } catch (error: any) {
        console.error('❌ Erro no upload:', error);

        // Exibir erro específico se disponível
        if (error?.response?.data?.message) {
          console.error('❌ Erro específico do backend:', error.response.data.message);
        }
      }
    },
    [conflictId, leadId, uploadDocuments, canManageDocuments],
  );

  // Função para lidar com exclusão de documentos
  const handleDelete = useCallback(
    async (documentId: string) => {
      try {
        console.log('🗑️ DocumentsModal - Excluindo documento:', documentId);

        // Verificar permissão para exclusão
        if (!canManageDocuments) {
          throw new Error(
            'Você não tem permissão para excluir documentos. Entre em contato com o administrador.',
          );
        }

        await deleteDocument(documentId);
      } catch (error) {
        console.error('❌ Erro ao excluir documento:', error);
      }
    },
    [deleteDocument, canManageDocuments],
  );

  // Função para lidar com mudança de stage
  const handleStageChangeCallback = useCallback(
    async (documentId: string, newStage: Document['stage']) => {
      try {
        console.log(
          '🔄 DocumentsModal - Alterando stage do documento:',
          documentId,
          'para:',
          newStage,
        );
        await handleStageChange(documentId, newStage);
      } catch (error) {
        console.error('❌ Erro ao alterar stage:', error);
      }
    },
    [handleStageChange],
  );

  // Função para lidar com busca de documentos
  const handleSearch = useCallback(
    async (query: string) => {
      try {
        console.log('🔍 DocumentsModal - Buscando documentos:', query);
        return await searchDocuments(query);
      } catch (error) {
        console.error('❌ Erro na busca:', error);
        return [];
      }
    },
    [searchDocuments],
  );

  // Função para lidar com filtros
  const handleFilter = useCallback((filters: any) => {
    console.log('🔍 DocumentsModal - Aplicando filtros:', filters);
    // Implementar filtros se necessário
  }, []);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">{title}</DialogTitle>
          {description && (
            <DialogDescription className="text-sm text-gray-600">{description}</DialogDescription>
          )}
        </DialogHeader>

        <div className="mt-6">
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {!canViewDocuments ? (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
              <p className="text-yellow-800 text-sm">
                ⚠️ Você não tem permissão para visualizar documentos. Entre em contato com o
                administrador.
              </p>
            </div>
          ) : (
            <DocumentManager
              documents={documents}
              onUpload={handleUpload}
              onDelete={handleDelete}
              onStageChange={handleStageChangeCallback}
              onSearch={handleSearch}
              onFilter={handleFilter}
              className="min-h-[500px]"
              loading={loading}
            />
          )}

          {loading && (
            <div className="mt-4 flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

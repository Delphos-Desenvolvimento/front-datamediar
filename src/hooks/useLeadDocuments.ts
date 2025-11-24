import { useState, useEffect, useCallback } from 'react';
import { api } from '@/services/api';
import { Document } from '@/components/Common/Documents';

export interface LeadDocument {
  id: string;
  conflict_id: string;
  version: number;
  url: string;
  name: string;
  type?: string;
  mime_type?: string;
  size?: number;
  stage?: 'lead' | 'pre-mediation' | 'sessions' | 'closed';
  uploaded_at: string;
}

// Interface para documentos do lead (document_urls)
export interface LeadDirectDocument {
  url: string;
  name?: string;
  type?: string;
}

export interface UseLeadDocumentsOptions {
  leadId?: string;
  conflictId?: string;
  leadData?: {
    document_urls?: string[];
  };
}

export function useLeadDocuments(options: UseLeadDocumentsOptions = {}) {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Função para converter documentos da API para o formato do frontend
  const convertToDocument = useCallback(
    (leadDoc: LeadDocument): Document => {
      console.log('🔍 Convertendo documento:', {
        id: leadDoc.id,
        name: leadDoc.name,
        uploaded_at: leadDoc.uploaded_at,
        uploaded_at_type: typeof leadDoc.uploaded_at,
        uploaded_at_string: leadDoc.uploaded_at?.toString(),
      });

      // Determinar o tipo baseado no campo type, mime_type ou extensão do arquivo
      let type: 'PDF' | 'DOCUMENT' | 'IMAGE' | 'OTHER' = 'OTHER';

      // Primeiro tentar usar o campo mime_type se disponível
      if (leadDoc.mime_type) {
        if (leadDoc.mime_type.includes('pdf')) {
          type = 'PDF';
        } else if (
          leadDoc.mime_type.includes('word') ||
          leadDoc.mime_type.includes('excel') ||
          leadDoc.mime_type.includes('document')
        ) {
          type = 'DOCUMENT';
        } else if (leadDoc.mime_type.includes('image')) {
          type = 'IMAGE';
        }
      }
      // Depois tentar usar o campo type se disponível
      else if (leadDoc.type) {
        if (leadDoc.type.includes('pdf')) {
          type = 'PDF';
        } else if (
          leadDoc.type.includes('word') ||
          leadDoc.type.includes('excel') ||
          leadDoc.type.includes('document')
        ) {
          type = 'DOCUMENT';
        } else if (leadDoc.type.includes('image')) {
          type = 'IMAGE';
        }
      } else {
        // Fallback: determinar pela extensão do arquivo
        const extension = leadDoc.name.split('.').pop()?.toLowerCase();
        if (extension) {
          switch (extension) {
            case 'pdf':
              type = 'PDF';
              break;
            case 'doc':
            case 'docx':
            case 'xls':
            case 'xlsx':
              type = 'DOCUMENT';
              break;
            case 'jpg':
            case 'jpeg':
            case 'png':
            case 'gif':
              type = 'IMAGE';
              break;
            default:
              type = 'OTHER';
          }
        }
      }

      // Determinar o stage baseado no campo stage do documento
      let stage: 'lead' | 'pre-mediation' | 'sessions' | 'closed' = 'lead';
      if (leadDoc.stage) {
        switch (leadDoc.stage) {
          case 'pre-mediation':
            stage = 'pre-mediation';
            break;
          case 'sessions':
            stage = 'sessions';
            break;
          case 'closed':
            stage = 'closed';
            break;
          default:
            stage = 'lead';
        }
      }

      // Função para formatar tamanho do arquivo
      const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
      };

      // Função para formatar data
      const formatDate = (dateString: any) => {
        try {
          console.log('🔍 Formatando data:', {
            dateString,
            type: typeof dateString,
            isNull: dateString === null,
            isUndefined: dateString === undefined,
            isEmpty: dateString === '',
            length: dateString?.length,
          });

          // Se a data for null, undefined ou vazia
          if (!dateString) {
            console.log('❌ Data vazia ou nula');
            return 'Data não disponível';
          }

          // Se a data for uma string vazia
          if (dateString === '') {
            console.log('❌ Data é string vazia');
            return 'Data não disponível';
          }

          // Tentar parsear como string
          const date = new Date(dateString);

          // Verificar se a data é válida
          if (isNaN(date.getTime())) {
            console.log('❌ Data inválida após parse:', dateString);
            return 'Data inválida';
          }

          // Formatar a data
          const formattedDate = date.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });

          console.log('✅ Data formatada com sucesso:', formattedDate);
          return formattedDate;
        } catch (error) {
          console.error('❌ Erro ao formatar data:', error, 'Data original:', dateString);
          return 'Data inválida';
        }
      };

      const result = {
        id: leadDoc.id,
        name: leadDoc.name,
        type: type,
        size: leadDoc.size ? formatFileSize(leadDoc.size) : '0 B',
        date: formatDate(leadDoc.uploaded_at),
        stage: stage,
        url: `/conflicts/documents/${leadDoc.id}/download`, // URL para download (sem /api/ - main.ts adiciona)
      };

      console.log('🔍 Documento convertido:', result);
      return result;
    },
    [options.conflictId],
  );

  // Função para converter documentos diretos do lead (document_urls) para Document
  const convertLeadDirectDocument = useCallback((url: string, index: number): Document => {
    // Para URLs base64, extrair informações do header
    let fileName = `documento_${index + 1}`;
    let type: 'PDF' | 'DOCUMENT' | 'IMAGE' | 'OTHER' = 'OTHER';

    if (url.startsWith('data:')) {
      // É uma URL base64
      const parts = url.split(',');
      if (parts.length === 2) {
        const header = parts[0];
        const mimeType = header.split(':')[1]?.split(';')[0];

        // Determinar o tipo baseado no MIME type
        if (mimeType) {
          if (mimeType.includes('pdf')) {
            type = 'PDF';
            fileName = `documento_${index + 1}.pdf`;
          } else if (
            mimeType.includes('word') ||
            mimeType.includes('excel') ||
            mimeType.includes('document')
          ) {
            type = 'DOCUMENT';
            fileName = `documento_${index + 1}.docx`;
          } else if (mimeType.includes('image')) {
            type = 'IMAGE';
            fileName = `documento_${index + 1}.jpg`;
          } else {
            type = 'OTHER';
            fileName = `documento_${index + 1}`;
          }
        }
      }
    } else {
      // É uma URL normal, tentar extrair nome do arquivo
      const urlParts = url.split('/');
      const lastPart = urlParts[urlParts.length - 1];

      if (lastPart && lastPart.includes('.')) {
        fileName = lastPart;
        const extension = fileName.split('.').pop()?.toLowerCase();

        if (extension) {
          switch (extension) {
            case 'pdf':
              type = 'PDF';
              break;
            case 'doc':
            case 'docx':
            case 'xls':
            case 'xlsx':
              type = 'DOCUMENT';
              break;
            case 'jpg':
            case 'jpeg':
            case 'png':
            case 'gif':
              type = 'IMAGE';
              break;
            default:
              type = 'OTHER';
          }
        }
      }
    }

    // Documentos do lead sempre são da etapa 'lead'
    const stage: 'lead' | 'pre-mediation' | 'sessions' | 'closed' = 'lead';

    return {
      id: `lead_doc_${index}`, // ID único para documentos do lead
      name: fileName,
      type: type,
      size: '0 bytes', // Tamanho não disponível para documentos do lead
      date: new Date().toLocaleDateString('pt-BR'), // Data atual como fallback
      stage: stage,
      url: url,
    };
  }, []);

  // Função para buscar documentos do lead
  const fetchDocuments = useCallback(async () => {
    console.log('🔍 fetchDocuments chamado com options:', options);
    console.log('🔍 Validação de opções:', {
      hasConflictId: !!options.conflictId,
      hasLeadId: !!options.leadId,
      hasLeadData: !!options.leadData,
    });

    setLoading(true);
    setError(null);

    try {
      let documents: Document[] = [];

      if (options.conflictId) {
        console.log('🔍 Buscando documentos do conflito:', options.conflictId);
        // Se temos conflictId, buscar documentos do conflito
        const response = await api.get(`/conflicts/${options.conflictId}/documents`);
        console.log('🔍 Resposta da API para conflito:', response.data);
        const leadDocuments: LeadDocument[] = response.data;

        // Log detalhado dos documentos recebidos
        leadDocuments.forEach((doc, index) => {
          console.log(`📄 Documento ${index + 1} da API:`, {
            id: doc.id,
            name: doc.name,
            uploaded_at: doc.uploaded_at,
            uploaded_at_type: typeof doc.uploaded_at,
            uploaded_at_string: doc.uploaded_at?.toString(),
            uploaded_at_length: doc.uploaded_at?.length,
            uploaded_at_is_null: doc.uploaded_at === null,
            uploaded_at_is_undefined: doc.uploaded_at === undefined,
            uploaded_at_is_empty: doc.uploaded_at === '',
          });
        });

        documents = leadDocuments.map(convertToDocument);
        console.log('🔍 Documentos convertidos:', documents);
      } else if (options.leadData?.document_urls && options.leadData.document_urls.length > 0) {
        console.log(
          '🔍 Usando documentos do lead (document_urls):',
          options.leadData.document_urls,
        );
        // Se temos documentos diretamente no lead (document_urls), usar eles
        documents = options.leadData.document_urls.map((url, index) =>
          convertLeadDirectDocument(url, index),
        );
      } else if (options.leadId) {
        console.log('🔍 Buscando conflitos relacionados ao lead:', options.leadId);
        // Se temos apenas leadId, não podemos buscar conflitos diretamente
        // pois a tabela conflict não tem lead_id
        console.warn(
          'Não é possível buscar conflitos por lead_id - tabela conflict não tem esse campo',
        );
        documents = [];
      }

      console.log('🔍 Documentos finais a serem definidos:', documents);
      setDocuments(documents);
    } catch (err) {
      console.error('❌ Erro ao buscar documentos do lead:', err);
      setError('Erro ao carregar documentos');
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  }, [
    options.leadId,
    options.conflictId,
    options.leadData,
    convertToDocument,
    convertLeadDirectDocument,
  ]);

  // Função para fazer upload de documentos
  const uploadDocuments = useCallback(
    async (files: File[]) => {
      if (!options.conflictId && !options.leadId) {
        throw new Error('Conflict ID ou Lead ID é necessário para fazer upload de documentos');
      }

      setLoading(true);
      setError(null);

      try {
        if (options.conflictId) {
          // Upload para conflito
          const formData = new FormData();

          files.forEach(file => {
            formData.append('documents', file);
          });

          const response = await api.post(`/conflicts/${options.conflictId}/documents`, formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
          });

          const newDocuments: LeadDocument[] = response.data.documents;
          console.log('📄 Documentos retornados do upload (conflito):', newDocuments);

          // Log detalhado dos documentos do upload
          newDocuments.forEach((doc, index) => {
            console.log(`📄 Documento ${index + 1} do upload:`, {
              id: doc.id,
              name: doc.name,
              uploaded_at: doc.uploaded_at,
              uploaded_at_type: typeof doc.uploaded_at,
              uploaded_at_string: doc.uploaded_at?.toString(),
              uploaded_at_length: doc.uploaded_at?.length,
            });
          });

          const convertedDocuments = newDocuments.map(convertToDocument);
          console.log('📄 Documentos convertidos do upload:', convertedDocuments);

          setDocuments(prev => [...prev, ...convertedDocuments]);
          return convertedDocuments;
        } else if (options.leadId) {
          // Upload para lead
          console.log('📁 Upload para lead:', options.leadId);

          const uploadedDocuments: Document[] = [];

          for (const file of files) {
            const formData = new FormData();
            formData.append('file', file);

            console.log('📁 Enviando arquivo para lead:', file.name);

            const response = await api.post(`/leads/${options.leadId}/document`, formData, {
              headers: {
                'Content-Type': 'multipart/form-data',
              },
            });

            console.log('📁 Resposta do upload para lead:', response.data);

            // Converter a resposta para o formato Document
            const document: Document = {
              id: `lead_doc_${Date.now()}_${Math.random()}`, // ID único temporário
              name: file.name,
              type: file.type.includes('pdf')
                ? 'PDF'
                : file.type.includes('image')
                  ? 'IMAGE'
                  : file.type.includes('word') || file.type.includes('excel')
                    ? 'DOCUMENT'
                    : 'OTHER',
              size: `${(file.size / 1024).toFixed(2)} KB`,
              date: new Date().toLocaleDateString('pt-BR'),
              stage: 'lead',
              url: response.data.document?.url || response.data.document?.url,
            };

            uploadedDocuments.push(document);
            console.log('📁 Documento convertido para lead:', document);
          }

          setDocuments(prev => [...prev, ...uploadedDocuments]);
          return uploadedDocuments;
        }
      } catch (err: any) {
        console.error('Erro ao fazer upload de documentos:', err);

        // Capturar erro específico do backend
        let errorMessage = 'Erro ao fazer upload dos documentos';

        if (err.response?.data?.message) {
          // Erro específico do backend (ex: tipo de arquivo não suportado)
          errorMessage = err.response.data.message;
        } else if (err.message) {
          // Erro genérico
          errorMessage = err.message;
        }

        setError(errorMessage);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [options.conflictId, options.leadId, convertToDocument],
  );

  // Função para deletar documento
  const deleteDocument = useCallback(
    async (documentId: string) => {
      // Se é um documento do lead (document_urls), remover da lista local
      if (documentId.startsWith('lead_doc_')) {
        console.log('🗑️ Removendo documento do lead da lista local:', documentId);
        setDocuments(prev => prev.filter(doc => doc.id !== documentId));
        return;
      }

      if (!options.conflictId) {
        throw new Error('Conflict ID é necessário para deletar documentos');
      }

      setLoading(true);
      setError(null);

      try {
        await api.delete(`/conflicts/${options.conflictId}/documents/${documentId}`);

        setDocuments(prev => prev.filter(doc => doc.id !== documentId));
      } catch (err) {
        console.error('Erro ao deletar documento:', err);
        setError('Erro ao deletar documento');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [options.conflictId],
  );

  // Função para buscar documentos
  const searchDocuments = useCallback(
    async (query: string) => {
      // Implementação simples de busca local
      const filteredDocs = documents.filter(doc =>
        doc.name.toLowerCase().includes(query.toLowerCase()),
      );
      return filteredDocs;
    },
    [documents],
  );

  // Função para mudar o stage de um documento
  const handleStageChange = useCallback(
    async (documentId: string, newStage: Document['stage']) => {
      // Se é um documento do lead (document_urls), não podemos alterar via API
      if (documentId.startsWith('lead_doc_')) {
        // Apenas atualizar localmente
        setDocuments(prev =>
          prev.map(doc => (doc.id === documentId ? { ...doc, stage: newStage } : doc)),
        );
        return;
      }

      if (!options.conflictId) {
        throw new Error('Conflict ID é necessário para alterar o stage do documento');
      }

      setLoading(true);
      setError(null);

      try {
        // Atualizar o documento no backend
        await api.patch(`/conflicts/${options.conflictId}/documents/${documentId}`, {
          stage: newStage,
        });

        // Atualizar localmente
        setDocuments(prev =>
          prev.map(doc => (doc.id === documentId ? { ...doc, stage: newStage } : doc)),
        );
      } catch (err) {
        console.error('Erro ao alterar stage do documento:', err);
        setError('Erro ao alterar etapa do documento');
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [options.conflictId],
  );

  // Função para limpar erro
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Carregar documentos quando as opções mudarem
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  return {
    documents,
    loading,
    error,
    fetchDocuments,
    uploadDocuments,
    deleteDocument,
    searchDocuments,
    handleStageChange,
    clearError,
  };
}

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pencil,
  Trash2,
  FileText,
  FileSignature,
  UserPlus,
  Bell,
  Eye,
  Mail,
  Loader2,
} from 'lucide-react';
import { DocumentManager } from '@/components/Common/Documents';
import { DocumentsModal } from '@/components/Common/Documents/DocumentsModal';
import { useTemplateSelector } from '@/hooks/useTemplateSelector';
import { TemplateSelector } from '@/components/Email/TemplateSelector';
import { EmailSender } from '@/components/Email/EmailSender';
import { replaceTemplatePlaceholders } from '@/utils/templateUtils';
import { useEmailWithAttachment } from '@/hooks/useEmailWithAttachment';
import { useHeaderConfig } from '@/hooks/useHeaderConfig';

import ModalLayout from '../Common/ModalLayout';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import ContractEditor from '../Common/ContractEditor';
import { Lead, LeadData } from '@/types/lead';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS } from '@/utils/permissions';
import { useAuthStore } from '@/hooks/useAuthStore';
import { EmailTemplate } from '@/types/email';

// Dicionário de tradução para títulos dos campos
const fieldLabels: Record<string, string> = {
  claimant_name: 'Nome do Requerente',
  claimant_email: 'Email do Requerente',
  claimant_whatsapp: 'WhatsApp do Requerente',
  claimant_type: 'Tipo do Requerente',
  claimant_document: 'Documento do Requerente',
  respondent_name: 'Nome do Requerido',
  respondent_email: 'Email do Requerido',
  respondent_whatsapp: 'WhatsApp do Requerido',
  conflict_type: 'Tipo de Conflito',
  description: 'Descrição',
  status: 'Status',
  created_at: 'Data de Criação',
  id: 'ID',
};

// Dicionário de tradução para enums
const enumLabels: Record<string, Record<string, string>> = {
  status: {
    PENDING: 'Pendente',
    CONFIRMED: 'Confirmado',
    DISCARDED: 'Descartado',
  },
  conflict_type: {
    FAMILY: 'Família',
    DEBT: 'Dívida',
    CONDOMINIUM: 'Condomínio',
    CONSUMER: 'Consumidor',
    LABOR: 'Trabalhista',
    BUSINESS: 'Empresarial',
    CONTRACTUAL: 'Contratual',
    OTHER: 'Outro',
  },
};

// Funções utilitárias
function formatPhone(phone: string) {
  if (!phone) return '';
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7)}`;
  }
  return phone;
}

function formatCPF(cpf: string) {
  if (!cpf) return '';
  const cleaned = cpf.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}-${cleaned.slice(9)}`;
  }
  return cpf;
}

function formatCNPJ(cnpj: string) {
  if (!cnpj) return '';
  const cleaned = cnpj.replace(/\D/g, '');
  if (cleaned.length === 14) {
    return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5, 8)}/${cleaned.slice(8, 12)}-${cleaned.slice(12)}`;
  }
  return cnpj;
}

function formatDocument(doc: string) {
  if (!doc) return '';
  const cleaned = doc.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return formatCPF(doc);
  } else if (cleaned.length === 14) {
    return formatCNPJ(doc);
  }
  return doc;
}

function truncateText(text: string, maxLength: number = 100) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

export default function LeadsList({
  // Novas props para suporte multi-câmara
  chamberId,
  showChamberFilter = false,
  allowAllChambers = false,
  title = 'Leads – Registro de potenciais clientes',
  filterByUser = false,
  emptyStateMessage = 'Nenhum lead encontrado',
}: {
  chamberId?: string;
  showChamberFilter?: boolean;
  allowAllChambers?: boolean;
  title?: string;
  filterByUser?: boolean;
  emptyStateMessage?: string;
} = {}) {
  const { hasPermission } = usePermissions();
  const { user } = useAuthStore();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [originalLead, setOriginalLead] = useState<Lead | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isEditLoading, setIsEditLoading] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [leadToDelete, setLeadToDelete] = useState<string | null>(null);
  const [descModal, setDescModal] = useState<{ open: boolean; text: string }>({
    open: false,
    text: '',
  });
  const [selectedContractLead, setSelectedContractLead] = useState<Lead | null>(null);
  const [showConvertModal, setShowConvertModal] = useState<boolean>(false);
  const [leadToConvert, setLeadToConvert] = useState<Lead | null>(null);
  const [participantStatus, setParticipantStatus] = useState<{
    claimant: { exists: boolean; user?: unknown };
    applicant?: { exists: boolean; user?: unknown };
    respondent?: { exists: boolean; user?: unknown };
  } | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  // Estado para câmaras
  const [chambers, setChambers] = useState<
    Array<{ id: string; name: string; description?: string }>
  >([]);
  const [selectedChamberId, setSelectedChamberId] = useState<string>(chamberId || '');
  const [loadingChambers, setLoadingChambers] = useState(false);

  // Estado para descrição
  const [selectedDescription, setSelectedDescription] = useState<string>('');
  const [showDescriptionModal, setShowDescriptionModal] = useState(false);

  // Estado para o modal de documentos
  const [showDocumentsModal, setShowDocumentsModal] = useState(false);
  const [selectedLeadForDocuments, setSelectedLeadForDocuments] = useState<Lead | null>(null);

  // Estados para envio de emails
  const [emailAction, setEmailAction] = useState<'term' | 'contract' | 'agreement' | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedLeadForEmail, setSelectedLeadForEmail] = useState<Lead | null>(null);
  const [selectedRecipients, setSelectedRecipients] = useState<'claimant' | 'respondent' | 'both'>(
    'claimant',
  );
  const [contractDataMode, setContractDataMode] = useState<'individual' | 'unified'>('individual');
  const [unifiedDataSource, setUnifiedDataSource] = useState<'claimant' | 'respondent'>('claimant');

  // Hook para seleção de template baseado na ação
  const {
    templates,
    selectedTemplate,
    setSelectedTemplate,
    loading: templatesLoading,
    error: templatesError,
  } = useTemplateSelector({
    category:
      emailAction === 'term'
        ? 'term'
        : emailAction === 'contract'
          ? 'contract'
          : emailAction === 'agreement'
            ? 'agreement'
            : 'custom',
    conflictType: selectedLeadForEmail?.conflict_type,
    chamberId: selectedChamberId,
    fallbackChamberId: user?.chamber_id,
  });

  // Hook para envio de emails com anexos
  const {
    sendEmailWithPDF,
    loading: attachmentLoading,
    error: attachmentError,
  } = useEmailWithAttachment();

  // Hook para buscar configurações do cabeçalho
  const {
    headerConfig,
    loading: headerLoading,
    error: headerError,
  } = useHeaderConfig(selectedChamberId);

  // Estado para controlar loading dos botões individuais
  const [loadingButtons, setLoadingButtons] = useState<Record<string, boolean>>({});

  // Estado para controlar loading do modal de email
  const [emailModalLoading, setEmailModalLoading] = useState(false);

  // Função para gerar chave do botão
  const getButtonKey = (leadId: string, action: string) => `${leadId}-${action}`;

  // Função para buscar câmaras
  const fetchChambers = async () => {
    try {
      setLoadingChambers(true);
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const response = await axios.get(`${apiBaseUrl}/chambers`);
      setChambers(response.data);
      console.log('🏢 Câmaras carregadas:', response.data);
    } catch (error) {
      console.error('Erro ao buscar câmaras:', error);
      setChambers([]);
    } finally {
      setLoadingChambers(false);
    }
  };

  // Função para verificar participantes existentes
  const checkParticipants = async (lead: Lead) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const response = await axios.post(`${apiBaseUrl}/leads/${lead.id}/check-participants`);
      setParticipantStatus(response.data);
    } catch (error) {
      console.error('Erro ao verificar participantes:', error);
      setParticipantStatus(null);
    }
  };

  // Função para obter status do participante
  const getParticipantStatus = (email: string, type: 'claimant' | 'applicant' | 'respondent') => {
    if (!participantStatus) return { exists: false, user: null };

    const participant = participantStatus[type];
    if (!participant) return { exists: false, user: null };

    return participant;
  };

  // Verificar permissões RBAC
  const canViewLeads = hasPermission(PERMISSIONS.LEADS_VIEW);
  const canEditLeads = hasPermission(PERMISSIONS.LEADS_EDIT);
  const canExportLeads = hasPermission(PERMISSIONS.LEADS_EXPORT);
  const canCreateContracts = hasPermission(PERMISSIONS.LEADS_CONTRACT);
  const canNotifyLeads = hasPermission(PERMISSIONS.LEADS_NOTIFY);
  const canConvertLeads = hasPermission(PERMISSIONS.LEADS_CONVERT);
  const canDeleteLeads = hasPermission(PERMISSIONS.LEADS_DELETE);

  // ADMIN sempre pode ver leads - override das permissões
  const canViewLeadsWithRole = true; // ADMIN sempre pode ver
  const canEditLeadsWithRole = true; // ADMIN sempre pode editar
  const canExportLeadsWithRole = true; // ADMIN sempre pode exportar
  const canCreateContractsWithRole = true; // ADMIN sempre pode criar contratos
  const canNotifyLeadsWithRole = true; // ADMIN sempre pode notificar
  const canConvertLeadsWithRole = true; // ADMIN sempre pode converter
  const canDeleteLeadsWithRole = true; // ADMIN sempre pode deletar

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      let endpoint = '/leads';

      // Adicionar filtros baseados nas props
      const params = new URLSearchParams();

      // Prioridade para filtro por câmara:
      // 1. chamberId (prop específica)
      // 2. selectedChamberId (seletor de câmara)
      // 3. user.chamber_id (câmara do usuário logado)
      let targetChamberId = chamberId;

      if (!targetChamberId && selectedChamberId && (showChamberFilter || allowAllChambers)) {
        targetChamberId = selectedChamberId;
      }

      if (!targetChamberId && user?.chamber_id) {
        targetChamberId = user.chamber_id;
        console.log('🔍 LeadsList - Usando câmara do usuário logado:', user.chamber_id);
      }

      // Filtro por câmara
      if (targetChamberId) {
        params.append('chamber_id', targetChamberId);
      }

      // Filtro por usuário se especificado
      if (filterByUser) {
        // Aqui você pode adicionar lógica para filtrar por usuário específico
        // Por exemplo, leads criados por um usuário específico
      }

      // Construir URL com parâmetros
      if (params.toString()) {
        endpoint += `?${params.toString()}`;
      }

      console.log('🔍 LeadsList - Buscando leads:', endpoint);
      const response = await axios.get(`${apiBaseUrl}${endpoint}`);

      // Filtrar leads para excluir os com status CONFIRMED
      const allLeads = Array.isArray(response.data) ? response.data : [];
      const filteredLeads = allLeads.filter(lead => lead.status !== 'CONFIRMED');

      console.log(
        `📊 LeadsList - Total: ${allLeads.length}, Filtrados (sem CONFIRMED): ${filteredLeads.length}`,
      );
      setLeads(filteredLeads);
    } catch (err) {
      console.error('Erro ao buscar leads:', err);
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  // Carrega as câmaras ao montar o componente (se necessário)
  useEffect(() => {
    // Sempre carregar câmaras para mostrar o nome da câmara do usuário
    fetchChambers();
  }, []);

  // Inicializa selectedChamberId quando o componente monta
  useEffect(() => {
    if (!selectedChamberId && (chamberId || user?.chamber_id)) {
      const effectiveChamberId = chamberId || user?.chamber_id;
      console.log('🔍 LeadsList - Inicializando selectedChamberId:', effectiveChamberId);
      setSelectedChamberId(effectiveChamberId);
    }
  }, [chamberId, user?.chamber_id, selectedChamberId]);

  // Carrega os leads ao montar o componente
  useEffect(() => {
    fetchLeads();
  }, [selectedChamberId, chamberId, filterByUser, user?.chamber_id]);

  const openDeleteModal = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLeadToDelete(id);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setLeadToDelete(null);
  };

  const openConvertModal = async (e: React.MouseEvent, lead: Lead) => {
    e.stopPropagation();
    setLeadToConvert(lead);
    setShowConvertModal(true);
    setSelectedChamberId(''); // Resetar seleção de câmara
    setValidationErrors([]); // Limpar erros de validação

    // Verificar participantes existentes
    await checkParticipants(lead);

    // Carregar câmaras se ainda não foram carregadas
    if (chambers.length === 0) {
      await fetchChambers();
    }
  };

  const closeConvertModal = () => {
    setShowConvertModal(false);
    setLeadToConvert(null);
    setParticipantStatus(null);
    setSelectedChamberId(''); // Resetar seleção de câmara
    setValidationErrors([]); // Limpar erros de validação
  };

  const openEditModal = (e: React.MouseEvent, lead: Lead) => {
    e.stopPropagation();
    console.log('🔍 DEBUG - openEditModal:');
    console.log('Lead recebido:', lead);
    console.log('cause_value:', lead.cause_value);
    console.log('tipo do cause_value:', typeof lead.cause_value);
    setEditingLead({ ...lead });
    setOriginalLead({ ...lead });
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setEditingLead(null);
    setOriginalLead(null);
  };

  const openDescriptionModal = (description: string) => {
    setSelectedDescription(description);
    setShowDescriptionModal(true);
  };

  const closeDescriptionModal = () => {
    setShowDescriptionModal(false);
    setSelectedDescription('');
  };

  const openDocumentsModal = (e: React.MouseEvent, lead: Lead) => {
    e.stopPropagation();
    setSelectedLeadForDocuments(lead);
    setShowDocumentsModal(true);
  };

  const closeDocumentsModal = () => {
    setShowDocumentsModal(false);
    setSelectedLeadForDocuments(null);
  };

  const confirmDelete = async () => {
    if (!leadToDelete) return;
    setLoading(true);
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      await axios.delete(`${apiBaseUrl}/leads/${leadToDelete}`);
      toast.success('Lead excluído com sucesso');
      fetchLeads();
      closeDeleteModal();
    } catch (error) {
      toast.error('Erro ao excluir lead');
    } finally {
      setLoading(false);
    }
  };

  const confirmConvert = async () => {
    if (!leadToConvert) return;

    // Verificar se há erros de validação
    if (validationErrors.length > 0) {
      toast.error('Corrija os problemas de inconsistência antes de prosseguir');
      return;
    }

    // Validar se uma câmara foi selecionada
    if (!selectedChamberId) {
      toast.error('Por favor, selecione uma câmara para o conflito');
      return;
    }

    setLoading(true);
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      console.log('🔄 Iniciando conversão do lead:', leadToConvert.id);
      console.log('🌐 URL da API:', `${apiBaseUrl}/leads/${leadToConvert.id}/convert`);
      console.log('🏢 Câmara selecionada:', selectedChamberId);

      // Verificar se o token está disponível
      const token = localStorage.getItem('auth-token');
      console.log('🔑 Token disponível:', token ? 'Sim' : 'Não');

      // Preparar dados dos participantes com documentos
      // Só inclui participantes que tenham email válido
      const conversionData = {
        chamberId: selectedChamberId,
        participants: {
          claimant: {
            email: leadToConvert.claimant_email,
            name: leadToConvert.claimant_name,
            whatsapp: leadToConvert.claimant_whatsapp,
            documentType: leadToConvert.claimant_document_type || 'CPF',
            document: leadToConvert.claimant_document,
          },
          applicant:
            leadToConvert.applicant_email &&
            leadToConvert.applicant_email.trim() !== '' &&
            leadToConvert.applicant_name
              ? {
                  email: leadToConvert.applicant_email,
                  name: leadToConvert.applicant_name,
                  whatsapp: leadToConvert.applicant_whatsapp,
                  documentType: leadToConvert.applicant_document_type || 'CPF',
                  document: leadToConvert.applicant_document || leadToConvert.applicant_doc,
                }
              : null,
          respondent:
            leadToConvert.respondent_email &&
            leadToConvert.respondent_email.trim() !== '' &&
            leadToConvert.respondent_name
              ? {
                  email: leadToConvert.respondent_email,
                  name: leadToConvert.respondent_name,
                  whatsapp: leadToConvert.respondent_whatsapp,
                  documentType: leadToConvert.respondent_document_type || 'CPF',
                  document: leadToConvert.respondent_document,
                }
              : null,
        },
      };

      console.log('📋 Dados da conversão:', conversionData);

      const response = await axios.put(
        `${apiBaseUrl}/leads/${leadToConvert.id}/convert`,
        conversionData,
      );
      console.log('✅ Resposta da conversão:', response.data);

      toast.success('Lead convertido com sucesso');
      fetchLeads();
      closeConvertModal();
    } catch (error) {
      console.error('❌ Erro na conversão:', error);
      if (axios.isAxiosError(error)) {
        console.error('📊 Detalhes do erro:', {
          status: error.response?.status,
          data: error.response?.data,
          message: error.message,
        });

        // Tratar erro de validação de dados inconsistentes
        if (error.response?.status === 400) {
          const responseData = error.response.data;
          console.log('🔍 Dados da resposta de erro:', responseData);
          console.log('🔍 Tipo da resposta:', typeof responseData);
          console.log('🔍 Chaves da resposta:', Object.keys(responseData));
          console.log('🔍 Resposta completa:', JSON.stringify(responseData, null, 2));

          // Verificar se há erros específicos de validação
          const errors = responseData.errors || responseData.details || [];

          if (errors.length > 0) {
            console.log('🔍 Erros de validação encontrados:', errors);

            // Armazenar erros no estado para exibir no modal
            setValidationErrors(errors);

            // Mostrar cada erro de validação específico
            errors.forEach((errorMsg: string) => {
              toast.error(errorMsg, {
                duration: 10000, // 10 segundos para ler
                position: 'top-center',
                style: {
                  background: '#fee2e2',
                  color: '#dc2626',
                  border: '1px solid #fecaca',
                },
              });
            });

            // Mostrar mensagem geral mais informativa
            toast.error(
              `Encontrados ${errors.length} problema(s) de inconsistência. Verifique os detalhes no modal.`,
              {
                duration: 8000,
                position: 'top-center',
                style: {
                  background: '#fef3c7',
                  color: '#d97706',
                  border: '1px solid #fde68a',
                },
              },
            );
          } else {
            // Se não há erros específicos, mostrar a mensagem geral
            const errorMessage = responseData.message || 'Erro ao converter lead';
            toast.error(errorMessage, {
              duration: 6000,
              position: 'top-center',
            });
          }
        } else {
          // Erro genérico
          toast.error('Erro ao converter lead');
        }
      } else {
        toast.error('Erro ao converter lead');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleNotification = async (lead: Lead) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      await axios.post(`${apiBaseUrl}/leads/${lead.id}/notify`);
      toast.success('Notificação enviada com sucesso');
    } catch (error) {
      toast.error('Erro ao enviar notificação');
    }
  };

  // Funções para gerenciar envio de emails
  const handleSendEmail = (action: 'term' | 'contract' | 'agreement') => {
    setEmailAction(action);
    setShowEmailModal(true);
  };

  const handleEmailSent = async (emailData: {
    template: EmailTemplate;
    lead: Lead;
    recipients: Array<{ email: string; name?: string }>;
    subject: string;
    body: string;
  }) => {
    const buttonKey = getButtonKey(selectedLeadForEmail?.id || '', emailAction || '');
    const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

    try {
      // Ativar loading do botão e modal
      console.log('🔄 Ativando loading do modal de email...');
      setLoadingButtons(prev => ({ ...prev, [buttonKey]: true }));
      setEmailModalLoading(true);
      console.log('🔄 Loading ativado:', emailModalLoading);

      if (!selectedTemplate || !selectedLeadForEmail) {
        throw new Error('Template ou lead não selecionado');
      }

      // Determinar qual chamberId usar
      const effectiveChamberId = chamberId || user?.chamber_id;
      if (!effectiveChamberId) {
        throw new Error('ID da câmara não encontrado');
      }

      // Preparar destinatários baseado na seleção
      const recipients: Array<{ email: string; name: string }> = [];

      if (selectedRecipients === 'claimant' || selectedRecipients === 'both') {
        const applicantEmail =
          selectedLeadForEmail.applicant_email || selectedLeadForEmail.claimant_email;
        if (applicantEmail && applicantEmail.trim() !== '') {
          recipients.push({
            email: applicantEmail,
            name:
              selectedLeadForEmail.applicant_name ||
              selectedLeadForEmail.claimant_name ||
              'Solicitante',
          });
        }
      }

      if (selectedRecipients === 'respondent' || selectedRecipients === 'both') {
        const claimantEmail = selectedLeadForEmail.claimant_email;
        if (claimantEmail && claimantEmail.trim() !== '') {
          recipients.push({
            email: claimantEmail,
            name: selectedLeadForEmail.claimant_name || 'Requerente',
          });
        }
      }

      // Validar se há pelo menos um destinatário
      if (recipients.length === 0) {
        throw new Error('Nenhum email de destinatário encontrado para a seleção feita');
      }

      // Verificar se é um template de contrato para usar anexo
      if (emailAction === 'contract' && selectedTemplate.category === 'contract') {
        console.log('📄 Enviando contrato como anexo PDF com jsPDF...');

        // CORREÇÃO: Os placeholders do template serão preenchidos automaticamente
        // pela função replaceTemplatePlaceholders usando os dados originais do lead
        // Não precisamos criar um objeto contractLeadData customizado

        // Usar jsPDF para gerar PDF
        // CORREÇÃO: Usar os dados do lead original para substituir os placeholders corretamente
        const success = await sendEmailWithPDF(
          selectedTemplate,
          selectedLeadForEmail, // Usar dados originais do lead
          recipients,
          selectedTemplate.subject,
          selectedTemplate.body,
          effectiveChamberId,
          emailAction === 'contract'
            ? 'contract'
            : emailAction === 'term'
              ? 'term'
              : emailAction === 'agreement'
                ? 'agreement'
                : 'custom',
          headerConfig, // Passar configuração do cabeçalho
        );

        if (success) {
          setShowEmailModal(false);
          setEmailAction(null);
          setSelectedLeadForEmail(null);
          setSelectedTemplate(null);
          setSelectedRecipients('claimant'); // Reset para padrão
          setContractDataMode('individual'); // Reset para padrão
          setUnifiedDataSource('claimant'); // Reset para padrão
        }
      } else {
        // Envio normal sem anexo
        console.log('📧 Enviando email normal...');

        // Substituir placeholders no template
        const processedHtmlContent = replaceTemplatePlaceholders(
          selectedTemplate.html_content,
          selectedLeadForEmail,
        );

        const processedBody = replaceTemplatePlaceholders(
          selectedTemplate.body,
          selectedLeadForEmail,
        );

        // Preparar dados do email
        const emailPayload = {
          recipients: recipients,
          subject: selectedTemplate.subject,
          body: processedBody,
          html_content: processedHtmlContent,
          template_id: selectedTemplate.id,
          lead_data: selectedLeadForEmail, // Incluir dados do lead para placeholders
        };

        // Enviar email normal
        const response = await fetch(`${apiBaseUrl}/email/chambers/${effectiveChamberId}/send`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('access_token')}`,
          },
          body: JSON.stringify(emailPayload),
        });

        if (response.ok) {
          setShowEmailModal(false);
          setEmailAction(null);
          setSelectedLeadForEmail(null);
          setSelectedTemplate(null);
          setSelectedRecipients('claimant'); // Reset para padrão
          setContractDataMode('individual'); // Reset para padrão
          setUnifiedDataSource('claimant'); // Reset para padrão
          toast.success('Email enviado com sucesso!');
        } else {
          const errorData = await response.json();
          throw new Error(errorData.message || 'Erro ao enviar email');
        }
      }
    } catch (error: unknown) {
      console.error('Erro ao enviar email:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro ao enviar email';
      toast.error(errorMessage);
    } finally {
      // Desativar loading do botão e modal
      console.log('🔄 Desativando loading do modal de email...');
      setLoadingButtons(prev => ({ ...prev, [buttonKey]: false }));
      setEmailModalLoading(false);
      console.log('🔄 Loading desativado');
    }
  };

  const closeEmailModal = () => {
    setShowEmailModal(false);
    setEmailAction(null);
    setSelectedLeadForEmail(null);
    setSelectedTemplate(null);
    setSelectedRecipients('claimant'); // Reset para padrão
    setContractDataMode('individual'); // Reset para padrão
    setUnifiedDataSource('claimant'); // Reset para padrão
  };

  const exportLeadToExcel = (lead: Lead) => {
    function getFormattedValue(key: string, value: unknown) {
      let displayValue = value;

      // Tratar campos específicos que podem conter dados muito longos
      if (key === 'document_urls') {
        if (Array.isArray(value) && value.length > 0) {
          // Para document_urls, mostrar apenas o número de documentos
          return `${value.length} documento(s) anexado(s)`;
        }
        return 'Nenhum documento';
      }

      if (key.toLowerCase().includes('whatsapp') || key.toLowerCase().includes('phone')) {
        displayValue = typeof value === 'string' ? formatPhone(value) : value;
      } else if (
        key.toLowerCase().includes('cpf') ||
        key.toLowerCase().includes('cnpj') ||
        key.toLowerCase().includes('document')
      ) {
        displayValue = typeof value === 'string' ? formatDocument(value) : value;
      }

      let result =
        displayValue === null || displayValue === undefined || displayValue === ''
          ? 'Sem informações'
          : typeof displayValue === 'boolean'
            ? displayValue
              ? 'Sim'
              : 'Não'
            : enumLabels[key] && typeof displayValue === 'string' && displayValue in enumLabels[key]
              ? enumLabels[key][displayValue]
              : typeof displayValue === 'object' && displayValue !== null
                ? JSON.stringify(displayValue)
                : String(displayValue);

      // Truncar strings muito longas para evitar erro do Excel
      if (typeof result === 'string' && result.length > 32000) {
        result = result.substring(0, 32000) + '... (truncado)';
      }

      return result;
    }

    const allFields = Object.keys(lead);
    const excelRow: Record<string, string> = {};
    allFields.forEach(key => {
      excelRow[fieldLabels[key] || key.replace(/_/g, ' ')] = getFormattedValue(key, lead[key]);
    });

    const worksheet = XLSX.utils.json_to_sheet([excelRow], { skipHeader: false });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Lead');
    XLSX.writeFile(workbook, 'lead.xlsx');
    toast.success('Lead exportado com sucesso');
  };

  const handleUpdateLead = async () => {
    if (!editingLead) return;
    setIsEditLoading(true);
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

      // Limpar campos de email vazios para evitar erro de validação
      const cleanedLead = {
        ...editingLead,
        respondent_email:
          editingLead.respondent_email?.trim() === '' ? null : editingLead.respondent_email,
        applicant_email:
          editingLead.applicant_email?.trim() === '' ? null : editingLead.applicant_email,
      };

      await axios.patch(`${apiBaseUrl}/leads/${editingLead.id}`, cleanedLead);
      toast.success('Lead atualizado com sucesso');
      fetchLeads();
      closeEditModal();
    } catch (error) {
      toast.error('Erro ao atualizar lead');
    } finally {
      setIsEditLoading(false);
    }
  };

  // Função para converter valor brasileiro para americano (para parseFloat)
  const convertBrazilianToAmerican = (value: string): string => {
    // Se o valor já tem ponto decimal (formato americano), não processar
    if (value.includes('.') && !value.includes(',')) {
      return value;
    }
    // Se tem vírgula (formato brasileiro), converter
    if (value.includes(',')) {
      return value.replace(/\./g, '').replace(',', '.');
    }
    // Se não tem nem ponto nem vírgula, retornar como está
    return value;
  };

  // Função para converter valor americano para brasileiro (para display)
  const convertAmericanToBrazilian = (value: number): string => {
    const parts = value.toFixed(2).split('.');
    const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const decimalPart = parts[1];
    return `${integerPart},${decimalPart}`;
  };

  const handleFieldChange = (field: string, value: string | number | boolean) => {
    if (!editingLead) return;
    setEditingLead(prev => (prev ? { ...prev, [field]: value } : null));
  };

  // Verificar se o usuário tem acesso para ver leads
  if (!canViewLeadsWithRole) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Acesso Negado</h3>
          <p className="text-gray-600">Você não tem permissão para visualizar leads.</p>
        </div>
      </div>
    );
  }

  // Verificar se o usuário tem uma câmara associada (quando não há chamberId específico)
  if (!chamberId && !selectedChamberId && !user?.chamber_id) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Câmara Não Associada</h3>
          <p className="text-gray-600">
            Você não está associado a uma câmara. Entre em contato com o administrador.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center p-6 bg-white border-b flex-shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>

          {/* Informação da Câmara do Usuário */}
          {user?.chamber_id && !chamberId && !selectedChamberId && (
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Câmara:</span>
              <span className="text-sm text-gray-900 bg-blue-50 px-2 py-1 rounded">
                {chambers.find(c => c.id === user.chamber_id)?.name || 'Carregando...'}
              </span>
            </div>
          )}

          {/* Seletor de Câmara */}
          {showChamberFilter && chambers.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="chamber-select" className="text-sm font-medium text-gray-700">
                Câmara:
              </label>
              <select
                id="chamber-select"
                value={selectedChamberId}
                onChange={e => setSelectedChamberId(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
              >
                <option value="">Todas as câmaras</option>
                {chambers.map(chamber => (
                  <option key={chamber.id} value={chamber.id}>
                    {chamber.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        <div className="min-h-full flex flex-col">
          <div className="flex-1 p-6 pt-4">
            <div className="bg-white rounded-lg shadow overflow-hidden min-h-full flex flex-col">
              {/* Loading State */}
              {loading && (
                <div className="flex items-center justify-center h-32">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                    <p className="text-gray-600">Carregando leads...</p>
                  </div>
                </div>
              )}

              {/* Content */}
              {!loading && (
                <>
                  {/* Desktop Table View - Hidden on mobile and tablet */}
                  <div className="hidden xl:block flex-1 overflow-auto scrollbar-thin">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            SOLICITANTE
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            REQUERENTE
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            REQUERIDO
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Tipo de Conflito
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Valor da Causa
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Descrição
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Judicial?
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Documentos
                          </th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            DATA/STATUS
                          </th>
                          {(showChamberFilter || allowAllChambers) && (
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Câmara
                            </th>
                          )}
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Ações
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {leads.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="px-6 py-12 text-center">
                              <div className="text-center">
                                <div className="mx-auto h-12 w-12 text-gray-400">
                                  <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                  </svg>
                                </div>
                                <h3 className="mt-2 text-sm font-medium text-gray-900">
                                  Nenhum Leads Encontrado
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                  Não há leads disponíveis no momento.
                                </p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          leads.map(lead => (
                            <tr key={lead.id as string} className="hover:bg-gray-50">
                              <td className="px-4 py-4 break-words">
                                <div>
                                  {lead.applicant_name ? (
                                    // Tem solicitante específico - mostrar dados do solicitante
                                    <>
                                      <div className="text-sm font-medium text-gray-900">
                                        {lead.applicant_name}
                                      </div>
                                      <div className="text-sm text-gray-500">
                                        {lead.applicant_email || 'Email não informado'}
                                      </div>
                                      <div className="text-sm text-gray-500">
                                        {lead.applicant_whatsapp || 'WhatsApp não informado'}
                                      </div>
                                      {/* Badges apenas para solicitante específico */}
                                      {lead.applicant_adv === 'SIM' && (
                                        <div className="mt-1">
                                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                            ADVOGADO
                                          </span>
                                        </div>
                                      )}
                                      {lead.applicant_document && (
                                        <div className="mt-1">
                                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                                            {lead.applicant_adv === 'SIM'
                                              ? 'OAB'
                                              : lead.applicant_document_type || 'CPF'}
                                            : {lead.applicant_document}
                                          </span>
                                        </div>
                                      )}
                                    </>
                                  ) : (
                                    // Não tem solicitante específico - mostrar apenas tag REQUERENTE
                                    <div className="flex items-center justify-center">
                                      <span className="inline-flex px-3 py-2 text-sm font-semibold rounded-full bg-blue-100 text-blue-800">
                                        REQUERENTE
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-4 break-words">
                                <div className="text-sm font-medium text-gray-900">
                                  {lead.claimant_name || 'Não informado'}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {lead.claimant_email || 'Email não informado'}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {lead.claimant_whatsapp || 'WhatsApp não informado'}
                                </div>
                                <div className="mt-1">
                                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                    REQUERENTE
                                  </span>
                                </div>
                                {lead.claimant_document && (
                                  <div className="mt-1">
                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                                      {lead.claimant_document_type || 'CPF'}:{' '}
                                      {lead.claimant_document}
                                    </span>
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-4 break-words">
                                <div className="text-sm font-medium text-gray-900">
                                  {lead.respondent_name || 'Não informado'}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {lead.respondent_email || 'Email não informado'}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {lead.respondent_whatsapp || 'WhatsApp não informado'}
                                </div>
                                <div className="mt-1">
                                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                                    REQUERIDO
                                  </span>
                                </div>
                                {lead.respondent_document && (
                                  <div className="mt-1">
                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                      {lead.respondent_document_type || 'CPF'}:{' '}
                                      {lead.respondent_document}
                                    </span>
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-4 break-words">
                                <div className="text-sm font-medium text-gray-900">
                                  {enumLabels.conflict_type[
                                    lead.conflict_type as keyof typeof enumLabels.conflict_type
                                  ] || lead.conflict_type}
                                </div>
                              </td>
                              <td className="px-4 py-4 break-words">
                                <div className="text-base font-bold text-gray-900">
                                  {lead.cause_value
                                    ? `R$ ${lead.cause_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                                    : 'Não informado'}
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="w-full max-w-xs">
                                  <div className="text-sm text-gray-900 break-words">
                                    {truncateText(lead.description || 'Sem descrição', 80)}
                                  </div>
                                  {lead.description && lead.description.length > 80 && (
                                    <button
                                      onClick={() => openDescriptionModal(lead.description || '')}
                                      className="mt-1 text-xs text-blue-600 hover:text-blue-700 underline flex items-center gap-1 cursor-pointer"
                                    >
                                      <Eye className="h-3 w-3" />
                                      Ver mais
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-4 break-words">
                                <div className="space-y-1">
                                  <span
                                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                      lead.has_judicial_process === 'sim'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-gray-100 text-gray-800'
                                    }`}
                                  >
                                    {lead.has_judicial_process === 'sim' ? 'SIM' : 'NÃO'}
                                  </span>
                                  {lead.has_judicial_process === 'sim' &&
                                    lead.judicial_process_info && (
                                      <div className="text-xs text-gray-600 max-w-xs">
                                        <div
                                          className="truncate"
                                          title={lead.judicial_process_info}
                                        >
                                          {lead.judicial_process_info}
                                        </div>
                                        {lead.judicial_process_info.length > 50 && (
                                          <button
                                            onClick={() =>
                                              openDescriptionModal(lead.judicial_process_info || '')
                                            }
                                            className="mt-1 text-xs text-blue-600 hover:text-blue-700 underline flex items-center gap-1 cursor-pointer"
                                          >
                                            <Eye className="h-3 w-3" />
                                            Ver processo
                                          </button>
                                        )}
                                      </div>
                                    )}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={e => openDocumentsModal(e, lead)}
                                  title="Gerenciar Documentos"
                                  className="p-2 h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                <div>
                                  <div>
                                    {new Date(lead.created_at as string).toLocaleDateString(
                                      'pt-BR',
                                    )}
                                  </div>
                                  <div className="text-xs text-gray-400">
                                    {new Date(lead.created_at as string).toLocaleTimeString(
                                      'pt-BR',
                                      {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      },
                                    )}
                                  </div>
                                  <div className="mt-1">
                                    <span
                                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                        lead.status === 'CONFIRMED'
                                          ? 'bg-green-100 text-green-800'
                                          : lead.status === 'DISCARDED'
                                            ? 'bg-red-100 text-red-800'
                                            : 'bg-yellow-100 text-yellow-800'
                                      }`}
                                    >
                                      {enumLabels.status[
                                        lead.status as keyof typeof enumLabels.status
                                      ] || lead.status}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              {(showChamberFilter || allowAllChambers) && (
                                <td className="px-4 py-4 break-words">
                                  <div className="text-sm text-gray-900">
                                    {lead.chamber?.name || 'Câmara não informada'}
                                  </div>
                                </td>
                              )}
                              <td className="px-4 py-4 text-sm font-medium">
                                <div className="grid grid-cols-3 gap-1 w-32">
                                  {/* Linha 1: Editar, Enviar Termo, Enviar Notificação */}
                                  {canEditLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => openEditModal(e, lead)}
                                      title="Editar"
                                      className="p-1 h-6 w-6"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                  )}

                                  {canNotifyLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => {
                                        e.stopPropagation();
                                        setSelectedLeadForEmail(lead);
                                        handleSendEmail('term');
                                      }}
                                      title="Enviar Termo"
                                      className="p-1 h-6 w-6"
                                      disabled={loadingButtons[getButtonKey(lead.id, 'term')]}
                                    >
                                      {loadingButtons[getButtonKey(lead.id, 'term')] ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Mail className="h-3 w-3" />
                                      )}
                                    </Button>
                                  )}

                                  {canNotifyLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => {
                                        e.stopPropagation();
                                        handleNotification(lead);
                                      }}
                                      title="Enviar Notificação"
                                      className="p-1 h-6 w-6"
                                    >
                                      <Bell className="h-3 w-3" />
                                    </Button>
                                  )}

                                  {/* Linha 2: Exportar Excel, Enviar Contrato, Converter Lead */}
                                  {canExportLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => {
                                        e.stopPropagation();
                                        exportLeadToExcel(lead);
                                      }}
                                      title="Exportar Excel"
                                      className="p-1 h-6 w-6"
                                    >
                                      <FileText className="h-3 w-3" />
                                    </Button>
                                  )}

                                  {canNotifyLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => {
                                        e.stopPropagation();
                                        setSelectedLeadForEmail(lead);
                                        handleSendEmail('contract');
                                      }}
                                      title="Enviar Contrato"
                                      className="p-1 h-6 w-6"
                                      disabled={loadingButtons[getButtonKey(lead.id, 'contract')]}
                                    >
                                      {loadingButtons[getButtonKey(lead.id, 'contract')] ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <FileSignature className="h-3 w-3" />
                                      )}
                                    </Button>
                                  )}

                                  {canConvertLeadsWithRole && lead.status !== 'CONFIRMED' && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => openConvertModal(e, lead)}
                                      title="Converter Lead"
                                      className="p-1 h-6 w-6"
                                    >
                                      <UserPlus className="h-3 w-3" />
                                    </Button>
                                  )}

                                  {/* Linha 3: Criar Contrato, Enviar Acordo, Excluir */}
                                  {canCreateContractsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => {
                                        e.stopPropagation();
                                        setSelectedLead(null);
                                        setSelectedContractLead(lead);
                                      }}
                                      title="Criar Contrato"
                                      className="p-1 h-6 w-6"
                                    >
                                      <FileSignature className="h-3 w-3" />
                                    </Button>
                                  )}

                                  {canNotifyLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => {
                                        e.stopPropagation();
                                        setSelectedLeadForEmail(lead);
                                        handleSendEmail('agreement');
                                      }}
                                      title="Enviar Acordo"
                                      className="p-1 h-6 w-6"
                                      disabled={loadingButtons[getButtonKey(lead.id, 'agreement')]}
                                    >
                                      {loadingButtons[getButtonKey(lead.id, 'agreement')] ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <FileText className="h-3 w-3" />
                                      )}
                                    </Button>
                                  )}

                                  {canDeleteLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => openDeleteModal(e, lead.id as string)}
                                      title="Excluir"
                                      className="p-1 h-6 w-6 text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Tablet Table View - Hidden on mobile and desktop */}
                  <div className="hidden lg:block xl:hidden flex-1 overflow-auto scrollbar-thin">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            SOLICITANTE
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            REQUERENTE
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            REQUERIDO
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            TIPO/VALOR
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            STATUS
                          </th>
                          <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            AÇÕES
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {leads.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-6 py-12 text-center">
                              <div className="text-center">
                                <div className="mx-auto h-12 w-12 text-gray-400">
                                  <svg
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    aria-hidden="true"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                  </svg>
                                </div>
                                <h3 className="mt-2 text-sm font-medium text-gray-900">
                                  Nenhum Leads Encontrado
                                </h3>
                                <p className="mt-1 text-sm text-gray-500">
                                  Não há leads disponíveis no momento.
                                </p>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          leads.map(lead => (
                            <tr key={lead.id} className="hover:bg-gray-50">
                              <td className="px-3 py-3 break-words">
                                <div className="text-sm">
                                  {lead.applicant_name ? (
                                    <>
                                      <div className="font-medium text-gray-900">
                                        {lead.applicant_name}
                                      </div>
                                      <div className="text-gray-500">
                                        {lead.applicant_email || 'Email não informado'}
                                      </div>
                                      {lead.applicant_adv === 'SIM' && (
                                        <span className="inline-flex px-1 py-0.5 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 mt-1">
                                          ADV
                                        </span>
                                      )}
                                    </>
                                  ) : (
                                    <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                      REQUERENTE
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-3 py-3 break-words">
                                <div className="text-sm">
                                  <div className="font-medium text-gray-900">
                                    {lead.claimant_name || 'Não informado'}
                                  </div>
                                  <div className="text-gray-500">
                                    {lead.claimant_email || 'Email não informado'}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 break-words">
                                <div className="text-sm">
                                  <div className="font-medium text-gray-900">
                                    {lead.respondent_name || 'Não informado'}
                                  </div>
                                  <div className="text-gray-500">
                                    {lead.respondent_email || 'Email não informado'}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 break-words">
                                <div className="text-sm">
                                  <div className="font-medium text-gray-900">
                                    {enumLabels.conflict_type[
                                      lead.conflict_type as keyof typeof enumLabels.conflict_type
                                    ] || lead.conflict_type}
                                  </div>
                                  <div className="text-xs font-bold text-gray-900">
                                    {lead.cause_value
                                      ? `R$ ${lead.cause_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                                      : 'Não informado'}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 break-words">
                                <div className="space-y-1">
                                  <span
                                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                      lead.status === 'CONFIRMED'
                                        ? 'bg-green-100 text-green-800'
                                        : lead.status === 'DISCARDED'
                                          ? 'bg-red-100 text-red-800'
                                          : 'bg-yellow-100 text-yellow-800'
                                    }`}
                                  >
                                    {lead.status === 'CONFIRMED'
                                      ? 'CONFIRMADO'
                                      : lead.status === 'DISCARDED'
                                        ? 'DESCARTADO'
                                        : 'PENDENTE'}
                                  </span>
                                  <div className="text-xs text-gray-500">
                                    {new Date(lead.created_at).toLocaleDateString('pt-BR')}
                                  </div>
                                </div>
                              </td>
                              <td className="px-3 py-3 text-sm font-medium">
                                <div className="grid grid-cols-2 gap-1 w-16">
                                  {canEditLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={e => openEditModal(e, lead)}
                                      title="Editar"
                                      className="p-1 h-6 w-6"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                  )}
                                  {canExportLeadsWithRole && (
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      onClick={() => exportLeadToExcel(lead)}
                                      title="Exportar Excel"
                                      className="p-1 h-6 w-6"
                                    >
                                      <FileText className="h-3 w-3" />
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Card View - Hidden on desktop and tablet */}
                  <div className="lg:hidden flex-1 overflow-auto">
                    <div className="space-y-4 p-4">
                      {leads.length === 0 ? (
                        <div className="text-center py-12">
                          <div className="mx-auto h-12 w-12 text-gray-400">
                            <svg
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                              />
                            </svg>
                          </div>
                          <h3 className="mt-2 text-sm font-medium text-gray-900">
                            Nenhum Leads Encontrado
                          </h3>
                          <p className="mt-1 text-sm text-gray-500">
                            Não há leads disponíveis no momento.
                          </p>
                        </div>
                      ) : (
                        leads.map(lead => (
                          <div
                            key={lead.id}
                            className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
                          >
                            {/* Header com status e ações */}
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex flex-col">
                                <span
                                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                    lead.status === 'CONFIRMED'
                                      ? 'bg-green-100 text-green-800'
                                      : lead.status === 'DISCARDED'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-yellow-100 text-yellow-800'
                                  }`}
                                >
                                  {lead.status === 'CONFIRMED'
                                    ? 'CONFIRMADO'
                                    : lead.status === 'DISCARDED'
                                      ? 'DESCARTADO'
                                      : 'PENDENTE'}
                                </span>
                                <span className="text-xs text-gray-500 mt-1">
                                  {new Date(lead.created_at).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-1">
                                {canEditLeadsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => openEditModal(e, lead)}
                                    title="Editar"
                                    className="p-1 h-6 w-6"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </Button>
                                )}
                                {canExportLeadsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => exportLeadToExcel(lead)}
                                    title="Exportar Excel"
                                    className="p-1 h-6 w-6"
                                  >
                                    <FileText className="h-3 w-3" />
                                  </Button>
                                )}
                                {canNotifyLeadsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedLeadForEmail(lead);
                                      handleSendEmail('term');
                                    }}
                                    title="Enviar Termo"
                                    className="p-1 h-6 w-6"
                                    disabled={loadingButtons[getButtonKey(lead.id, 'term')]}
                                  >
                                    {loadingButtons[getButtonKey(lead.id, 'term')] ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Mail className="h-3 w-3" />
                                    )}
                                  </Button>
                                )}
                                {canNotifyLeadsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => {
                                      e.stopPropagation();
                                      handleNotification(lead);
                                    }}
                                    title="Enviar Notificação"
                                    className="p-1 h-6 w-6"
                                  >
                                    <Bell className="h-3 w-3" />
                                  </Button>
                                )}
                                {canNotifyLeadsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedLeadForEmail(lead);
                                      handleSendEmail('contract');
                                    }}
                                    title="Enviar Contrato"
                                    className="p-1 h-6 w-6"
                                    disabled={loadingButtons[getButtonKey(lead.id, 'contract')]}
                                  >
                                    {loadingButtons[getButtonKey(lead.id, 'contract')] ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <FileSignature className="h-3 w-3" />
                                    )}
                                  </Button>
                                )}
                                {canConvertLeadsWithRole && lead.status !== 'CONFIRMED' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => openConvertModal(e, lead)}
                                    title="Converter Lead"
                                    className="p-1 h-6 w-6"
                                  >
                                    <UserPlus className="h-3 w-3" />
                                  </Button>
                                )}
                                {canCreateContractsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedLead(null);
                                      setSelectedContractLead(lead);
                                    }}
                                    title="Criar Contrato"
                                    className="p-1 h-6 w-6"
                                  >
                                    <FileSignature className="h-3 w-3" />
                                  </Button>
                                )}
                                {canNotifyLeadsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setSelectedLeadForEmail(lead);
                                      handleSendEmail('agreement');
                                    }}
                                    title="Enviar Acordo"
                                    className="p-1 h-6 w-6"
                                    disabled={loadingButtons[getButtonKey(lead.id, 'agreement')]}
                                  >
                                    {loadingButtons[getButtonKey(lead.id, 'agreement')] ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <FileText className="h-3 w-3" />
                                    )}
                                  </Button>
                                )}
                                {canDeleteLeadsWithRole && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={e => openDeleteModal(e, lead.id as string)}
                                    title="Excluir"
                                    className="p-1 h-6 w-6 text-red-600 hover:text-red-700 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                )}
                              </div>
                            </div>

                            {/* Informações principais */}
                            <div className="space-y-3">
                              {/* Solicitante */}
                              <div>
                                <h4 className="text-sm font-medium text-gray-900 mb-1">
                                  Solicitante
                                </h4>
                                {lead.applicant_name ? (
                                  <div className="text-sm text-gray-600">
                                    <div className="font-medium">{lead.applicant_name}</div>
                                    <div>{lead.applicant_email || 'Email não informado'}</div>
                                    <div>{lead.applicant_whatsapp || 'WhatsApp não informado'}</div>
                                    {lead.applicant_adv === 'SIM' && (
                                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800 mt-1">
                                        ADVOGADO
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                    REQUERENTE
                                  </span>
                                )}
                              </div>

                              {/* Requerente */}
                              <div>
                                <h4 className="text-sm font-medium text-gray-900 mb-1">
                                  Requerente
                                </h4>
                                <div className="text-sm text-gray-600">
                                  <div className="font-medium">
                                    {lead.claimant_name || 'Não informado'}
                                  </div>
                                  <div>{lead.claimant_email || 'Email não informado'}</div>
                                  <div>{lead.claimant_whatsapp || 'WhatsApp não informado'}</div>
                                </div>
                              </div>

                              {/* Requerido */}
                              <div>
                                <h4 className="text-sm font-medium text-gray-900 mb-1">
                                  Requerido
                                </h4>
                                <div className="text-sm text-gray-600">
                                  <div className="font-medium">
                                    {lead.respondent_name || 'Não informado'}
                                  </div>
                                  <div>{lead.respondent_email || 'Email não informado'}</div>
                                  <div>{lead.respondent_whatsapp || 'WhatsApp não informado'}</div>
                                </div>
                              </div>

                              {/* Tipo e Valor */}
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <h4 className="text-sm font-medium text-gray-900 mb-1">Tipo</h4>
                                  <div className="text-sm text-gray-600">
                                    {enumLabels.conflict_type[
                                      lead.conflict_type as keyof typeof enumLabels.conflict_type
                                    ] || lead.conflict_type}
                                  </div>
                                </div>
                                <div>
                                  <h4 className="text-sm font-medium text-gray-900 mb-1">Valor</h4>
                                  <div className="text-sm font-bold text-gray-900">
                                    {lead.cause_value
                                      ? `R$ ${lead.cause_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                                      : 'Não informado'}
                                  </div>
                                </div>
                              </div>

                              {/* Descrição */}
                              <div>
                                <h4 className="text-sm font-medium text-gray-900 mb-1">
                                  Descrição
                                </h4>
                                <div className="text-sm text-gray-600">
                                  {truncateText(lead.description || 'Sem descrição', 100)}
                                  {lead.description && lead.description.length > 100 && (
                                    <button
                                      onClick={() => openDescriptionModal(lead.description || '')}
                                      className="ml-1 text-blue-600 hover:text-blue-700 underline"
                                    >
                                      Ver mais
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Judicial */}
                              <div>
                                <h4 className="text-sm font-medium text-gray-900 mb-1">
                                  Processo Judicial
                                </h4>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                      lead.has_judicial_process === 'sim'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-gray-100 text-gray-800'
                                    }`}
                                  >
                                    {lead.has_judicial_process === 'sim' ? 'SIM' : 'NÃO'}
                                  </span>
                                  {lead.has_judicial_process === 'sim' &&
                                    lead.judicial_process_info && (
                                      <button
                                        onClick={() =>
                                          openDescriptionModal(lead.judicial_process_info || '')
                                        }
                                        className="text-xs text-blue-600 hover:text-blue-700 underline"
                                      >
                                        Ver processo
                                      </button>
                                    )}
                                </div>
                              </div>

                              {/* Câmara */}
                              {(showChamberFilter || allowAllChambers) && (
                                <div>
                                  <h4 className="text-sm font-medium text-gray-900 mb-1">Câmara</h4>
                                  <div className="text-sm text-gray-600">
                                    {lead.chamber?.name || 'Câmara não informada'}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modais */}
      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-sm w-full">
            <h2 className="text-xl font-bold mb-4 text-gray-800">Confirmar exclusão</h2>
            <p className="mb-6 text-gray-600">
              Tem certeza que deseja excluir este lead? Essa ação não poderá ser desfeita.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded"
                onClick={closeDeleteModal}
                disabled={loading}
              >
                Cancelar
              </button>
              <button
                className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-4 rounded"
                onClick={confirmDelete}
                disabled={loading}
              >
                {loading ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showConvertModal && leadToConvert && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Converter Lead para Cliente</h2>
              <button onClick={closeConvertModal} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>

            {/* Erros de Validação */}
            {validationErrors.length > 0 && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-center mb-3">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">
                      Encontrados {validationErrors.length} problema(s) de inconsistência de dados
                    </h3>
                    <p className="text-sm text-red-700 mt-1">
                      Corrija os problemas abaixo antes de prosseguir com a conversão:
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <ul className="list-disc list-inside space-y-2">
                    {validationErrors.map((error, index) => (
                      <li key={index} className="text-sm text-red-700">
                        {error}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Informações do Lead */}
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-lg font-semibold mb-3 text-gray-800">Informações do Lead</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Requerente</p>
                  <p className="text-gray-800">{leadToConvert.claimant_name}</p>
                  <p className="text-sm text-gray-500">{leadToConvert.claimant_email}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Requerido</p>
                  <p className="text-gray-800">
                    {leadToConvert.respondent_name || 'Não informado'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {leadToConvert.respondent_email || 'Não informado'}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Tipo de Conflito</p>
                  <p className="text-gray-800">
                    {enumLabels.conflict_type[
                      leadToConvert.conflict_type as keyof typeof enumLabels.conflict_type
                    ] || leadToConvert.conflict_type}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Valor da Causa</p>
                  <p className="text-gray-800">
                    {leadToConvert.cause_value
                      ? `R$ ${leadToConvert.cause_value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                      : 'Não informado'}
                  </p>
                </div>
              </div>
            </div>

            {/* Status dos Participantes */}
            {participantStatus && (
              <div className="mb-6">
                <h3 className="text-lg font-semibold mb-3 text-gray-800">
                  Status dos Participantes
                </h3>
                <div className="space-y-3">
                  {/* Requerente */}
                  <div className="flex items-center justify-between p-3 bg-white border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-3 h-3 rounded-full ${participantStatus.claimant.exists ? 'bg-green-500' : 'bg-yellow-500'}`}
                      ></div>
                      <div>
                        <p className="font-medium text-gray-800">Requerente</p>
                        <p className="text-sm text-gray-500">{leadToConvert.claimant_email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`text-sm font-medium ${participantStatus.claimant.exists ? 'text-green-600' : 'text-yellow-600'}`}
                      >
                        {participantStatus.claimant.exists ? 'Usuário existente' : 'Será criado'}
                      </p>
                      {participantStatus.claimant.exists && (
                        <p className="text-xs text-gray-500">Já cadastrado no sistema</p>
                      )}
                    </div>
                  </div>

                  {/* Requerido */}
                  {leadToConvert.respondent_email &&
                  leadToConvert.respondent_email.trim() !== '' ? (
                    <div className="flex items-center justify-between p-3 bg-white border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div
                          className={`w-3 h-3 rounded-full ${participantStatus.respondent?.exists ? 'bg-green-500' : 'bg-yellow-500'}`}
                        ></div>
                        <div>
                          <p className="font-medium text-gray-800">Requerido</p>
                          <p className="text-sm text-gray-500">{leadToConvert.respondent_email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-sm font-medium ${participantStatus.respondent?.exists ? 'text-green-600' : 'text-yellow-600'}`}
                        >
                          {participantStatus.respondent?.exists
                            ? 'Usuário existente'
                            : 'Será criado'}
                        </p>
                        {participantStatus.respondent?.exists && (
                          <p className="text-xs text-gray-500">Já cadastrado no sistema</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 bg-gray-100 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                        <div>
                          <p className="font-medium text-gray-600">Requerido</p>
                          <p className="text-sm text-gray-500">
                            {leadToConvert.respondent_name || 'Não informado'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-500">
                          Sem email - não terá acesso
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Solicitante (se diferente do requerente e tiver email) */}
                  {leadToConvert.applicant_email &&
                    leadToConvert.applicant_email.trim() !== '' &&
                    leadToConvert.applicant_email !== leadToConvert.claimant_email && (
                      <div className="flex items-center justify-between p-3 bg-white border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <div
                            className={`w-3 h-3 rounded-full ${participantStatus.applicant?.exists ? 'bg-green-500' : 'bg-yellow-500'}`}
                          ></div>
                          <div>
                            <p className="font-medium text-gray-800">Solicitante</p>
                            <p className="text-sm text-gray-500">{leadToConvert.applicant_email}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p
                            className={`text-sm font-medium ${participantStatus.applicant?.exists ? 'text-green-600' : 'text-yellow-600'}`}
                          >
                            {participantStatus.applicant?.exists
                              ? 'Usuário existente'
                              : 'Será criado'}
                          </p>
                          {participantStatus.applicant?.exists && (
                            <p className="text-xs text-gray-500">Já cadastrado no sistema</p>
                          )}
                        </div>
                      </div>
                    )}
                </div>
              </div>
            )}

            {/* Detalhes da Conversão */}
            <div className="mb-6 p-4 bg-blue-50 rounded-lg">
              <h3 className="text-lg font-semibold mb-3 text-gray-800">
                O que acontecerá na conversão:
              </h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>Um novo conflito será criado com os dados do lead</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>
                    <strong>Participantes com email</strong> se tornarão usuários do sistema
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>
                    <strong>Participantes sem email</strong> não terão acesso ao sistema
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>Documentos anexados serão transferidos para o conflito</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>O status do lead será alterado para "Confirmado"</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-blue-500 mt-1">•</span>
                  <span>Usuários criados receberão senha temporária: Mudar@123</span>
                </li>
              </ul>
            </div>

            {/* Seleção de Câmara */}
            <div className="mb-6 p-4 bg-green-50 rounded-lg">
              <h3 className="text-lg font-semibold mb-3 text-gray-800">Selecionar Câmara</h3>
              <div className="space-y-3">
                <p className="text-sm text-gray-600">
                  Escolha a câmara responsável por este conflito:
                </p>

                {loadingChambers ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
                    <span className="text-sm text-gray-600">Carregando câmaras...</span>
                  </div>
                ) : chambers.length === 0 ? (
                  <p className="text-sm text-red-600">Nenhuma câmara disponível</p>
                ) : (
                  <div className="space-y-2">
                    {chambers.map(chamber => (
                      <label
                        key={chamber.id}
                        className="flex items-center space-x-3 cursor-pointer"
                      >
                        <input
                          type="radio"
                          name="chamber"
                          value={chamber.id}
                          checked={selectedChamberId === chamber.id}
                          onChange={e => setSelectedChamberId(e.target.value)}
                          className="text-green-600 focus:ring-green-500"
                        />
                        <div>
                          <span className="font-medium text-gray-800">{chamber.name}</span>
                          {chamber.description && (
                            <p className="text-sm text-gray-600">{chamber.description}</p>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Avisos */}
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h4 className="text-sm font-semibold text-yellow-800 mb-2">⚠️ Avisos Importantes:</h4>
              <ul className="space-y-1 text-sm text-yellow-700">
                <li>
                  • Usuários criados receberão uma senha temporária que deve ser alterada no
                  primeiro acesso
                </li>
                <li>• Todos os participantes terão acesso ao sistema de mediação</li>
                <li>• Esta ação não pode ser desfeita</li>
              </ul>
            </div>

            {/* Botões */}
            <div className="flex justify-end space-x-3">
              <button
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded"
                onClick={closeConvertModal}
                disabled={loading}
              >
                Cancelar
              </button>
              <button
                className={`font-semibold py-2 px-4 rounded ${
                  validationErrors.length > 0
                    ? 'bg-gray-400 cursor-not-allowed text-gray-600'
                    : 'bg-orange-600 hover:bg-orange-700 text-white'
                }`}
                onClick={confirmConvert}
                disabled={loading || validationErrors.length > 0}
              >
                {loading ? 'Convertendo...' : 'Confirmar Conversão'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edição */}
      {isEditModalOpen && editingLead && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Editar Lead</h2>
              <button onClick={closeEditModal} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Seção do Requerente */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">
                  Dados do Requerente
                </h3>

                <div>
                  <Label htmlFor="claimant_name">Nome do Requerente *</Label>
                  <Input
                    id="claimant_name"
                    value={editingLead.claimant_name || ''}
                    onChange={e => handleFieldChange('claimant_name', e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="claimant_email">Email do Requerente *</Label>
                  <Input
                    id="claimant_email"
                    type="email"
                    value={editingLead.claimant_email || ''}
                    onChange={e => handleFieldChange('claimant_email', e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="claimant_whatsapp">WhatsApp do Requerente</Label>
                  <Input
                    id="claimant_whatsapp"
                    value={editingLead.claimant_whatsapp || ''}
                    onChange={e => handleFieldChange('claimant_whatsapp', e.target.value)}
                    className="mt-1"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <Label htmlFor="claimant_document">Documento do Requerente</Label>
                  <Input
                    id="claimant_document"
                    value={editingLead.claimant_document || ''}
                    onChange={e => handleFieldChange('claimant_document', e.target.value)}
                    className="mt-1"
                    placeholder="CPF ou CNPJ"
                  />
                </div>
              </div>

              {/* Seção do Requerido */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">
                  Dados do Requerido
                </h3>

                <div>
                  <Label htmlFor="respondent_name">Nome do Requerido</Label>
                  <Input
                    id="respondent_name"
                    value={editingLead.respondent_name || ''}
                    onChange={e => handleFieldChange('respondent_name', e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="respondent_email">Email do Requerido</Label>
                  <Input
                    id="respondent_email"
                    type="email"
                    value={editingLead.respondent_email || ''}
                    onChange={e => handleFieldChange('respondent_email', e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="respondent_whatsapp">WhatsApp do Requerido</Label>
                  <Input
                    id="respondent_whatsapp"
                    value={editingLead.respondent_whatsapp || ''}
                    onChange={e => handleFieldChange('respondent_whatsapp', e.target.value)}
                    className="mt-1"
                    placeholder="(11) 99999-9999"
                  />
                </div>

                <div>
                  <Label htmlFor="respondent_document">Documento do Requerido</Label>
                  <Input
                    id="respondent_document"
                    value={editingLead.respondent_document || ''}
                    onChange={e => handleFieldChange('respondent_document', e.target.value)}
                    className="mt-1"
                    placeholder="CPF ou CNPJ"
                  />
                </div>
              </div>

              {/* Seção do Conflito */}
              <div className="space-y-4 md:col-span-2">
                <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">
                  Informações do Conflito
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="conflict_type">Tipo de Conflito *</Label>
                    <select
                      id="conflict_type"
                      value={editingLead.conflict_type || ''}
                      onChange={e => handleFieldChange('conflict_type', e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="">Selecione o tipo</option>
                      <option value="FAMILY">Família</option>
                      <option value="DEBT">Dívida</option>
                      <option value="CONDOMINIUM">Condomínio</option>
                      <option value="CONSUMER">Consumidor</option>
                      <option value="LABOR">Trabalhista</option>
                      <option value="BUSINESS">Empresarial</option>
                      <option value="CONTRACTUAL">Contratual</option>
                      <option value="OTHER">Outro</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="cause_value">Valor da Causa</Label>
                    <Input
                      id="cause_value"
                      type="text"
                      value={
                        editingLead.cause_value && typeof editingLead.cause_value === 'number'
                          ? convertAmericanToBrazilian(editingLead.cause_value)
                          : ''
                      }
                      onChange={e => {
                        console.log('🔍 DEBUG - Input onChange:');
                        console.log('Valor digitado:', e.target.value);
                        const brazilianValue = e.target.value;
                        const americanValue = convertBrazilianToAmerican(brazilianValue);
                        console.log('Valor americano:', americanValue);
                        const numericValue = parseFloat(americanValue) || 0;
                        console.log('Valor numérico:', numericValue);
                        handleFieldChange('cause_value', numericValue);
                      }}
                      className="mt-1"
                      placeholder="0,00"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Descrição do Conflito *</Label>
                  <Textarea
                    id="description"
                    value={editingLead.description || ''}
                    onChange={e => handleFieldChange('description', e.target.value)}
                    className="mt-1 h-24"
                    placeholder="Descreva os detalhes do conflito..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <select
                      id="status"
                      value={editingLead.status || ''}
                      onChange={e => handleFieldChange('status', e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="PENDING">Pendente</option>
                      <option value="CONFIRMED">Confirmado</option>
                      <option value="DISCARDED">Descartado</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="resolution_type">Tipo de Resolução</Label>
                    <select
                      id="resolution_type"
                      value={editingLead.resolution_type || ''}
                      onChange={e => handleFieldChange('resolution_type', e.target.value)}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="MEDIATION">Mediação</option>
                      <option value="ARBITRATION">Arbitragem</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Botões */}
            <div className="flex justify-end space-x-3 mt-6 pt-4 border-t">
              <button
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded"
                onClick={closeEditModal}
                disabled={isEditLoading}
              >
                Cancelar
              </button>
              <button
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded"
                onClick={handleUpdateLead}
                disabled={isEditLoading}
              >
                {isEditLoading ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Descrição */}
      <Dialog open={showDescriptionModal} onOpenChange={setShowDescriptionModal}>
        <DialogContent className="max-w-3xl bg-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-gray-900">
              Descrição do Conflito
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Descrição completa do conflito registrado.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-6">
            <div className="bg-white border border-gray-200 rounded-lg p-6 max-h-96 overflow-y-auto">
              <p className="text-gray-800 whitespace-pre-wrap text-sm leading-relaxed">
                {selectedDescription}
              </p>
            </div>
          </div>
          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={closeDescriptionModal} className="px-6 py-2">
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedContractLead && (
        <ContractEditor
          open={!!selectedContractLead}
          onClose={() => setSelectedContractLead(null)}
          lead={selectedContractLead}
        />
      )}

      {/* Modal de Documentos */}
      <DocumentsModal
        open={showDocumentsModal}
        onOpenChange={setShowDocumentsModal}
        leadId={selectedLeadForDocuments?.id}
        leadData={
          selectedLeadForDocuments
            ? {
                document_urls: selectedLeadForDocuments.document_urls,
              }
            : undefined
        }
        title="Gerenciar Documentos"
        description={
          selectedLeadForDocuments
            ? `Lead: ${selectedLeadForDocuments.claimant_name} - ${selectedLeadForDocuments.claimant_email}`
            : undefined
        }
      />

      {/* Modal de Envio de Email */}
      {showEmailModal && selectedLeadForEmail && (
        <Dialog open={showEmailModal} onOpenChange={closeEmailModal}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto scrollbar-gradient">
            <DialogHeader>
              <DialogTitle>
                Enviar{' '}
                {emailAction === 'term'
                  ? 'Termo'
                  : emailAction === 'contract'
                    ? 'Contrato'
                    : 'Acordo'}{' '}
                - {selectedLeadForEmail.applicant_name || selectedLeadForEmail.claimant_name}
              </DialogTitle>
              <DialogDescription>
                Selecione um template e envie o email para o destinatário.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Seleção de Template */}
              <TemplateSelector
                templates={templates}
                selectedTemplate={selectedTemplate}
                onTemplateSelect={setSelectedTemplate}
                loading={templatesLoading}
                error={templatesError}
                title={`Template de ${
                  emailAction === 'term'
                    ? 'Termo'
                    : emailAction === 'contract'
                      ? 'Contrato'
                      : 'Acordo'
                }`}
              />

              {/* Editor de Email */}
              {selectedTemplate && (
                <div className="space-y-4">
                  {/* Seleção de Destinatários */}
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-medium mb-3">Selecionar Destinatários:</h4>
                    <RadioGroup
                      value={selectedRecipients}
                      onValueChange={(value: 'claimant' | 'respondent' | 'both') =>
                        setSelectedRecipients(value)
                      }
                      className="space-y-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="claimant" id="claimant" />
                        <Label htmlFor="claimant" className="flex-1">
                          <div className="flex justify-between items-center">
                            <span>SOLICITANTE</span>
                            <span className="text-sm text-gray-600">
                              {selectedLeadForEmail.applicant_name ||
                                selectedLeadForEmail.claimant_name ||
                                'Nome não informado'}{' '}
                              (
                              {selectedLeadForEmail.applicant_email ||
                                selectedLeadForEmail.claimant_email ||
                                'Email não informado'}
                              )
                            </span>
                          </div>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="respondent" id="respondent" />
                        <Label htmlFor="respondent" className="flex-1">
                          <div className="flex justify-between items-center">
                            <span>REQUERENTE</span>
                            <span className="text-sm text-gray-600">
                              {selectedLeadForEmail.claimant_name || 'Nome não informado'} (
                              {selectedLeadForEmail.claimant_email || 'Email não informado'})
                            </span>
                          </div>
                        </Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="both" id="both" />
                        <Label htmlFor="both" className="flex-1">
                          <div className="flex justify-between items-center">
                            <span>AMBOS</span>
                            <span className="text-sm text-gray-600">SOLICITANTE e REQUERENTE</span>
                          </div>
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Informações do Template */}
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">Template Selecionado:</h4>
                    <p>{selectedTemplate.name}</p>
                    <p className="text-sm text-gray-600">{selectedTemplate.subject}</p>
                  </div>

                  {/* Preview dos Destinatários */}
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-medium mb-2">Destinatários Selecionados:</h4>
                    {selectedRecipients === 'claimant' &&
                      (selectedLeadForEmail.applicant_email ||
                        selectedLeadForEmail.claimant_email) && (
                        <p>
                          ✅{' '}
                          {selectedLeadForEmail.applicant_name ||
                            selectedLeadForEmail.claimant_name ||
                            'Solicitante'}{' '}
                          (
                          {selectedLeadForEmail.applicant_email ||
                            selectedLeadForEmail.claimant_email}
                          )
                        </p>
                      )}
                    {selectedRecipients === 'respondent' && selectedLeadForEmail.claimant_email && (
                      <p>
                        ✅ {selectedLeadForEmail.claimant_name || 'Requerente'} (
                        {selectedLeadForEmail.claimant_email})
                      </p>
                    )}
                    {selectedRecipients === 'both' && (
                      <div className="space-y-1">
                        {(selectedLeadForEmail.applicant_email ||
                          selectedLeadForEmail.claimant_email) && (
                          <p>
                            ✅{' '}
                            {selectedLeadForEmail.applicant_name ||
                              selectedLeadForEmail.claimant_name ||
                              'Solicitante'}{' '}
                            (
                            {selectedLeadForEmail.applicant_email ||
                              selectedLeadForEmail.claimant_email}
                            )
                          </p>
                        )}
                        {selectedLeadForEmail.claimant_email && (
                          <p>
                            ✅ {selectedLeadForEmail.claimant_name || 'Requerente'} (
                            {selectedLeadForEmail.claimant_email})
                          </p>
                        )}
                        {!(
                          selectedLeadForEmail.applicant_email ||
                          selectedLeadForEmail.claimant_email
                        ) &&
                          !selectedLeadForEmail.claimant_email && (
                            <p className="text-red-600">⚠️ Nenhum email disponível para envio</p>
                          )}
                      </div>
                    )}
                    {((selectedRecipients === 'claimant' &&
                      !(
                        selectedLeadForEmail.applicant_email || selectedLeadForEmail.claimant_email
                      )) ||
                      (selectedRecipients === 'respondent' &&
                        !selectedLeadForEmail.claimant_email)) && (
                      <p className="text-red-600">
                        ⚠️ Email não informado para o destinatário selecionado
                      </p>
                    )}
                  </div>

                  {/* Configuração de Dados do Contrato (apenas para contratos) */}
                  {emailAction === 'contract' && (
                    <div className="p-4 bg-purple-50 rounded-lg">
                      <h4 className="font-medium mb-3">Configuração dos Dados do Contrato:</h4>

                      <RadioGroup
                        value={contractDataMode}
                        onValueChange={(value: 'individual' | 'unified') =>
                          setContractDataMode(value)
                        }
                        className="space-y-3"
                      >
                        <div className="flex items-start space-x-2">
                          <RadioGroupItem value="individual" id="individual" />
                          <Label htmlFor="individual" className="flex-1">
                            <div>
                              <span className="font-medium">Dados Individuais</span>
                              <p className="text-sm text-gray-600 mt-1">
                                Cada destinatário recebe o contrato com seus próprios dados como
                                SOLICITANTE. O contrato será personalizado para cada pessoa.
                              </p>
                            </div>
                          </Label>
                        </div>

                        <div className="flex items-start space-x-2">
                          <RadioGroupItem value="unified" id="unified" />
                          <Label htmlFor="unified" className="flex-1">
                            <div>
                              <span className="font-medium">Dados Unificados</span>
                              <p className="text-sm text-gray-600 mt-1">
                                Todos os destinatários recebem o mesmo contrato com dados de uma
                                fonte específica.
                              </p>
                            </div>
                          </Label>
                        </div>
                      </RadioGroup>

                      {/* Seleção da fonte de dados (apenas no modo unificado) */}
                      {contractDataMode === 'unified' && (
                        <div className="mt-4 p-3 bg-white rounded border">
                          <h5 className="font-medium mb-2">Fonte dos Dados do Contrato:</h5>
                          <RadioGroup
                            value={unifiedDataSource}
                            onValueChange={(value: 'claimant' | 'respondent') =>
                              setUnifiedDataSource(value)
                            }
                            className="space-y-2"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="claimant" id="source-claimant" />
                              <Label htmlFor="source-claimant" className="flex-1">
                                <div className="flex justify-between items-center">
                                  <span>SOLICITANTE</span>
                                  <span className="text-sm text-gray-600">
                                    {selectedLeadForEmail.applicant_name ||
                                      selectedLeadForEmail.claimant_name ||
                                      'Nome não informado'}
                                  </span>
                                </div>
                              </Label>
                            </div>

                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="respondent" id="source-respondent" />
                              <Label htmlFor="source-respondent" className="flex-1">
                                <div>
                                  <div className="flex justify-between items-center">
                                    <span>REQUERENTE</span>
                                    <span className="text-sm text-gray-600">
                                      {selectedLeadForEmail.claimant_name || 'Nome não informado'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-500 mt-1">
                                    O requerente será o "REQUERENTE" no contrato
                                  </p>
                                </div>
                              </Label>
                            </div>
                          </RadioGroup>
                        </div>
                      )}

                      {/* Preview da configuração */}
                      <div className="mt-3 p-3 bg-blue-50 rounded">
                        <h5 className="font-medium mb-1">Resumo da Configuração:</h5>
                        {contractDataMode === 'individual' ? (
                          <p className="text-sm text-gray-700">
                            📄 Cada destinatário receberá um contrato personalizado com seus
                            próprios dados.
                          </p>
                        ) : (
                          <p className="text-sm text-gray-700">
                            📄 Todos receberão o mesmo contrato com dados de{' '}
                            <strong>
                              {unifiedDataSource === 'claimant'
                                ? selectedLeadForEmail.applicant_name ||
                                  selectedLeadForEmail.claimant_name ||
                                  'Solicitante'
                                : selectedLeadForEmail.claimant_name || 'Requerente'}
                            </strong>
                            .
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={closeEmailModal}>
                      Cancelar
                    </Button>
                    <Button
                      onClick={() => {
                        console.log('🔄 Botão clicado, emailModalLoading:', emailModalLoading);
                        handleEmailSent({
                          template: selectedTemplate,
                          lead: selectedLeadForEmail,
                          recipients: [], // Será preenchido na função handleEmailSent
                          subject: selectedTemplate.subject,
                          body: selectedTemplate.body,
                        });
                      }}
                      disabled={
                        emailModalLoading ||
                        (selectedRecipients === 'claimant' &&
                          !(
                            selectedLeadForEmail.applicant_email ||
                            selectedLeadForEmail.claimant_email
                          )) ||
                        (selectedRecipients === 'respondent' &&
                          !selectedLeadForEmail.claimant_email) ||
                        (selectedRecipients === 'both' &&
                          !(
                            selectedLeadForEmail.applicant_email ||
                            selectedLeadForEmail.claimant_email
                          ) &&
                          !selectedLeadForEmail.claimant_email)
                      }
                    >
                      Enviar Email
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Overlay de Loading Elegante */}
            {emailModalLoading && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50 rounded-lg">
                <div className="flex flex-col items-center space-y-4 p-8 bg-white rounded-2xl shadow-2xl border border-gray-100">
                  <div className="relative">
                    <div className="w-12 h-12 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                    <div
                      className="absolute inset-0 w-12 h-12 border-4 border-transparent border-t-blue-400 rounded-full animate-spin"
                      style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}
                    ></div>
                  </div>
                  <div className="text-center">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">Enviando Email</h3>
                    <p className="text-sm text-gray-600">Gerando PDF e enviando contrato...</p>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

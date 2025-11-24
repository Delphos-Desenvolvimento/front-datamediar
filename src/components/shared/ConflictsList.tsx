import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { usePermissions } from '@/hooks/usePermissions';
import { useNotifications } from '@/hooks/useNotifications';
import { PERMISSIONS } from '@/utils/permissions';
import ConflictModal from './ConflictModal';
import ConflictsFilters, { FilterState } from './ConflictsFilters';
import ConflictsStats from './ConflictsStats';
import Pagination from './Pagination';
import toast from 'react-hot-toast';
import api from '@/services/api';
import { getPriorityRole } from '@/utils/roleUtils';
import {
  Eye,
  Mail,
  FileText,
  FileSignature,
  Loader2,
  Trash2,
  UserPlus,
  CreditCard,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DocumentsModal } from '@/components/Common/Documents/DocumentsModal';
import { useTemplateSelector } from '@/hooks/useTemplateSelector';
import { TemplateSelector } from '@/components/Email/TemplateSelector';
import { replaceTemplatePlaceholders } from '@/utils/templateUtils';
import { useEmailWithAttachment } from '@/hooks/useEmailWithAttachment';
import { useHeaderConfig } from '@/hooks/useHeaderConfig';
import { useSessions } from '@/hooks/useSessions';
import { SessionModal } from './SessionModal';
import { SessionTimeline } from './SessionTimeline';
import { AssignConflictModal } from './AssignConflictModal';
import { PaymentModal } from './PaymentModal';
import { Session, SESSION_TYPE_LABELS, SESSION_STATUS_LABELS } from '@/types/session';
import { formatDate, formatTime } from '@/utils/date';
import { Calendar, Clock, Plus, Edit, Play, CheckCircle, X } from 'lucide-react';

export interface ConflictDocument {
  id: string;
  name: string;
  url: string;
  type?: string;
  size?: number;
  uploaded_at: string;
}

export interface ConflictParty {
  id: string;
  conflict_id: string;
  user_id: string;
  role: 'CLAIMANT' | 'RESPONDENT' | 'APPLICANT';
  user: {
    id: string;
    email: string;
    profile?: {
      id: string;
      name: string;
      document?: string;
      phones?: Array<{
        id: string;
        number: string;
        type: string;
        is_primary: boolean;
      }>;
    };
  };
}

export interface Chamber {
  id: string;
  name: string;
  description: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  cnpj: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Conflict {
  id: string;
  status: 'UNDER_ANALYSIS' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CLOSED';
  conflict_type:
    | 'FAMILY'
    | 'DEBT'
    | 'CONDOMINIUM'
    | 'CONSUMER'
    | 'LABOR'
    | 'BUSINESS'
    | 'CONTRACTUAL'
    | 'OTHER';
  description: string;
  created_at: string;
  updated_at: string;
  submitted_by_id: string;
  applicant_id?: string;
  claimant_id?: string;
  respondent_id?: string;
  chamber_id: string;
  cause_value?: number;
  has_judicial_process: boolean;
  judicial_process_info?: string;
  audience_time_preference?: string;
  terms_accepted: boolean;
  process_number?: string; // Número do processo gerado automaticamente
  resolution_type?: 'MEDIATION' | 'ARBITRATION'; // Tipo de resolução

  // Novos campos da estrutura atualizada
  documents?: ConflictDocument[];
  chamber?: Chamber;
  submitted_by?: {
    id: string;
    email: string;
    profile?: {
      name: string;
      phones?: Array<{
        number: string;
        type: string;
      }>;
    };
  };
  parties?: ConflictParty[];

  // Campos legados para compatibilidade
  claimant_name?: string;
  claimant_email?: string;
  claimant_whatsapp?: string;
  claimant_document?: string;
  respondent_name?: string;
  respondent_email?: string;
  respondent_whatsapp?: string;
  respondent_document_type?: 'CPF' | 'CNPJ';
  respondent_document?: string;
}

interface ConflictsListProps {
  title?: string;
  showAddButton?: boolean;
  filterByUser?: boolean;
  role?: string;
  emptyStateMessage?: string;
  className?: string;
  // Novas props para suporte multi-câmara
  chamberId?: string; // ID da câmara específica para filtrar conflitos
  showChamberFilter?: boolean; // Se deve mostrar filtro de câmaras
  allowAllChambers?: boolean; // Se permite visualizar conflitos de todas as câmaras (apenas para MASTER)
}

// Funções auxiliares para formatação
function formatCPF(cpf: string) {
  const cleaned = cpf.replace(/\D/g, '');
  return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

function formatCNPJ(cnpj: string) {
  const cleaned = cnpj.replace(/\D/g, '');
  return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

function formatPhone(phone: string) {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  } else if (cleaned.length === 10) {
    return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  }
  return phone;
}
function formatCurrency(value?: number) {
  if (value == null) return 'R$ 0,00';
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function formatDateLocal(date: string) {
  return new Date(date).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function truncateText(text: string, maxLength: number = 100) {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

function translateConflictType(type: string) {
  const map: Record<string, string> = {
    FAMILY: 'Família',
    DEBT: 'Dívida',
    CONDOMINIUM: 'Condomínio',
    CONSUMER: 'Consumidor',
    LABOR: 'Trabalhista',
    BUSINESS: 'Empresarial',
    CONTRACTUAL: 'Contratual',
    OTHER: 'Outro',
  };
  return map[type] || type;
}

// Funções auxiliares para trabalhar com parties
function getPartyByRole(
  conflict: Conflict,
  role: 'CLAIMANT' | 'RESPONDENT' | 'APPLICANT' | 'MEDIATOR' | 'ARBITRATOR',
) {
  if (!conflict.parties) return null;
  return conflict.parties.find(party => party.role === role) || null;
}

function getClaimant(conflict: Conflict) {
  // Primeiro tenta buscar na estrutura de parties
  const partyClaimant = getPartyByRole(conflict, 'CLAIMANT');
  if (partyClaimant) {
    return partyClaimant;
  }

  // Se não encontrar, cria um objeto com os dados legados
  if (conflict.claimant_name || conflict.claimant_id) {
    return {
      id: conflict.claimant_id || '',
      conflict_id: conflict.id,
      user_id: conflict.claimant_id || '',
      role: 'CLAIMANT' as const,
      user: {
        id: conflict.claimant_id || '',
        email: conflict.claimant_email || '', // Usar email do usuário logado se disponível
        profile: {
          id: conflict.claimant_id || '',
          name: conflict.claimant_name || '',
          document: conflict.claimant_document || '', // Usar documento do usuário logado se disponível
          phones: conflict.claimant_whatsapp
            ? [
                {
                  id: '',
                  profile_id: '',
                  type: 'MOBILE' as const,
                  number: conflict.claimant_whatsapp,
                  is_primary: true,
                  created_at: new Date(),
                },
              ]
            : [],
        },
      },
    };
  }

  return null;
}

function getRespondent(conflict: Conflict) {
  // PRIORIZAR DADOS DAS PARTIES (que incluem múltiplos WhatsApps)
  const partyRespondent = getPartyByRole(conflict, 'RESPONDENT');

  if (partyRespondent) {
    return partyRespondent;
  }

  // Fallback para campos legados apenas se não há party RESPONDENT
  if (conflict.respondent_name !== undefined || conflict.respondent_id !== undefined) {
    return {
      id: conflict.respondent_id || '',
      conflict_id: conflict.id,
      user_id: conflict.respondent_id || '',
      role: 'RESPONDENT' as const,
      user: {
        id: conflict.respondent_id || '',
        email: conflict.respondent_email || '',
        profile: {
          id: conflict.respondent_id || '',
          name: conflict.respondent_name || '',
          document: conflict.respondent_document || '',
          phones: conflict.respondent_whatsapp
            ? [
                {
                  id: '',
                  profile_id: '',
                  type: 'MOBILE' as const,
                  number: conflict.respondent_whatsapp,
                  is_primary: true,
                  created_at: new Date(),
                },
              ]
            : [],
        },
      },
    };
  }

  return null;
}

function getApplicant(conflict: Conflict) {
  return getPartyByRole(conflict, 'APPLICANT');
}

function getPartyName(party: ConflictParty | null) {
  if (!party) return 'Não informado';
  return party.user.profile?.name || party.user.email || 'Não informado';
}

function getPartyEmail(party: ConflictParty | null) {
  if (!party) return '';
  return party.user.email || '';
}

function getPartyPhone(party: ConflictParty | null) {
  if (!party?.user.profile?.phones) return '';
  const primaryPhone = party.user.profile.phones.find(phone => phone.is_primary);
  return primaryPhone?.number || party.user.profile.phones[0]?.number || '';
}

// Função utilitária para montar a URL do documento
function getDocumentUrl(url: string) {
  if (!url) return '#';

  // Se é um documento base64, retornar a URL diretamente
  if (url.startsWith('data:')) {
    return url;
  }

  // Se já é uma URL completa, retornar como está
  if (url.startsWith('http')) {
    return url;
  }

  // Construir URL para arquivos físicos
  const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000')?.replace(/\/api$/, '');

  if (url.startsWith('/uploads/')) {
    return `${baseUrl}${url}`;
  }

  return `${baseUrl}/uploads/documents/${url}`;
}

// Função para traduzir o status do conflito
function getStatusLabel(status: string) {
  switch (status) {
    case 'UNDER_ANALYSIS':
      return 'Em Análise';
    case 'PENDING':
      return 'Pendência';
    case 'IN_PROGRESS':
      return 'Em Andamento';
    case 'COMPLETED':
      return 'Concluído';
    case 'CLOSED':
      return 'Encerrado';
    default:
      return status;
  }
}
// Função para cor de fundo do status
function getStatusColor(status: string) {
  switch (status) {
    case 'UNDER_ANALYSIS':
      return 'bg-blue-100 text-blue-700';
    case 'PENDING':
      return 'bg-yellow-100 text-yellow-700';
    case 'IN_PROGRESS':
      return 'bg-purple-100 text-purple-700';
    case 'COMPLETED':
      return 'bg-green-100 text-green-700';
    case 'CLOSED':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

// Função para exibir múltiplos WhatsApps
function getMultipleWhatsApps(party: any, fallbackWhatsapp?: string): string[] {
  console.log('🔍 getMultipleWhatsApps - party:', party);
  console.log('🔍 getMultipleWhatsApps - phones:', party?.user?.profile?.phones);

  if (party?.user?.profile?.phones) {
    const mobilePhones = party.user.profile.phones
      .filter(phone => phone.type === 'MOBILE')
      .map(phone => phone.number);
    console.log('🔍 getMultipleWhatsApps - mobilePhones:', mobilePhones);
    if (mobilePhones.length > 0) {
      return mobilePhones;
    }
  }

  // Fallback para campo legado
  if (fallbackWhatsapp && fallbackWhatsapp.trim()) {
    console.log('🔍 getMultipleWhatsApps - usando fallback:', fallbackWhatsapp);
    return [fallbackWhatsapp];
  }

  console.log('🔍 getMultipleWhatsApps - nenhum WhatsApp encontrado');
  return [];
}

export default function ConflictsList({
  title = 'Meus Conflitos',
  showAddButton = true,
  filterByUser = true,
  role,
  emptyStateMessage = 'Nenhum conflito encontrado',
  className = '',
  chamberId, // Adicionado para suporte multi-câmara
  showChamberFilter = false, // Adicionado para suporte multi-câmara
  allowAllChambers = false, // Adicionado para suporte multi-câmara
}: ConflictsListProps) {
  const [conflicts, setConflicts] = useState<Conflict[]>([]);
  const [allConflictsForStats, setAllConflictsForStats] = useState<Conflict[]>([]);
  // ✅ NOVO: Estado para dados agregados do backend
  const [aggregatedStats, setAggregatedStats] = useState<{
    total: number;
    total_value: number;
    by_status: { [key: string]: number };
    by_type: { [key: string]: number };
  } | null>(null);

  // ✅ OTIMIZAÇÃO: Cache para evitar requisições desnecessárias
  const [cacheKey, setCacheKey] = useState<string>('');

  // ✅ OTIMIZAÇÃO: Cache para documentos carregados sob demanda
  const [loadedDocuments, setLoadedDocuments] = useState<Set<string>>(new Set());

  // ✅ OTIMIZAÇÃO: Estado para indicar carregamento de documentos específicos
  const [loadingDocuments, setLoadingDocuments] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Carregando conflitos...');

  // ✅ OTIMIZAÇÃO: Estado para carregamento progressivo
  const [progressiveLoading, setProgressiveLoading] = useState(false);

  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10); // ✅ OTIMIZAÇÃO: Padrão de 10 itens por página
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingConflict, setEditingConflict] = useState<Conflict | null>(null);
  const [expandedConflicts, setExpandedConflicts] = useState<Set<string>>(new Set());
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [showDescriptionModal, setShowDescriptionModal] = useState(false);
  const [selectedDescription, setSelectedDescription] = useState('');

  // Estado para gerenciar câmaras
  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [selectedChamberId, setSelectedChamberId] = useState<string>(chamberId || '');

  // Estados para envio de emails
  const [emailAction, setEmailAction] = useState<'term' | 'contract' | 'agreement' | null>(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedConflictForEmail, setSelectedConflictForEmail] = useState<Conflict | null>(null);

  // Estados para gerenciamento de sessões
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [selectedConflictForSession, setSelectedConflictForSession] = useState<Conflict | null>(
    null,
  );
  const [editingSession, setEditingSession] = useState<Session | null>(null);

  // Estados para distribuição de processos
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedConflictForAssign, setSelectedConflictForAssign] = useState<Conflict | null>(null);

  // Estados para pagamentos
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  // Estados para filtros
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    status: 'ALL',
    conflictType: 'ALL',
    dateRange: { from: undefined, to: undefined },
    datePreset: 'ALL',
  });
  const [selectedConflictForPayment, setSelectedConflictForPayment] = useState<Conflict | null>(
    null,
  );

  // Estado para controlar o modal de documentos
  const [showDocumentsModal, setShowDocumentsModal] = useState(false);
  const [selectedConflictForDocuments, setSelectedConflictForDocuments] = useState<Conflict | null>(
    null,
  );

  const openDocumentsModal = async (e: React.MouseEvent, conflict: Conflict) => {
    e.stopPropagation();

    // ✅ OTIMIZAÇÃO: Carregar documentos apenas quando necessário (Lazy Loading)
    if (!loadedDocuments.has(conflict.id) && !loadingDocuments.has(conflict.id)) {
      try {
        // Indicar que está carregando documentos para este conflito
        setLoadingDocuments(prev => new Set([...prev, conflict.id]));
        setLoadingMessage('Carregando documentos...');

        const response = await api.get(`/conflicts/${conflict.id}/documents`);

        // Atualizar o conflito com os documentos carregados
        setConflicts(prev =>
          prev.map(c => (c.id === conflict.id ? { ...c, documents: response.data } : c)),
        );

        // Marcar como carregado para evitar requisições futuras
        setLoadedDocuments(prev => new Set([...prev, conflict.id]));

        setLoadingMessage('');
      } catch (error) {
        console.error('Erro ao carregar documentos:', error);
        toast.error('Erro ao carregar documentos');
        setLoadingMessage('');
      } finally {
        // Remover do estado de carregamento
        setLoadingDocuments(prev => {
          const newSet = new Set(prev);
          newSet.delete(conflict.id);
          return newSet;
        });
      }
    }

    // Usar o conflito atualizado com documentos se já foram carregados
    const conflictWithDocuments = conflicts.find(c => c.id === conflict.id) || conflict;
    setSelectedConflictForDocuments(conflictWithDocuments);
    setShowDocumentsModal(true);
  };

  const closeDocumentsModal = () => {
    setShowDocumentsModal(false);
    setSelectedConflictForDocuments(null);
  };

  const { user } = useAuthStore();

  const { hasPermission, userPermissions } = usePermissions();
  const { showPermissionError } = useNotifications();

  const priorityRole = getPriorityRole(user);

  // Debug do usuário e role
  console.log('🔍 User Debug:', {
    user: user?.email,
    role: user?.role,
    conflict_role: user?.conflict_role,
    priorityRole,
    is_active: user?.is_active,
  });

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
    conflictType: selectedConflictForEmail?.conflict_type,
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
  const { headerConfig } = useHeaderConfig(selectedChamberId);

  // Hook para gerenciar sessões de todos os conflitos
  const {
    sessions: conflictSessions,
    loading: sessionsLoading,
    error: sessionsError,
    createSession,
    updateSession,
    deleteSession,
    startSession,
    completeSession,
    cancelSession,
    getSessionsForConflict,
  } = useSessions({ autoLoad: true }); // Carregar todas as sessões automaticamente

  // Estado para controlar quais conflitos têm suas sessões carregadas
  const [loadedSessionsForConflicts, setLoadedSessionsForConflicts] = useState<Set<string>>(
    new Set(),
  );

  // Otimizar verificações de permissões com useMemo
  const permissions = useMemo(() => {
    const canCreateConflict = hasPermission(PERMISSIONS.CASES_CREATE);
    const canEditConflict = hasPermission(PERMISSIONS.CASES_EDIT);
    const canDeleteConflict = hasPermission(PERMISSIONS.CASES_DELETE);
    const canViewDetails = hasPermission(PERMISSIONS.CASES_VIEW_DETAILS);
    const canViewConflicts = hasPermission(PERMISSIONS.CASES_VIEW);
    const canManageConflicts = hasPermission(PERMISSIONS.CASES_MANAGE);

    // Permissões específicas para envio de emails
    const canSendTerm = hasPermission(PERMISSIONS.EMAILS_SEND_TERM);
    const canSendContract = hasPermission(PERMISSIONS.EMAILS_SEND_CONTRACT);
    const canSendAgreement = hasPermission(PERMISSIONS.EMAILS_SEND_AGREEMENT);

    // ADMIN sempre pode gerenciar conflitos - override das permissões
    const canEditConflictWithRole = priorityRole === 'ADMIN' ? true : canEditConflict;
    const canDeleteConflictWithRole = priorityRole === 'ADMIN' ? true : canDeleteConflict;

    // Permitir acesso para usuários com conflict_role CLAIMANT, RESPONDENT, MEDIATOR, ARBITRATOR ou ADMIN
    const hasConflictRole =
      priorityRole === 'CLAIMANT' ||
      priorityRole === 'RESPONDENT' ||
      priorityRole === 'MEDIATOR' ||
      priorityRole === 'ARBITRATOR' ||
      priorityRole === 'ADMIN';

    // ADMIN sempre pode ver conflitos, outros precisam de permissão específica
    const canViewConflictsWithRole =
      priorityRole === 'ADMIN' ? true : canViewConflicts || hasConflictRole;

    // ADMIN sempre pode ver detalhes dos conflitos
    const canViewDetailsWithRole = priorityRole === 'ADMIN' ? true : canViewDetails;

    return {
      canCreateConflict,
      canEditConflict,
      canDeleteConflict,
      canViewDetails,
      canViewConflicts,
      canManageConflicts,
      canEditConflictWithRole,
      canDeleteConflictWithRole,
      hasConflictRole,
      canViewConflictsWithRole,
      canViewDetailsWithRole,
      canSendTerm,
      canSendContract,
      canSendAgreement,
    };
  }, [hasPermission, priorityRole]);

  // Fechar dropdown quando clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openDropdownId && !(event.target as Element).closest('.dropdown-container')) {
        setOpenDropdownId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openDropdownId]);

  // Debug: Log das configurações do cabeçalho
  // Header config and chamber selection

  // Estado para controlar loading dos botões individuais
  const [loadingButtons, setLoadingButtons] = useState<Record<string, boolean>>({});

  // Estados para modal de exclusão
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedConflictForDelete, setSelectedConflictForDelete] = useState<Conflict | null>(null);

  // Função para gerar chave do botão
  const getButtonKey = (conflictId: string, action: string) => `${conflictId}-${action}`;

  // Permissions debug removed for performance

  // Função para buscar câmaras
  const fetchChambers = async () => {
    try {
      const response = await api.get('/chambers');
      setChambers(response.data);
    } catch (error) {
      console.error('Erro ao buscar câmaras:', error);
      toast.error('Erro ao carregar câmaras.');
    }
  };

  // ✅ OTIMIZAÇÃO: Calcular estatísticas localmente dos dados já carregados
  const calculatedStats = useMemo(() => {
    if (!conflicts.length) return { total: 0, pending: 0, completed: 0, underAnalysis: 0 };

    return {
      total: conflicts.length,
      pending: conflicts.filter(c => c.status === 'PENDING').length,
      completed: conflicts.filter(c => c.status === 'COMPLETED').length,
      underAnalysis: conflicts.filter(c => c.status === 'UNDER_ANALYSIS').length,
      byType: conflicts.reduce(
        (acc, conflict) => {
          acc[conflict.conflict_type] = (acc[conflict.conflict_type] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      ),
    };
  }, [conflicts]);

  // ✅ OTIMIZAÇÃO: Função para buscar estatísticas otimizadas
  const fetchConflictsStats = useCallback(async () => {
    if (!user?.id) {
      setAllConflictsForStats([]);
      setAggregatedStats(null);
      return;
    }

    try {
      const endpoint = '/conflicts/stats?';
      const params = new URLSearchParams();

      // Aplicar filtros baseados no role do usuário
      if (priorityRole === 'MEDIATOR') {
        params.append('mediator_id', user.id);
      } else if (priorityRole === 'ARBITRATOR') {
        params.append('arbitrator_id', user.id);
      } else if (priorityRole === 'APPLICANT') {
        params.append('applicant_id', user.id);
      } else if (priorityRole === 'ADMIN') {
        // ADMIN vê todos os conflitos da câmara associada
        const targetChamberId = selectedChamberId || user.chamber_id;
        if (targetChamberId) {
          params.append('chamber_id', targetChamberId);
        }
      } else if (priorityRole === 'MASTER') {
        // MASTER vê todos os conflitos de todas as câmaras por padrão
        // Só filtra por câmara específica se selectedChamberId estiver definido
        if (selectedChamberId) {
          params.append('chamber_id', selectedChamberId);
        }
        // Se não há selectedChamberId, MASTER vê TODOS os conflitos (sem filtros)
      } else {
        // Para outros roles, aplicar filtros específicos
        if (filterByUser && user) {
          if (role === 'RESPONDENT') {
            params.append('respondent_id', user.id);
          } else if (role === 'CLAIMANT') {
            params.append('claimant_id', user.id);
          } else if (role === 'APPLICANT') {
            params.append('applicant_id', user.id);
          }
        }
      }

      // Adicionar filtro de câmara se especificado via props
      if (chamberId && !params.has('chamber_id')) {
        params.append('chamber_id', chamberId);
      }

      const fullEndpoint = `${endpoint}${params.toString()}`;

      console.log('🚀 ConflictsList - Buscando estatísticas:', fullEndpoint);

      const response = await api.get(fullEndpoint);

      // Converter estatísticas para formato compatível com ConflictsStats
      const statsData = response.data;

      // ✅ CORREÇÃO: Usar dados do backend diretamente em vez de criar objetos fictícios
      // O backend já calcula corretamente o total_value, então vamos usar ele
      const conflictsForStats: Conflict[] = [];

      // Criar apenas um objeto Conflict representativo com os dados agregados
      // Isso evita duplicação e mantém a quantidade correta
      if (statsData.total > 0) {
        conflictsForStats.push({
          id: 'stats-aggregated',
          status: 'UNDER_ANALYSIS', // Status padrão para dados agregados
          conflict_type: 'FAMILY', // Tipo padrão para dados agregados
          cause_value: statsData.total_value || 0, // Valor total real do backend
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          // Campos obrigatórios do tipo Conflict
          description: 'Dados agregados',
          submitted_by_id: '',
          chamber_id: '',
          has_judicial_process: false,
          terms_accepted: false,
        } as Conflict);
      }

      console.log('🚀 ConflictsList - Estatísticas carregadas:', {
        total: statsData.total,
        conflictsForStats: conflictsForStats.length,
        statsData,
      });

      setAllConflictsForStats(conflictsForStats);
      // ✅ NOVO: Armazenar dados agregados do backend
      setAggregatedStats(statsData);
    } catch (error) {
      console.error('Erro ao buscar estatísticas de conflitos:', error);
      setAllConflictsForStats([]);
      setAggregatedStats(null);
    }
  }, [user?.id, priorityRole, selectedChamberId, filterByUser, role, allowAllChambers, chamberId]);

  // Função para buscar conflitos que pode ser chamada a qualquer momento
  const fetchConflicts = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    // ✅ OTIMIZAÇÃO: Gerar chave de cache para evitar requisições desnecessárias
    const newCacheKey = `${user.id}-${priorityRole}-${selectedChamberId}-${currentPage}-${itemsPerPage}`;
    if (cacheKey === newCacheKey && conflicts.length > 0) {
      // Dados já estão em cache, não fazer nova requisição
      return;
    }

    setLoading(true);
    setLoadingMessage('Carregando conflitos...');
    setCacheKey(newCacheKey);
    // Não limpar dados antigos para evitar flash de recarregamento
    try {
      // ✅ OTIMIZAÇÃO: Usar endpoint otimizado para listagem
      let endpoint = '/conflicts/list'; // Endpoint otimizado sem documentos

      // ✅ FALLBACK: Se endpoint /list não existir, usar /conflicts com parâmetros otimizados

      // Lógica específica para MEDIATOR - listar conflitos onde ele é mediador
      if (priorityRole === 'MEDIATOR') {
        endpoint += `?mediator_id=${user.id}`;
      }
      // Lógica específica para ARBITRATOR - listar conflitos onde ele é árbitro
      else if (priorityRole === 'ARBITRATOR') {
        endpoint += `?arbitrator_id=${user.id}`;
      }
      // Lógica específica para APPLICANT - listar conflitos onde ele é solicitante
      else if (priorityRole === 'APPLICANT') {
        endpoint += `?applicant_id=${user.id}`;
      }
      // Lógica específica para ADMIN - listar todos os conflitos da câmara associada
      else if (priorityRole === 'ADMIN') {
        // Para ADMIN, usar a câmara selecionada ou a câmara associada ao usuário
        const targetChamberId = selectedChamberId || user.chamber_id;

        if (targetChamberId) {
          endpoint += `?chamber_id=${targetChamberId}`;
        } else {
          console.warn('⚠️ ADMIN sem chamber_id associado');
          endpoint += `?submitted_by_id=${user.id}`; // Fallback para conflitos do próprio usuário
        }

        // ADMIN não deve filtrar por usuário específico - deve ver TODOS os conflitos da câmara
        // Só aplicar filtro por usuário se não for ADMIN
        if (filterByUser && priorityRole !== 'ADMIN') {
          if (role === 'RESPONDENT') {
            endpoint += `&respondent_id=${user.id}`;
          } else if (role === 'CLAIMANT') {
            endpoint += `&claimant_id=${user.id}`;
          } else if (role === 'APPLICANT') {
            endpoint += `&applicant_id=${user.id}`;
          } else {
            endpoint += `&submitted_by_id=${user.id}`;
          }
        }
        // ADMIN não deve filtrar por usuário específico - deve ver TODOS os conflitos da câmara
      } else if (priorityRole === 'MASTER') {
        // MASTER vê todos os conflitos de todas as câmaras por padrão
        // Só filtra por câmara específica se selectedChamberId estiver definido
        if (selectedChamberId) {
          endpoint += `?chamber_id=${selectedChamberId}`;
        }
        // Se não há selectedChamberId, MASTER vê TODOS os conflitos (sem filtros)
      } else {
        // Lógica original para outros perfis
        if (filterByUser && user) {
          // Para RESPONDENT, buscar conflitos onde ele é o respondente
          if (role === 'RESPONDENT') {
            endpoint += `?respondent_id=${user.id}`;
          } else if (role === 'CLAIMANT') {
            // Para CLAIMANT, buscar conflitos onde ele é o requerente
            endpoint += `?claimant_id=${user.id}`;
          } else if (role === 'APPLICANT') {
            // Para APPLICANT, buscar conflitos onde ele é o solicitante
            endpoint += `?applicant_id=${user.id}`;
          } else {
            endpoint += `?submitted_by_id=${user.id}`;
          }

          // Adiciona filtro de papel se necessário
          // Removido temporariamente para debug - estava causando problema
          // if (role) {
          //   endpoint += `&role=${role}`;
          // }
        } else if (role) {
          // Se não filtramos por usuário mas temos um papel específico
          // Removido temporariamente para debug - estava causando problema
          // endpoint += `?role=${role}`;
        }
      }

      // Adicionar filtro de câmara se especificado via props
      if (chamberId && !endpoint.includes('chamber_id=')) {
        endpoint += endpoint.includes('?')
          ? `&chamber_id=${chamberId}`
          : `?chamber_id=${chamberId}`;
      }

      // Adicionar parâmetros de paginação ao endpoint
      const paginationParams = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        sortBy: 'updated_at',
        sortOrder: 'desc',
        // ✅ OTIMIZAÇÃO: Parâmetros agora suportados pelo backend
        lightweight: 'true',
        include_documents: 'false',
        include_photos: 'false',
        // ✅ CORREÇÃO: Excluir conflitos encerrados será feito no frontend
        // exclude_status: 'CLOSED', // Backend não suporta este parâmetro
        // ✅ TESTE: Remover filtro de campos temporariamente para debug
        // fields: 'id,status,conflict_type,cause_value,created_at,updated_at,claimant_name,respondent_name,description,claimant_email,respondent_email,claimant_whatsapp,respondent_whatsapp,claimant_document,respondent_document,applicant_id,claimant_id,respondent_id',
        exclude: 'documents,parties.user.profile.photos,parties.user.photo',
      });

      const fullEndpoint = `${endpoint}${endpoint.includes('?') ? '&' : '?'}${paginationParams.toString()}`;

      // ✅ OTIMIZAÇÃO: Timeout para evitar carregamento muito lento
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos timeout

      try {
        const startTime = Date.now();
        const response = await api.get(fullEndpoint, {
          signal: controller.signal,
          timeout: 10000, // 10 segundos timeout
        });
        const endTime = Date.now();
        const loadTime = endTime - startTime;

        console.log(`🚀 ConflictsList - Carregamento concluído em ${loadTime}ms`);
        console.log(`📊 Dados recebidos: ${JSON.stringify(response.data).length} bytes`);

        clearTimeout(timeoutId);

        // Verificar se a resposta tem estrutura paginada
        if (response.data && response.data.data) {
          // Resposta paginada
          const allConflicts = response.data.data || [];

          // ✅ CORREÇÃO: Filtrar conflitos encerrados no frontend
          const activeConflicts = allConflicts.filter(conflict => conflict.status !== 'CLOSED');

          setConflicts(activeConflicts);
          setTotalPages(response.data.pagination?.totalPages || 0);
          setTotalItems(activeConflicts.length); // Usar contagem filtrada
        } else {
          // Resposta não paginada (fallback para compatibilidade)

          // Garantir que os dados recebidos sejam um array
          if (Array.isArray(response.data)) {
            // ✅ CORREÇÃO: Filtrar conflitos encerrados no frontend
            const activeConflicts = response.data.filter(conflict => conflict.status !== 'CLOSED');

            setConflicts(activeConflicts);
            setTotalPages(1);
            setTotalItems(activeConflicts.length); // Usar contagem filtrada
          } else {
            console.error('Resposta da API não é um array:', response.data);
            toast.error('Formato de dados inválido. Entre em contato com o suporte.');
            setConflicts([]);
            setTotalPages(0);
            setTotalItems(0);
          }
        }
      } catch (error) {
        clearTimeout(timeoutId);

        if (error.name === 'AbortError' || error.code === 'ECONNABORTED') {
          console.error('Timeout ao carregar conflitos - backend muito lento');
          toast.error('Timeout: Backend demorou muito para responder. Tente novamente.');
        } else {
          console.error('Erro ao buscar conflitos:', error);
          toast.error('Erro ao carregar conflitos.');
        }
      } finally {
        setLoading(false);
      }
    } catch (error) {
      console.error('Erro geral ao buscar conflitos:', error);
      toast.error('Erro ao carregar conflitos');
      setLoading(false);
    }
  }, [
    user?.id,
    priorityRole,
    selectedChamberId,
    filterByUser,
    role,
    allowAllChambers,
    chamberId,
    currentPage,
    itemsPerPage,
    cacheKey,
  ]);

  // Funções de paginação
  const handlePageChange = (page: number) => {
    // ✅ OTIMIZAÇÃO: Limpar cache ao mudar página
    setCacheKey('');
    setCurrentPage(page);
  };

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    // ✅ OTIMIZAÇÃO: Limpar cache ao mudar itens por página
    setCacheKey('');
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Resetar para primeira página ao mudar itens por página
  };

  // Função para abrir o modal de edição
  const handleEdit = (conflict: Conflict) => {
    setEditingConflict(conflict);
    setModalOpen(true);
  };

  // Função para alternar o estado de expansão de um conflito
  const toggleConflictExpansion = (conflictId: string) => {
    const newExpanded = new Set(expandedConflicts);
    if (newExpanded.has(conflictId)) {
      newExpanded.delete(conflictId);
    } else {
      newExpanded.add(conflictId);
      // Carregar sessões quando o conflito é expandido
      if (!loadedSessionsForConflicts.has(conflictId)) {
        setLoadedSessionsForConflicts(prev => new Set([...prev, conflictId]));
        // Aqui poderíamos chamar uma função para carregar as sessões específicas
      }
    }
    setExpandedConflicts(newExpanded);
  };

  // Função para verificar se um conflito está expandido
  const isConflictExpanded = (conflictId: string) => {
    return expandedConflicts.has(conflictId);
  };

  const openDescriptionModal = (description: string) => {
    setSelectedDescription(description);
    setShowDescriptionModal(true);
  };

  const closeDescriptionModal = () => {
    setShowDescriptionModal(false);
    setSelectedDescription('');
  };

  // Funções para distribuição de processos
  const openAssignModal = (conflict: Conflict) => {
    setSelectedConflictForAssign(conflict);
    setAssignModalOpen(true);
  };

  const closeAssignModal = () => {
    setAssignModalOpen(false);
    setSelectedConflictForAssign(null);
  };

  const handleAssignSuccess = () => {
    // Recarregar a lista de conflitos após distribuição
    fetchConflicts();
    fetchConflictsStats();
  };

  // Funções para pagamentos
  const openPaymentModal = (conflict: Conflict) => {
    setSelectedConflictForPayment(conflict);
    setPaymentModalOpen(true);
  };

  const closePaymentModal = () => {
    setPaymentModalOpen(false);
    setSelectedConflictForPayment(null);
  };

  // Função para renderizar o responsável pelo conflito
  const getConflictResponsible = (conflict: Conflict) => {
    const mediator = getPartyByRole(conflict, 'MEDIATOR');
    const arbitrator = getPartyByRole(conflict, 'ARBITRATOR');

    if (mediator && arbitrator) {
      return (
        <div className="space-y-2">
          {/* Mediador */}
          <div className="text-sm">
            <div className="font-medium text-gray-900">
              {mediator.user.profile?.name || mediator.user.email}
            </div>
            <div className="text-xs text-gray-500">{mediator.user.email}</div>
            <div className="text-xs text-blue-600 font-medium">(Mediador)</div>
          </div>

          {/* Separador */}
          <div className="border-t border-gray-200"></div>

          {/* Árbitro */}
          <div className="text-sm">
            <div className="font-medium text-gray-900">
              {arbitrator.user.profile?.name || arbitrator.user.email}
            </div>
            <div className="text-xs text-gray-500">{arbitrator.user.email}</div>
            <div className="text-xs text-purple-600 font-medium">(Árbitro)</div>
          </div>
        </div>
      );
    } else if (mediator) {
      return (
        <div className="text-sm">
          <div className="font-medium text-gray-900">
            {mediator.user.profile?.name || mediator.user.email}
          </div>
          <div className="text-xs text-gray-500">{mediator.user.email}</div>
          <div className="text-xs text-blue-600 font-medium">(Mediador)</div>
        </div>
      );
    } else if (arbitrator) {
      return (
        <div className="text-sm">
          <div className="font-medium text-gray-900">
            {arbitrator.user.profile?.name || arbitrator.user.email}
          </div>
          <div className="text-xs text-gray-500">{arbitrator.user.email}</div>
          <div className="text-xs text-purple-600 font-medium">(Árbitro)</div>
        </div>
      );
    } else {
      return <div className="text-sm text-gray-500 italic">Não distribuído</div>;
    }
  };

  // Funções para gerenciar envio de emails
  const handleSendEmail = (action: 'term' | 'contract' | 'agreement') => {
    setEmailAction(action);
    setShowEmailModal(true);
  };

  const handleEmailSent = async (emailData: any) => {
    try {
      if (!selectedTemplate || !selectedConflictForEmail) {
        throw new Error('Template ou conflito não selecionado');
      }

      // Validar se o email não está vazio
      const recipientEmail = getClaimant(selectedConflictForEmail)?.user.email || '';
      if (!recipientEmail || recipientEmail.trim() === '') {
        throw new Error('Email do destinatário não encontrado');
      }

      // Determinar qual chamberId usar
      const effectiveChamberId = chamberId || user?.chamber_id;
      if (!effectiveChamberId) {
        throw new Error('ID da câmara não encontrado');
      }

      // Preparar dados do destinatário
      const recipients = [
        {
          email: recipientEmail,
          name:
            getClaimant(selectedConflictForEmail)?.user.profile?.name ||
            selectedConflictForEmail.claimant_name ||
            '',
        },
      ];

      // Para conflitos, precisamos converter para o formato de Lead
      const leadData = {
        // Dados do requerente (claimant)
        claimant_name:
          getClaimant(selectedConflictForEmail)?.user.profile?.name ||
          selectedConflictForEmail.claimant_name ||
          'Não informado',
        claimant_email: getClaimant(selectedConflictForEmail)?.user.email || 'Não informado',
        claimant_whatsapp: getPartyPhone(getClaimant(selectedConflictForEmail)) || 'Não informado',
        claimant_document: 'Não informado', // Conflitos podem não ter documento do claimant

        // Dados do requerido (respondent)
        respondent_name:
          getRespondent(selectedConflictForEmail)?.user.profile?.name ||
          selectedConflictForEmail.respondent_name ||
          'Não informado',
        respondent_email:
          getRespondent(selectedConflictForEmail)?.user.email ||
          selectedConflictForEmail.respondent_email ||
          'Não informado',
        respondent_whatsapp:
          getPartyPhone(getRespondent(selectedConflictForEmail)) ||
          selectedConflictForEmail.respondent_whatsapp ||
          'Não informado',
        respondent_document: selectedConflictForEmail.respondent_document || 'Não informado',
        respondent_document_type: selectedConflictForEmail.respondent_document_type || 'CPF',

        // Dados do processo
        process_number: selectedConflictForEmail.process_number,
        conflict_type: selectedConflictForEmail.conflict_type,
        cause_value: selectedConflictForEmail.cause_value,
        description: selectedConflictForEmail.description,
        has_judicial_process: selectedConflictForEmail.has_judicial_process ? 'SIM' : '-',
        judicial_process_info: selectedConflictForEmail.judicial_process_info || 'Não informado',
        audience_time_preference:
          selectedConflictForEmail.audience_time_preference || 'Não informado',

        // Dados do sistema
        created_at: selectedConflictForEmail.created_at,
        chamber_id: effectiveChamberId,
        chamber_name: selectedConflictForEmail.chamber?.name || 'Câmara de Mediação',

        // Campos obrigatórios do Lead
        id: selectedConflictForEmail.id,
        resolution_type: 'MEDIACAO', // Valor padrão para conflitos
        terms_accepted: selectedConflictForEmail.terms_accepted,
        document_urls: selectedConflictForEmail.documents?.map(d => d.url) || [],
        status: selectedConflictForEmail.status,
        updated_at: selectedConflictForEmail.updated_at,
      } as any;

      // Verificar se é um template de contrato para usar anexo
      if (emailAction === 'contract' && selectedTemplate.category === 'contract') {
        console.log('📄 Enviando contrato como anexo PDF...');

        // Debug: Log antes de enviar email
        console.log('🔍 ConflictsList - Enviando email com headerConfig:', headerConfig);
        console.log('🔍 ConflictsList - headerConfig.logo_url:', headerConfig?.logo_url);
        console.log('🔍 ConflictsList - headerConfig.chamber_name:', headerConfig?.chamber_name);

        // Enviar email com anexo PDF
        const success = await sendEmailWithPDF(
          selectedTemplate,
          leadData,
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
          setSelectedConflictForEmail(null);
          setSelectedTemplate(null);
        }
      } else {
        // Envio normal sem anexo
        console.log('📧 Enviando email normal...');

        // Substituir placeholders no template
        const processedHtmlContent = replaceTemplatePlaceholders(
          selectedTemplate.html_content,
          leadData,
        );

        const processedBody = replaceTemplatePlaceholders(selectedTemplate.body, leadData);

        // Preparar dados do email
        const emailPayload = {
          recipients,
          subject: selectedTemplate.subject || '',
          html_content: processedHtmlContent,
          body: processedBody,
          template_id: selectedTemplate.id,
        };

        console.log('📤 Payload do email:', JSON.stringify(emailPayload, null, 2));

        // Obter o token de autenticação
        const token = localStorage.getItem('auth-token');

        // Enviar email usando o endpoint correto da câmara
        const response = await fetch(`/api/email/chambers/${effectiveChamberId}/send`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: token ? `Bearer ${token}` : '',
          },
          body: JSON.stringify(emailPayload),
        });

        if (!response.ok) {
          throw new Error('Erro ao enviar email');
        }

        console.log('Enviando email:', emailPayload);
        toast.success('Email enviado com sucesso');
        setShowEmailModal(false);
        setEmailAction(null);
        setSelectedConflictForEmail(null);
        setSelectedTemplate(null);
      }
    } catch (error) {
      console.error('Erro ao enviar email:', error);
      toast.error('Erro ao enviar email');
    }
  };

  const closeEmailModal = () => {
    setShowEmailModal(false);
    setEmailAction(null);
    setSelectedConflictForEmail(null);
    setSelectedTemplate(null);
  };

  // Funções para gerenciamento de sessões

  const openSessionModal = (conflict: Conflict, session?: Session) => {
    console.log('🔍 openSessionModal Debug:', {
      conflictId: conflict.id,
      sessionId: session?.id,
      sessionStatus: session?.session_status,
      canEditCompletedSessions,
    });

    // Verificar se a sessão está concluída ou cancelada
    if (
      session &&
      (session.session_status === 'COMPLETED' || session.session_status === 'CANCELLED')
    ) {
      // Verificar se o usuário tem permissão para editar sessões concluídas
      if (!canEditCompletedSessions) {
        console.log('❌ Usuário não tem permissão para editar sessões concluídas');
        toast.error('Você não tem permissão para editar sessões concluídas ou canceladas');
        return;
      }
    }

    console.log('✅ Abrindo modal de sessão');
    setSelectedConflictForSession(conflict);
    setEditingSession(session || null);
    setSessionModalOpen(true);
  };

  const closeSessionModal = () => {
    setSessionModalOpen(false);
    setSelectedConflictForSession(null);
    setEditingSession(null);
  };

  const handleSessionSubmit = async (data: any) => {
    try {
      if (editingSession) {
        // Atualizar sessão existente
        await updateSession(editingSession.id, data);
        toast.success('Sessão atualizada com sucesso!');
      } else {
        // Criar nova sessão
        await createSession(data);
        toast.success('Sessão criada com sucesso!');
      }
      closeSessionModal();
    } catch (error) {
      console.error('Erro ao salvar sessão:', error);
      toast.error('Erro ao salvar sessão');
    }
  };

  // Carrega as câmaras ao montar o componente (se necessário)
  useEffect(() => {
    if (showChamberFilter || allowAllChambers) {
      fetchChambers();
    }
  }, [showChamberFilter, allowAllChambers]);

  // Carrega os conflitos ao montar o componente
  useEffect(() => {
    // Só buscar conflitos se o usuário tem permissão e existe
    if (permissions.canViewConflictsWithRole && user?.id) {
      fetchConflicts();
      // ✅ OTIMIZAÇÃO: Buscar estatísticas otimizadas em paralelo
      fetchConflictsStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    user?.id,
    filterByUser,
    role,
    permissions.canViewConflictsWithRole,
    selectedChamberId,
    currentPage,
    itemsPerPage,
  ]);

  // Verificar se o usuário tem permissão para gerenciar conflitos (criar sessões, encerrar)
  const canManageConflict = useMemo(() => {
    // Verificar permissões RBAC específicas para gerenciamento de conflitos
    const canCreateSessions = hasPermission(PERMISSIONS.CASES_CREATE_SESSIONS);
    const canResolveConflicts = hasPermission(PERMISSIONS.CASES_RESOLVE);
    const canManageSessions = hasPermission(PERMISSIONS.CASES_MANAGE_SESSIONS);

    // ADMIN sempre pode gerenciar conflitos
    if (priorityRole === 'ADMIN') {
      return true;
    }

    // Outros roles precisam das permissões específicas
    return canCreateSessions && canResolveConflicts && canManageSessions;
  }, [hasPermission, priorityRole]);

  // Verificar se o usuário pode editar o status do conflito
  const canEditStatus = useMemo(() => {
    // ADMIN, MEDIADOR e ARBITRO podem editar status
    return priorityRole === 'ADMIN' || priorityRole === 'MEDIATOR' || priorityRole === 'ARBITRATOR';
  }, [priorityRole]);

  // Verificar se o usuário pode editar sessões concluídas
  const canEditCompletedSessions = useMemo(() => {
    console.log('🔍 canEditCompletedSessions Debug:', {
      priorityRole,
      hasPermissionResult: hasPermission(PERMISSIONS.CASES_EDIT_COMPLETED_SESSIONS),
      permission: PERMISSIONS.CASES_EDIT_COMPLETED_SESSIONS,
      allUserPermissions: userPermissions,
    });

    // ADMIN sempre pode editar sessões concluídas
    if (priorityRole === 'ADMIN') {
      console.log('✅ ADMIN - pode editar sessões concluídas');
      return true;
    }

    // Verificar permissão específica
    const hasPermissionResult = hasPermission(PERMISSIONS.CASES_EDIT_COMPLETED_SESSIONS);
    console.log('🔍 Verificando permissão específica:', hasPermissionResult);
    return hasPermissionResult;
  }, [hasPermission, priorityRole, userPermissions]);

  // Verificar se o usuário é uma parte do conflito (só visualização)
  const isConflictParty = useMemo(() => {
    const partyRoles = ['CLAIMANT', 'RESPONDENT', 'APPLICANT'];
    return partyRoles.includes(priorityRole);
  }, [priorityRole]);

  // Função para atualizar o status do conflito
  const handleStatusChange = async (conflictId: string, newStatus: string) => {
    try {
      const response = await api.patch(`/conflicts/${conflictId}`, {
        status: newStatus,
      });

      if (response.status === 200) {
        toast.success('Status do conflito atualizado com sucesso!');
        // Recarregar a lista de conflitos
        fetchConflicts();
        fetchConflictsStats();
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar status:', error);
      toast.error('Erro ao atualizar status do conflito');
    }
  };

  // Verificar se o usuário tem permissão para visualizar conflitos
  // (movido para depois dos hooks para evitar violação das regras dos hooks)

  const handleResolveConflict = async (conflictId: string) => {
    try {
      const response = await api.patch(`/conflicts/${conflictId}/resolve`);

      if (response.data.status === 'COMPLETED') {
        // Recarregar a lista de conflitos
        fetchConflicts();
        fetchConflictsStats();
        toast.success('Conflito encerrado com sucesso!');
      } else {
        toast(response.data.message);
      }
    } catch (error) {
      console.error('❌ Erro ao encerrar conflito:', error);
      toast.error('Erro ao encerrar conflito');
    }
  };

  const openDeleteModal = (conflict: Conflict) => {
    setSelectedConflictForDelete(conflict);
    setShowDeleteModal(true);
  };

  const closeDeleteModal = () => {
    setShowDeleteModal(false);
    setSelectedConflictForDelete(null);
  };

  const handleDeleteConflict = async () => {
    if (!selectedConflictForDelete) return;

    try {
      const response = await api.delete(`/conflicts/${selectedConflictForDelete.id}`);

      if (response.status === 200) {
        // Recarregar a lista de conflitos
        fetchConflicts();
        fetchConflictsStats();
        toast.success('Conflito excluído com sucesso!');
        closeDeleteModal();
      }
    } catch (error) {
      console.error('❌ Erro ao excluir conflito:', error);
      toast.error('Erro ao excluir conflito');
    }
  };

  // Função para lidar com mudanças nos filtros
  const handleFiltersChange = useCallback((newFilters: FilterState) => {
    setFilters(newFilters);
    setCurrentPage(1); // Resetar para primeira página ao mudar filtros
  }, []);

  // Função para filtrar conflitos localmente (aplicar filtros nos dados já carregados)
  const filteredConflicts = useMemo(() => {
    let filtered = [...conflicts];

    // Filtro de busca por texto
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(conflict => {
        const claimant = getClaimant(conflict);
        const respondent = getRespondent(conflict);

        return (
          (claimant?.user?.profile?.name || '').toLowerCase().includes(searchLower) ||
          (claimant?.user?.email || '').toLowerCase().includes(searchLower) ||
          (claimant?.user?.profile?.document || '').toLowerCase().includes(searchLower) ||
          (respondent?.user?.profile?.name || '').toLowerCase().includes(searchLower) ||
          (respondent?.user?.email || '').toLowerCase().includes(searchLower) ||
          (respondent?.user?.profile?.document || '').toLowerCase().includes(searchLower) ||
          (conflict.description || '').toLowerCase().includes(searchLower)
        );
      });
    }

    // Filtro de status
    if (filters.status && filters.status !== 'ALL') {
      filtered = filtered.filter(conflict => conflict.status === filters.status);
    }

    // Filtro de tipo de conflito
    if (filters.conflictType && filters.conflictType !== 'ALL') {
      filtered = filtered.filter(conflict => conflict.conflict_type === filters.conflictType);
    }

    // Filtro de data
    if (filters.dateRange.from || filters.dateRange.to) {
      filtered = filtered.filter(conflict => {
        const conflictDate = new Date(conflict.created_at);
        const fromDate = filters.dateRange.from;
        const toDate = filters.dateRange.to;

        if (fromDate && toDate) {
          return conflictDate >= fromDate && conflictDate <= toDate;
        } else if (fromDate) {
          return conflictDate >= fromDate;
        } else if (toDate) {
          return conflictDate <= toDate;
        }
        return true;
      });
    }

    return filtered;
  }, [conflicts, filters]);

  // Verificar se o usuário tem permissão para visualizar conflitos
  if (!permissions.canViewConflictsWithRole) {
    return (
      <div className={`w-full ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{title}</h2>
        </div>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
          <div className="text-yellow-800 font-medium mb-2">Acesso Negado</div>
          <div className="text-yellow-700 text-sm">
            Você não tem permissão para visualizar conflitos.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`w-full h-full flex flex-col ${className}`}>
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-bold">{title}</h2>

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

        {/* Botão removido - agora será flutuante */}
      </div>

      {/* Componente de Estatísticas */}
      <ConflictsStats
        conflicts={filteredConflicts} // Usar conflitos filtrados (não paginados)
        allConflicts={allConflictsForStats}
        aggregatedStats={aggregatedStats}
        className="mb-4"
      />

      {/* Componente de Filtros */}
      <ConflictsFilters onFiltersChange={handleFiltersChange} className="mb-4" />

      <div className="bg-white rounded shadow flex-1 min-h-0">
        <div className="overflow-x-auto h-full overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100 sticky top-0 z-10">
              <tr>
                <th className="px-2 py-2 text-left font-semibold w-8"></th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">
                  SOLICITANTE
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">
                  REQUERENTE
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">
                  REQUERIDO
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/8">
                  TIPO/VALOR
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/5">
                  DESCRIÇÃO
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                  JUD
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">
                  DATA/MEDIADOR
                </th>
                <th className="px-3 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">
                  AÇÕES
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-gray-400">
                    Carregando...
                  </td>
                </tr>
              ) : filteredConflicts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center">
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
                        Nenhum Conflito Encontrado
                      </h3>
                      <p className="mt-1 text-sm text-gray-500">
                        Não há conflitos registrados no momento.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredConflicts.map(conflict => (
                  <React.Fragment key={conflict.id}>
                    <tr className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2">
                        {/* Botão de expandir detalhes */}
                        {permissions.canViewDetailsWithRole && (
                          <button
                            onClick={() => toggleConflictExpansion(conflict.id)}
                            className="p-1 hover:bg-gray-200 rounded transition-colors"
                            title={
                              isConflictExpanded(conflict.id)
                                ? 'Recolher detalhes'
                                : 'Expandir detalhes'
                            }
                          >
                            <svg
                              className={`w-4 h-4 transition-transform ${isConflictExpanded(conflict.id) ? 'rotate-90' : ''}`}
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </button>
                        )}
                      </td>
                      {/* Solicitante */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div>
                          {getPartyByRole(conflict, 'APPLICANT') ? (
                            // Tem solicitante específico - mostrar dados do solicitante
                            <>
                              <div className="text-sm font-medium text-gray-900">
                                {getPartyName(getPartyByRole(conflict, 'APPLICANT'))}
                              </div>
                              <div className="text-sm text-gray-500">
                                {getPartyEmail(getPartyByRole(conflict, 'APPLICANT')) ||
                                  'Email não informado'}
                              </div>
                              <div className="text-sm text-gray-500">
                                {getPartyPhone(getPartyByRole(conflict, 'APPLICANT')) ||
                                  'WhatsApp não informado'}
                              </div>
                              {/* ADVOGADO/OAB ou CPF/CNPJ para solicitante específico */}
                              {getPartyByRole(conflict, 'APPLICANT')?.user.profile?.document &&
                              getPartyByRole(
                                conflict,
                                'APPLICANT',
                              )?.user.profile?.document.startsWith('OAB') ? (
                                <div className="mt-1">
                                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                    ADVOGADO
                                  </span>
                                </div>
                              ) : null}
                              {getPartyByRole(conflict, 'APPLICANT')?.user.profile?.document && (
                                <div className="mt-1">
                                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                                    {getPartyByRole(
                                      conflict,
                                      'APPLICANT',
                                    )?.user.profile?.document.startsWith('OAB')
                                      ? `OAB: ${getPartyByRole(conflict, 'APPLICANT')?.user.profile?.document.replace('OAB', '').trim()}`
                                      : (() => {
                                          const doc = getPartyByRole(conflict, 'APPLICANT')?.user
                                            .profile?.document;
                                          if (!doc) return '';
                                          const cleaned = doc.replace(/\D/g, '');
                                          if (cleaned.length === 11)
                                            return `CPF: ${formatCPF(doc)}`;
                                          if (cleaned.length === 14)
                                            return `CNPJ: ${formatCNPJ(doc)}`;
                                          return `Doc: ${doc}`;
                                        })()}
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
                      {/* Requerente */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {getPartyName(getClaimant(conflict))}
                        </div>
                        <div className="text-sm text-gray-500">
                          {getPartyEmail(getClaimant(conflict)) || 'Email não informado'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {getPartyPhone(getClaimant(conflict)) || 'WhatsApp não informado'}
                        </div>
                        <div className="mt-1">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                            REQUERENTE
                          </span>
                        </div>
                        {getClaimant(conflict)?.user.profile?.document && (
                          <div className="mt-1">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                              {(() => {
                                const doc = getClaimant(conflict)?.user.profile?.document;
                                if (!doc) return '';
                                const cleaned = doc.replace(/\D/g, '');
                                if (cleaned.length === 11) return `CPF: ${formatCPF(doc)}`;
                                if (cleaned.length === 14) return `CNPJ: ${formatCNPJ(doc)}`;
                                return `Doc: ${doc}`;
                              })()}
                            </span>
                          </div>
                        )}
                      </td>
                      {/* Requerido */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {getPartyName(getRespondent(conflict))}
                        </div>
                        <div className="text-sm text-gray-500">
                          {getPartyEmail(getRespondent(conflict)) || 'Email não informado'}
                        </div>
                        <div className="text-sm text-gray-500">
                          {(() => {
                            const whatsapps = getMultipleWhatsApps(
                              getRespondent(conflict),
                              conflict.respondent_whatsapp,
                            );
                            if (whatsapps.length === 0) {
                              return 'WhatsApp não informado';
                            } else if (whatsapps.length === 1) {
                              return whatsapps[0];
                            } else {
                              return (
                                <div className="space-y-1">
                                  {whatsapps.map((whatsapp, index) => (
                                    <div key={index} className="text-xs">
                                      {index === 0 ? '📱' : '📞'} {whatsapp}
                                    </div>
                                  ))}
                                </div>
                              );
                            }
                          })()}
                        </div>
                        <div className="mt-1">
                          <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-orange-100 text-orange-800">
                            REQUERIDO
                          </span>
                        </div>
                        {getRespondent(conflict)?.user.profile?.document && (
                          <div className="mt-1">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              {(() => {
                                const doc = getRespondent(conflict)?.user.profile?.document;
                                if (!doc) return '';
                                const cleaned = doc.replace(/\D/g, '');
                                if (cleaned.length === 11) return `CPF: ${formatCPF(doc)}`;
                                if (cleaned.length === 14) return `CNPJ: ${formatCNPJ(doc)}`;
                                return `Doc: ${doc}`;
                              })()}
                            </span>
                          </div>
                        )}
                      </td>
                      {/* Tipo/VALOR */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {translateConflictType(conflict.conflict_type)}
                        </div>
                        <div className="text-sm font-bold text-gray-900">
                          {formatCurrency(conflict.cause_value)}
                        </div>
                      </td>
                      {/* Descrição */}
                      <td className="px-3 py-3">
                        <div className="max-w-xs">
                          <div className="text-sm text-gray-900">
                            {truncateText(conflict.description || 'Sem descrição', 100)}
                          </div>
                          {conflict.description && conflict.description.length > 100 && (
                            <button
                              onClick={() => openDescriptionModal(conflict.description || '')}
                              className="mt-1 text-xs text-blue-600 hover:text-blue-700 underline flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              Ver mais
                            </button>
                          )}
                        </div>
                      </td>
                      {/* Judicial? */}
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="space-y-1">
                          <span
                            className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${conflict.has_judicial_process ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}`}
                          >
                            {conflict.has_judicial_process ? 'SIM' : '-'}
                          </span>
                          {conflict.has_judicial_process && conflict.judicial_process_info && (
                            <div className="text-xs text-gray-600 max-w-xs">
                              <div className="truncate" title={conflict.judicial_process_info}>
                                {conflict.judicial_process_info}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Data/Status */}
                      <td className="px-3 py-3 whitespace-nowrap text-sm text-gray-500">
                        <div>
                          <div>{formatDate(conflict.created_at)}</div>
                          <div className="text-xs text-gray-400">
                            {new Date(conflict.created_at).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                          <div className="mt-1">
                            {canEditStatus ? (
                              <Select
                                value={conflict.status}
                                onValueChange={newStatus =>
                                  handleStatusChange(conflict.id, newStatus)
                                }
                              >
                                <SelectTrigger className="h-7 text-xs">
                                  <SelectValue>
                                    <span
                                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(conflict.status)}`}
                                    >
                                      {getStatusLabel(conflict.status)}
                                    </span>
                                  </SelectValue>
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="UNDER_ANALYSIS">
                                    <span
                                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor('UNDER_ANALYSIS')}`}
                                    >
                                      {getStatusLabel('UNDER_ANALYSIS')}
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="PENDING">
                                    <span
                                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor('PENDING')}`}
                                    >
                                      {getStatusLabel('PENDING')}
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="IN_PROGRESS">
                                    <span
                                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor('IN_PROGRESS')}`}
                                    >
                                      {getStatusLabel('IN_PROGRESS')}
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="COMPLETED">
                                    <span
                                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor('COMPLETED')}`}
                                    >
                                      {getStatusLabel('COMPLETED')}
                                    </span>
                                  </SelectItem>
                                  <SelectItem value="CLOSED">
                                    <span
                                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor('CLOSED')}`}
                                    >
                                      {getStatusLabel('CLOSED')}
                                    </span>
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(conflict.status)}`}
                              >
                                {getStatusLabel(conflict.status)}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      {/* Ações */}
                      <td className="px-3 py-3 whitespace-nowrap text-sm font-medium">
                        <div className="flex flex-row gap-2">
                          {/* Primeira coluna de 3 botões */}
                          <div className="flex flex-col gap-1">
                            {permissions.canEditConflictWithRole && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEdit(conflict)}
                                title="Editar"
                                className="p-2 h-8 w-8"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            )}
                            {permissions.canSendTerm && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedConflictForEmail(conflict);
                                  handleSendEmail('term');
                                }}
                                title="Enviar Termo"
                                className="p-2 h-8 w-8"
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                            )}
                            {permissions.canSendAgreement && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedConflictForEmail(conflict);
                                  handleSendEmail('agreement');
                                }}
                                title="Enviar Acordo"
                                className="p-2 h-8 w-8"
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          {/* Segunda coluna de 3 botões */}
                          <div className="flex flex-col gap-1">
                            {permissions.canSendContract && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setSelectedConflictForEmail(conflict);
                                  handleSendEmail('contract');
                                }}
                                title="Enviar Contrato"
                                className="p-2 h-8 w-8"
                              >
                                <FileSignature className="h-4 w-4" />
                              </Button>
                            )}

                            {permissions.canDeleteConflictWithRole && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openDeleteModal(conflict)}
                                title="Excluir"
                                className="p-2 h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          {/* Terceira coluna de 3 botões */}
                          <div className="flex flex-col gap-1">
                            {/* Botão Distribuir - apenas para ADMIN */}
                            {priorityRole === 'ADMIN' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openAssignModal(conflict)}
                                title="Distribuir Processo"
                                className="p-2 h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-50"
                              >
                                <UserPlus className="h-4 w-4" />
                              </Button>
                            )}

                            {/* Botão Pagamentos - apenas para ADMIN */}
                            {priorityRole === 'ADMIN' && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => openPaymentModal(conflict)}
                                title="Gerenciar Pagamentos"
                                className="p-2 h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                              >
                                <CreditCard className="h-4 w-4" />
                              </Button>
                            )}

                            {/* Botão Documentos */}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={e => openDocumentsModal(e, conflict)}
                              title="Gerenciar Documentos"
                              className="p-2 h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </td>
                    </tr>

                    {/* Área expandida com andamento do conflito */}
                    {isConflictExpanded(conflict.id) && permissions.canViewDetailsWithRole && (
                      <tr key={conflict.id + '-expanded'} className="bg-gray-50 border-b">
                        <td
                          colSpan={showChamberFilter || allowAllChambers ? 13 : 12}
                          className="px-6 py-4"
                        >
                          <div className="space-y-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-4">
                                <h4 className="text-lg font-semibold text-gray-800">
                                  Andamento do Conflito
                                </h4>
                                {conflict.process_number && (
                                  <span className="text-xl font-bold text-blue-800">
                                    Processo Nº: {conflict.process_number}
                                  </span>
                                )}
                              </div>
                              <span className="text-sm text-gray-500">ID: {conflict.id}</span>
                            </div>

                            {/* Timeline do andamento */}
                            <div className="space-y-3">
                              <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0">
                                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                                </div>
                                <div className="flex-1">
                                  <div className="text-sm font-medium text-gray-900">
                                    Conflito Registrado
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {formatDate(conflict.created_at)}
                                    <br />
                                    {new Date(conflict.created_at).toLocaleTimeString('pt-BR', {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </div>
                                  <div className="text-sm text-gray-600 mt-1">
                                    Conflito do tipo {translateConflictType(conflict.conflict_type)}{' '}
                                    registrado com sucesso.
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0">
                                  <div
                                    className={`w-3 h-3 rounded-full ${
                                      conflict.status === 'UNDER_ANALYSIS' ||
                                      conflict.status === 'IN_PROGRESS' ||
                                      conflict.status === 'COMPLETED'
                                        ? 'bg-green-500'
                                        : 'bg-gray-300'
                                    }`}
                                  ></div>
                                </div>
                                <div className="flex-1">
                                  <div className="text-sm font-medium text-gray-900">
                                    Conflito {getStatusLabel(conflict.status)}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {conflict.status !== 'PENDING' ? (
                                      <>
                                        {formatDate(conflict.updated_at)}
                                        <br />
                                        {new Date(conflict.updated_at).toLocaleTimeString('pt-BR', {
                                          hour: '2-digit',
                                          minute: '2-digit',
                                        })}
                                      </>
                                    ) : (
                                      'Pendente'
                                    )}
                                  </div>
                                  <div className="text-sm text-gray-600 mt-1">
                                    {conflict.status === 'UNDER_ANALYSIS' &&
                                      'Conflito em análise pela câmara.'}
                                    {conflict.status === 'PENDING' && 'Aguardando processamento.'}
                                    {conflict.status === 'IN_PROGRESS' && 'Processo em andamento.'}
                                    {conflict.status === 'COMPLETED' &&
                                      'Conflito concluído com sucesso.'}
                                    {conflict.status === 'CLOSED' && 'Conflito encerrado.'}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0">
                                  <div
                                    className={`w-3 h-3 rounded-full ${(() => {
                                      const sessions = getSessionsForConflict(conflict.id);
                                      if (sessions.length > 0) {
                                        return 'bg-green-500'; // Verde quando há sessões
                                      }
                                      return conflict.status === 'IN_PROGRESS' ||
                                        conflict.status === 'COMPLETED'
                                        ? 'bg-purple-500'
                                        : 'bg-gray-300';
                                    })()}`}
                                  ></div>
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center justify-between">
                                    <div
                                      className={`text-sm font-medium ${(() => {
                                        const sessions = getSessionsForConflict(conflict.id);
                                        return sessions.length > 0
                                          ? 'text-green-700'
                                          : 'text-gray-900';
                                      })()}`}
                                    >
                                      Sessões Agendadas
                                    </div>
                                    {canManageConflict && (
                                      <button
                                        onClick={() => openSessionModal(conflict, undefined)}
                                        className="flex items-center gap-1 px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded hover:bg-purple-200 transition-colors"
                                      >
                                        <Plus className="h-3 w-3" />
                                        Criar Sessão
                                      </button>
                                    )}
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1">
                                    {(() => {
                                      const sessions = getSessionsForConflict(conflict.id);
                                      if (sessions.length > 0) {
                                        return (
                                          <span className="text-green-600 font-medium">
                                            {sessions.length} sessão
                                            {sessions.length > 1 ? 'ões' : ''} agendada
                                            {sessions.length > 1 ? 's' : ''}
                                          </span>
                                        );
                                      }
                                      return conflict.status === 'IN_PROGRESS' ? (
                                        <span className="text-purple-600 font-medium">
                                          Em Andamento
                                        </span>
                                      ) : (
                                        'Pendente'
                                      );
                                    })()}
                                  </div>
                                  <div className="text-sm text-gray-600 mt-1">
                                    {(() => {
                                      const sessions = getSessionsForConflict(conflict.id);
                                      if (sessions.length > 0) {
                                        const nextSession = sessions[0]; // Primeira sessão
                                        return (
                                          <div className="space-y-1">
                                            <div className="flex items-center gap-2">
                                              <span>Próxima sessão:</span>
                                              <button
                                                onClick={() =>
                                                  openSessionModal(conflict, nextSession)
                                                }
                                                className="text-blue-600 hover:text-blue-800 underline font-medium"
                                              >
                                                {formatDate(nextSession.scheduled_at)} às{' '}
                                                {formatTime(nextSession.scheduled_at)}
                                              </button>
                                            </div>
                                            {sessions.length > 1 && (
                                              <div className="text-xs text-gray-500">
                                                +{sessions.length - 1} sessão
                                                {sessions.length - 1 > 1 ? 'ões' : ''} adicional
                                                {sessions.length - 1 > 1 ? 'is' : ''}
                                              </div>
                                            )}
                                          </div>
                                        );
                                      }
                                      return 'Sessões serão agendadas em breve.';
                                    })()}
                                  </div>

                                  {/* Lista de Sessões */}
                                  <SessionTimeline
                                    sessions={getSessionsForConflict(conflict.id)}
                                    loading={sessionsLoading}
                                    error={sessionsError}
                                    onEditSession={session => openSessionModal(conflict, session)}
                                    onStartSession={startSession}
                                    onCompleteSession={completeSession}
                                    onCancelSession={cancelSession}
                                    canEditCompletedSessions={canEditCompletedSessions}
                                  />
                                </div>
                              </div>

                              <div className="flex items-start space-x-3">
                                <div className="flex-shrink-0">
                                  <div
                                    className={`w-3 h-3 rounded-full ${
                                      conflict.status === 'COMPLETED' ||
                                      conflict.status === 'CLOSED'
                                        ? 'bg-green-500'
                                        : 'bg-gray-300'
                                    }`}
                                  ></div>
                                </div>
                                <div className="flex-1">
                                  <div className="text-sm font-medium text-gray-900">
                                    Conflito Encerrado
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {conflict.status === 'COMPLETED' || conflict.status === 'CLOSED'
                                      ? 'Concluído'
                                      : 'Pendente'}
                                  </div>
                                  <div className="text-sm text-gray-600 mt-1">
                                    Mediação concluída com sucesso.
                                  </div>
                                  {conflict.status !== 'COMPLETED' &&
                                    conflict.status !== 'CLOSED' &&
                                    canManageConflict && (
                                      <button
                                        onClick={() => handleResolveConflict(conflict.id)}
                                        className="mt-2 px-3 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                                      >
                                        Encerrar Conflito
                                      </button>
                                    )}
                                </div>
                              </div>
                            </div>

                            {/* Informações adicionais */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-200">
                              <div>
                                <h5 className="text-sm font-semibold text-gray-700 mb-2">
                                  Detalhes do Conflito
                                </h5>
                                <div className="space-y-1 text-sm">
                                  <div>
                                    <span className="font-medium">Valor do Conflito:</span>{' '}
                                    {formatCurrency(conflict.cause_value)}
                                  </div>
                                  <div>
                                    <span className="font-medium">Processo Judicial:</span>{' '}
                                    {conflict.has_judicial_process ? 'Sim' : '-'}
                                  </div>
                                  {conflict.judicial_process_info && (
                                    <div>
                                      <span className="font-medium">Info Judicial:</span>{' '}
                                      {conflict.judicial_process_info}
                                    </div>
                                  )}
                                  {conflict.audience_time_preference && (
                                    <div>
                                      <span className="font-medium">Preferência de Horário:</span>{' '}
                                      {conflict.audience_time_preference}
                                    </div>
                                  )}
                                  {conflict.chamber && (
                                    <div>
                                      <span className="font-medium">Câmara:</span>{' '}
                                      {conflict.chamber.name}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div>
                                <h5 className="text-sm font-semibold text-gray-700 mb-2">
                                  Partes Envolvidas
                                </h5>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  {/* Card do Requerente */}
                                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                                    <h3 className="font-semibold text-gray-900 mb-3 text-center">
                                      REQUERENTE
                                    </h3>
                                    <div className="space-y-2">
                                      <div className="font-medium text-gray-900">
                                        {getClaimant(conflict)?.user.profile?.name ||
                                          getClaimant(conflict)?.user.email ||
                                          '-'}
                                      </div>
                                      <div className="text-sm text-gray-600 flex items-center gap-1">
                                        <span role="img" aria-label="email">
                                          ✉
                                        </span>
                                        {getClaimant(conflict)?.user.email || '-'}
                                      </div>
                                      <div className="text-sm text-gray-600 flex items-center gap-1">
                                        <span role="img" aria-label="phone">
                                          📱
                                        </span>
                                        {getClaimant(conflict)?.user.profile?.phones?.[0]?.number
                                          ? formatPhone(
                                              getClaimant(conflict)?.user.profile?.phones[0].number,
                                            )
                                          : '-'}
                                      </div>
                                      <div className="mt-2">
                                        <span className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                                          {translateConflictType(conflict.conflict_type)}
                                        </span>
                                      </div>
                                      {getClaimant(conflict)?.user.profile?.document && (
                                        <div className="mt-2">
                                          <span className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                                            {(() => {
                                              const document =
                                                getClaimant(conflict)?.user.profile?.document;
                                              if (!document) return '';
                                              const cleaned = document.replace(/\D/g, '');
                                              if (cleaned.length === 11) {
                                                return `CPF: ${formatCPF(document)}`;
                                              } else if (cleaned.length === 14) {
                                                return `CNPJ: ${formatCNPJ(document)}`;
                                              }
                                              return `Doc: ${document}`;
                                            })()}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Card do Requerido */}
                                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                                    <h3 className="font-semibold text-gray-900 mb-3 text-center">
                                      REQUERIDO
                                    </h3>
                                    <div className="space-y-2">
                                      <div className="font-medium text-gray-900">
                                        {getRespondent(conflict)?.user.profile?.name ||
                                          getRespondent(conflict)?.user.email ||
                                          '-'}
                                      </div>
                                      <div className="text-sm text-gray-600 flex items-center gap-1">
                                        <span role="img" aria-label="phone">
                                          📱
                                        </span>
                                        {getRespondent(conflict)?.user.profile?.phones?.[0]?.number
                                          ? formatPhone(
                                              getRespondent(conflict)?.user.profile?.phones[0]
                                                .number,
                                            )
                                          : '-'}
                                      </div>
                                      <div className="text-sm text-gray-600 flex items-center gap-1">
                                        <span role="img" aria-label="email">
                                          ✉
                                        </span>
                                        {getRespondent(conflict)?.user.email || '-'}
                                      </div>
                                      {getRespondent(conflict)?.user.profile?.document && (
                                        <div className="mt-2">
                                          <span className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                            {(() => {
                                              const document =
                                                getRespondent(conflict)?.user.profile?.document;
                                              if (!document) return '';
                                              const cleaned = document.replace(/\D/g, '');
                                              if (cleaned.length === 11) {
                                                return `CPF: ${formatCPF(document)}`;
                                              } else if (cleaned.length === 14) {
                                                return `CNPJ: ${formatCNPJ(document)}`;
                                              }
                                              return `Doc: ${document}`;
                                            })()}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Card do Mediador/Árbitro */}
                                  <div className="bg-white border border-gray-200 rounded-lg p-4">
                                    <h3 className="font-semibold text-gray-900 mb-3 text-center">
                                      RESPONSÁVEL
                                    </h3>
                                    <div className="space-y-2">
                                      {(() => {
                                        const mediator = getPartyByRole(conflict, 'MEDIATOR');
                                        const arbitrator = getPartyByRole(conflict, 'ARBITRATOR');

                                        if (mediator && arbitrator) {
                                          return (
                                            <>
                                              <div className="space-y-3">
                                                {/* Mediador */}
                                                <div>
                                                  <div className="text-xs font-medium text-blue-600 mb-1">
                                                    MEDIADOR
                                                  </div>
                                                  <div className="font-medium text-gray-900">
                                                    {mediator.user.profile?.name ||
                                                      mediator.user.email ||
                                                      '-'}
                                                  </div>
                                                  <div className="text-sm text-gray-600 flex items-center gap-1">
                                                    <span role="img" aria-label="email">
                                                      ✉
                                                    </span>
                                                    {mediator.user.email || '-'}
                                                  </div>
                                                  <div className="text-sm text-gray-600 flex items-center gap-1">
                                                    <span role="img" aria-label="phone">
                                                      📱
                                                    </span>
                                                    {mediator.user.profile?.phones?.[0]?.number
                                                      ? formatPhone(
                                                          mediator.user.profile.phones[0].number,
                                                        )
                                                      : '-'}
                                                  </div>
                                                </div>

                                                {/* Separador */}
                                                <div className="border-t border-gray-200 pt-2">
                                                  <div className="text-xs font-medium text-orange-600 mb-1">
                                                    ÁRBITRO
                                                  </div>
                                                  <div className="font-medium text-gray-900">
                                                    {arbitrator.user.profile?.name ||
                                                      arbitrator.user.email ||
                                                      '-'}
                                                  </div>
                                                  <div className="text-sm text-gray-600 flex items-center gap-1">
                                                    <span role="img" aria-label="email">
                                                      ✉
                                                    </span>
                                                    {arbitrator.user.email || '-'}
                                                  </div>
                                                  <div className="text-sm text-gray-600 flex items-center gap-1">
                                                    <span role="img" aria-label="phone">
                                                      📱
                                                    </span>
                                                    {arbitrator.user.profile?.phones?.[0]?.number
                                                      ? formatPhone(
                                                          arbitrator.user.profile.phones[0].number,
                                                        )
                                                      : '-'}
                                                  </div>
                                                </div>
                                              </div>
                                            </>
                                          );
                                        } else if (mediator) {
                                          return (
                                            <>
                                              <div className="text-xs font-medium text-blue-600 mb-1">
                                                MEDIADOR
                                              </div>
                                              <div className="font-medium text-gray-900">
                                                {mediator.user.profile?.name ||
                                                  mediator.user.email ||
                                                  '-'}
                                              </div>
                                              <div className="text-sm text-gray-600 flex items-center gap-1">
                                                <span role="img" aria-label="email">
                                                  ✉
                                                </span>
                                                {mediator.user.email || '-'}
                                              </div>
                                              <div className="text-sm text-gray-600 flex items-center gap-1">
                                                <span role="img" aria-label="phone">
                                                  📱
                                                </span>
                                                {mediator.user.profile?.phones?.[0]?.number
                                                  ? formatPhone(
                                                      mediator.user.profile.phones[0].number,
                                                    )
                                                  : '-'}
                                              </div>
                                            </>
                                          );
                                        } else if (arbitrator) {
                                          return (
                                            <>
                                              <div className="text-xs font-medium text-orange-600 mb-1">
                                                ÁRBITRO
                                              </div>
                                              <div className="font-medium text-gray-900">
                                                {arbitrator.user.profile?.name ||
                                                  arbitrator.user.email ||
                                                  '-'}
                                              </div>
                                              <div className="text-sm text-gray-600 flex items-center gap-1">
                                                <span role="img" aria-label="email">
                                                  ✉
                                                </span>
                                                {arbitrator.user.email || '-'}
                                              </div>
                                              <div className="text-sm text-gray-600 flex items-center gap-1">
                                                <span role="img" aria-label="phone">
                                                  📱
                                                </span>
                                                {arbitrator.user.profile?.phones?.[0]?.number
                                                  ? formatPhone(
                                                      arbitrator.user.profile.phones[0].number,
                                                    )
                                                  : '-'}
                                              </div>
                                            </>
                                          );
                                        } else {
                                          return (
                                            <div className="text-sm text-gray-500 text-center py-4">
                                              Nenhum responsável atribuído
                                            </div>
                                          );
                                        }
                                      })()}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 mt-4 pt-4 border-t border-gray-200">
                              <div>
                                <h5 className="text-sm font-semibold text-gray-700 mb-2">
                                  Documentos
                                </h5>
                                {conflict.documents && conflict.documents.length > 0 ? (
                                  <div className="space-y-1">
                                    {conflict.documents.map((doc, index) => (
                                      <div
                                        key={doc.id}
                                        className="flex items-center justify-between text-sm"
                                      >
                                        <span className="truncate">
                                          {doc.name || `Documento ${index + 1}`}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="text-sm text-gray-500">
                                    Nenhum documento anexado
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* Modal de adicionar/editar conflito */}
      <ConflictModal
        open={modalOpen}
        onOpenChange={open => {
          console.log('🔍 ConflictsList - onOpenChange chamado:', open);
          setModalOpen(open);
          if (!open) {
            console.log('🔍 ConflictsList - Modal fechado, executando fetchConflicts');
            setEditingConflict(null);
            fetchConflicts();
            fetchConflictsStats();
          }
        }}
        onConflictAdded={() => {
          fetchConflicts();
          fetchConflictsStats();
        }}
        initialData={editingConflict}
        mode={editingConflict ? 'edit' : 'create'}
      />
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

      {/* Modal de Documentos */}
      <DocumentsModal
        open={showDocumentsModal}
        onOpenChange={setShowDocumentsModal}
        conflictId={selectedConflictForDocuments?.id}
        title="Gerenciar Documentos"
        description={
          selectedConflictForDocuments
            ? `Conflito: ${selectedConflictForDocuments.id} - ${selectedConflictForDocuments.conflict_type}`
            : undefined
        }
      />

      {/* Modal de Envio de Email */}
      {showEmailModal && selectedConflictForEmail && (
        <Dialog open={showEmailModal} onOpenChange={closeEmailModal}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Enviar{' '}
                {emailAction === 'term'
                  ? 'Termo'
                  : emailAction === 'contract'
                    ? 'Contrato'
                    : 'Acordo'}{' '}
                - {getClaimant(selectedConflictForEmail)?.user?.profile?.name || 'Conflito'}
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
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">Destinatário:</h4>
                    <p>
                      {getClaimant(selectedConflictForEmail)?.user?.profile?.name} (
                      {getClaimant(selectedConflictForEmail)?.user?.email})
                    </p>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium mb-2">Template Selecionado:</h4>
                    <p>{selectedTemplate.name}</p>
                    <p className="text-sm text-gray-600">{selectedTemplate.subject}</p>
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" onClick={closeEmailModal}>
                      Cancelar
                    </Button>
                    <Button
                      onClick={() =>
                        handleEmailSent({
                          template: selectedTemplate,
                          recipients: [getClaimant(selectedConflictForEmail)?.user?.email || ''],
                          subject: selectedTemplate.subject,
                          body: selectedTemplate.body,
                          html_content: selectedTemplate.html_content,
                        })
                      }
                    >
                      Enviar Email
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Modal de Sessão */}
      {sessionModalOpen && selectedConflictForSession && (
        <SessionModal
          open={sessionModalOpen}
          onOpenChange={closeSessionModal}
          session={editingSession}
          conflictId={selectedConflictForSession.id}
          onSubmit={handleSessionSubmit}
        />
      )}

      {/* Modal de Distribuição */}
      {assignModalOpen && selectedConflictForAssign && (
        <AssignConflictModal
          conflict={selectedConflictForAssign}
          isOpen={assignModalOpen}
          onClose={closeAssignModal}
          onAssign={handleAssignSuccess}
        />
      )}

      {/* Modal de Pagamentos */}
      {paymentModalOpen && selectedConflictForPayment && (
        <PaymentModal
          open={paymentModalOpen}
          onOpenChange={closePaymentModal}
          conflictId={selectedConflictForPayment.id}
          conflictDescription={selectedConflictForPayment.description}
        />
      )}

      {/* Modal de Confirmação de Exclusão */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Confirmar Exclusão
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              Esta ação não pode ser desfeita. Tem certeza que deseja excluir este conflito?
            </DialogDescription>
          </DialogHeader>

          {selectedConflictForDelete && (
            <div className="bg-gray-50 p-4 rounded-lg border">
              <h4 className="font-medium text-gray-900 mb-2">Detalhes do Conflito:</h4>
              <div className="space-y-1 text-sm text-gray-600">
                <p>
                  <span className="font-medium">ID:</span> {selectedConflictForDelete.id}
                </p>
                <p>
                  <span className="font-medium">Tipo:</span>{' '}
                  {selectedConflictForDelete.conflict_type}
                </p>
                <p>
                  <span className="font-medium">Status:</span> {selectedConflictForDelete.status}
                </p>
                {selectedConflictForDelete.process_number && (
                  <p>
                    <span className="font-medium">Processo:</span>{' '}
                    {selectedConflictForDelete.process_number}
                  </p>
                )}
                {selectedConflictForDelete.description && (
                  <p>
                    <span className="font-medium">Descrição:</span>{' '}
                    {selectedConflictForDelete.description.substring(0, 100)}
                    {selectedConflictForDelete.description.length > 100 ? '...' : ''}
                  </p>
                )}
              </div>
            </div>
          )}

          <DialogFooter className="mt-6">
            <Button variant="outline" onClick={closeDeleteModal} className="px-6 py-2">
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConflict}
              className="px-6 py-2 bg-red-600 hover:bg-red-700"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Excluir Conflito
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Componente de Paginação */}
      {totalPages > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={handlePageChange}
          onItemsPerPageChange={handleItemsPerPageChange}
          isLoading={loading}
        />
      )}

      {/* Botão Flutuante para Adicionar Conflito - sempre visível */}
      {showAddButton && permissions.canCreateConflict && (
        <button
          className={`fixed right-4 sm:right-6 lg:right-8 bg-gradient-to-r from-yellow-600 to-yellow-700 hover:from-yellow-700 hover:to-yellow-800 text-white rounded-full p-3 sm:p-4 shadow-lg hover:shadow-2xl transition-all duration-500 ease-in-out transform hover:scale-110 active:scale-95 z-[9999] group ${
            totalPages > 1
              ? currentPage === totalPages
                ? 'bottom-6 sm:bottom-6 lg:bottom-6' // Última página: posição mais baixa
                : currentPage === 1
                  ? 'bottom-40 sm:bottom-44 lg:bottom-48' // Primeira página: bem mais alto
                  : 'bottom-28 sm:bottom-32 lg:bottom-36' // Páginas intermediárias: posição média
              : 'bottom-6 sm:bottom-6 lg:bottom-6' // Sem paginação: posição mais baixa
          }`}
          onClick={() => {
            setEditingConflict(null);
            setModalOpen(true);
          }}
          title={
            totalPages > 1
              ? currentPage === totalPages
                ? 'Adicionar Conflito (última página - posição mais baixa)'
                : currentPage === 1
                  ? 'Adicionar Conflito (primeira página - posição elevada para não sobrepor paginação)'
                  : 'Adicionar Conflito (página intermediária - posição média)'
              : 'Adicionar Conflito (posição mais baixa)'
          }
        >
          {/* Ícone principal */}
          <svg
            className="w-5 h-5 sm:w-6 sm:h-6 transition-transform duration-300 group-hover:rotate-90"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>

          {/* Efeito de pulso */}
          <div className="absolute inset-0 rounded-full bg-yellow-400 opacity-30 animate-ping"></div>

          {/* Tooltip */}
          <div className="absolute right-full mr-3 top-1/2 transform -translate-y-1/2 bg-gray-800 text-white text-sm px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
            Adicionar Conflito
            <div className="absolute left-full top-1/2 transform -translate-y-1/2 border-4 border-transparent border-l-gray-800"></div>
          </div>
        </button>
      )}
    </div>
  );
}

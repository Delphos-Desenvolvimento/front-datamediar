import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';

interface Address {
  street?: string;
  number?: string;
  complement?: string;
  district?: string;
  city?: string;
  state?: string;
  zip_code?: string;
  country?: string;
  type?: string;
}
interface Email {
  email: string;
}
interface Phone {
  number: string;
  type?: string;
}
interface Profile {
  name: string;
  document?: string;
  document_type?: string;
  gender?: string;
  trade_name?: string;
  addresses?: Address[];
  emails?: Email[];
  phones?: Phone[];
}

interface Conflict {
  id: string;
  conflict_type: string;
  cause_value?: number;
  status: string;
  created_at: string;
  updated_at?: string;
  description?: string;
  claimant_name?: string;
  respondent_name?: string;
  respondent_email?: string;
  respondent_whatsapp?: string;
  respondent_document_type?: string;
  respondent_document?: string;
  has_judicial_process?: boolean;
  judicial_process_info?: string;
  audience_time_preference?: string;
  terms_accepted?: boolean;
  submitted_by?: {
    id: string;
    email: string;
    profile?: Profile;
  };
  applicant?: {
    id: string;
    email: string;
    profile?: Profile;
  };
  claimant?: {
    id: string;
    email: string;
    profile?: Profile;
  };
  respondent?: {
    id: string;
    email: string;
    profile?: Profile;
  };
  documents?: Array<{
    id: string;
    url: string;
    name: string;
    type?: string;
    size?: number;
    uploaded_at?: string;
  }>;
}

interface Client {
  id: string;
  email: string;
  role: string;
  is_active: boolean;
  profile?: Profile;
  conflicts_submitted: Conflict[];
}

export default function ClientsList() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showConflictsModal, setShowConflictsModal] = useState(false);
  const [showDescriptionModal, setShowDescriptionModal] = useState(false);
  const [selectedDescription, setSelectedDescription] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    // Fechar menu quando clicar fora
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenuId && !(event.target as Element).closest('.menu-container')) {
        setOpenMenuId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [openMenuId]);

  useEffect(() => {
    async function fetchClientsWithConflicts() {
      try {
        setLoading(true);
        const apiBaseUrl = import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api';
        console.log('🔍 Fazendo requisição para:', `${apiBaseUrl}/users/all-users-with-conflicts`);

        const response = await axios.get(`${apiBaseUrl}/users/all-users-with-conflicts`);

        const clientsData = Array.isArray(response.data) ? response.data : [];
        setClients(clientsData);
      } catch (err) {
        console.error('❌ Erro ao buscar clientes com conflitos:', err);
        setClients([]);
      } finally {
        setLoading(false);
      }
    }
    fetchClientsWithConflicts();
  }, []);

  const formatCurrency = (value?: number) => {
    if (!value) return '-';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatCPF = (cpf: string) => {
    const cleaned = cpf.replace(/\D/g, '');
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  const formatCNPJ = (cnpj: string) => {
    const cleaned = cnpj.replace(/\D/g, '');
    return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  };

  const formatPhone = (phone: string) => {
    if (!phone) return '-';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 11) {
      return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
    } else if (cleaned.length === 10) {
      return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }
    return phone;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700';
      case 'UNDER_ANALYSIS':
        return 'bg-blue-100 text-blue-700';
      case 'SCHEDULED':
        return 'bg-purple-100 text-purple-700';
      case 'RESOLVED':
        return 'bg-green-100 text-green-700';
      case 'CANCELED':
        return 'bg-red-100 text-red-700';
      case 'CONFIRMED':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'Pendente';
      case 'UNDER_ANALYSIS':
        return 'Aceito';
      case 'SCHEDULED':
        return 'Agendado';
      case 'RESOLVED':
        return 'Resolvido';
      case 'CANCELED':
        return 'Cancelado';
      case 'CONFIRMED':
        return 'Confirmado';
      default:
        return status;
    }
  };

  const getConflictTypeLabel = (type: string) => {
    switch (type) {
      case 'FAMILY':
        return 'Família';
      case 'DEBT':
        return 'Dívida';
      case 'CONDOMINIUM':
        return 'Condomínio';
      case 'CONSUMER':
        return 'Consumidor';
      case 'LABOR':
        return 'Trabalhista';
      case 'BUSINESS':
        return 'Empresarial';
      case 'CONTRACTUAL':
        return 'Contratual';
      case 'OTHER':
        return 'Outro';
      default:
        return type;
    }
  };

  // Função para determinar quem é o solicitante baseado na regra
  const getApplicantInfo = (conflict: Conflict) => {
    // Se não há applicant específico ou não tem dados do applicant, então o próprio requerente é o solicitante
    if (!conflict.applicant || !conflict.applicant.profile?.name) {
      return {
        isSameAsClaimant: true,
      };
    }

    return {
      name: conflict.applicant.profile.name || conflict.applicant.email || '-',
      email: conflict.applicant.email || '-',
      phone: conflict.applicant.profile.phones?.[0]?.number
        ? formatPhone(conflict.applicant.profile.phones[0].number)
        : '-',
      isSameAsClaimant: false,
    };
  };

  const handleShowConflicts = (client: Client) => {
    setSelectedClient(client);
    setShowConflictsModal(true);
  };

  const closeConflictsModal = () => {
    setShowConflictsModal(false);
    setSelectedClient(null);
  };

  const openDescriptionModal = (description: string) => {
    setSelectedDescription(description);
    setShowDescriptionModal(true);
  };

  const closeDescriptionModal = () => {
    setShowDescriptionModal(false);
    setSelectedDescription('');
  };

  const handleNotificationLogin = (conflict: Conflict) => {
    // Implementar lógica de notificação de login
    console.log('Notificação Login para conflito:', conflict.id);
    alert('Notificação de Login enviada!');
    setOpenMenuId(null);
  };

  const handleNotificationContract = (conflict: Conflict) => {
    // Implementar lógica de notificação de contrato
    console.log('Notificação Contrato para conflito:', conflict.id);
    alert('Notificação de Contrato enviada!');
    setOpenMenuId(null);
  };

  const toggleMenu = (conflictId: string) => {
    setOpenMenuId(openMenuId === conflictId ? null : conflictId);
  };

  // Função melhorada para download de documentos
  const downloadDocument = async (doc: {
    id: string;
    url: string;
    name: string;
    type?: string;
    size?: number;
    uploaded_at?: string;
  }) => {
    try {
      if (doc.url.startsWith('data:')) {
        // Para arquivos base64
        const link = document.createElement('a');
        link.href = doc.url;
        link.download = doc.name || `documento-${doc.id}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Para arquivos físicos (URLs)
        const response = await fetch(doc.url);
        if (!response.ok) {
          throw new Error(`Erro ao baixar arquivo: ${response.status}`);
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = doc.name || `documento-${doc.id}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Erro ao baixar documento:', error);
      alert('Erro ao baixar o documento. Tente novamente.');
    }
  };

  // Função para baixar todos os documentos de um conflito
  const downloadAllDocuments = async (
    documents: Array<{
      id: string;
      url: string;
      name: string;
      type?: string;
      size?: number;
      uploaded_at?: string;
    }>,
  ) => {
    try {
      for (const doc of documents) {
        await downloadDocument(doc);
        // Pequena pausa entre downloads para evitar sobrecarga
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    } catch (error) {
      console.error('Erro ao baixar documentos:', error);
      alert('Erro ao baixar alguns documentos. Tente novamente.');
    }
  };

  // Filter clients based on search term
  const filteredClients = useMemo(() => {
    if (!searchTerm.trim()) {
      return clients;
    }

    const searchLower = searchTerm.toLowerCase();

    return clients
      .map(client => {
        // Search in client data
        const clientMatches =
          client.email.toLowerCase().includes(searchLower) ||
          client.profile?.name?.toLowerCase().includes(searchLower) ||
          client.profile?.document?.toLowerCase().includes(searchLower) ||
          client.profile?.document_type?.toLowerCase().includes(searchLower) ||
          client.profile?.gender?.toLowerCase().includes(searchLower) ||
          client.profile?.trade_name?.toLowerCase().includes(searchLower) ||
          client.profile?.emails?.some(email => email.email.toLowerCase().includes(searchLower)) ||
          client.profile?.phones?.some(
            phone =>
              phone.number.toLowerCase().includes(searchLower) ||
              phone.type?.toLowerCase().includes(searchLower),
          ) ||
          client.profile?.addresses?.some(
            address =>
              address.street?.toLowerCase().includes(searchLower) ||
              address.number?.toLowerCase().includes(searchLower) ||
              address.complement?.toLowerCase().includes(searchLower) ||
              address.district?.toLowerCase().includes(searchLower) ||
              address.city?.toLowerCase().includes(searchLower) ||
              address.state?.toLowerCase().includes(searchLower) ||
              address.zip_code?.toLowerCase().includes(searchLower) ||
              address.country?.toLowerCase().includes(searchLower) ||
              address.type?.toLowerCase().includes(searchLower),
          );

        // Filter conflicts that match the search
        const filteredConflicts = client.conflicts_submitted.filter(conflict => {
          // Busca inteligente por valor (aceita números e formatação)
          const valueMatch = (() => {
            if (!searchLower.match(/^\d+$/)) return false; // Se não é só número, não é busca por valor
            const searchValue = parseInt(searchLower);
            const conflictValue = conflict.cause_value || 0;
            return conflictValue.toString().includes(searchLower) || conflictValue >= searchValue; // Busca por valores maiores ou iguais
          })();

          // Busca por documentos
          const documentMatch = (() => {
            const documentKeywords = ['baixar', 'documento', 'doc', 'arquivo', 'pdf', 'download'];
            const hasDocuments = conflict.documents && conflict.documents.length > 0;

            if (documentKeywords.some(keyword => searchLower.includes(keyword))) {
              return hasDocuments;
            }

            // Busca por nome do documento
            return (
              conflict.documents?.some(
                doc =>
                  doc.name.toLowerCase().includes(searchLower) ||
                  doc.type?.toLowerCase().includes(searchLower),
              ) || false
            );
          })();

          // Busca por tipo de conflito (inclui tradução)
          const typeMatch = (() => {
            const typeKeywords = {
              família: 'FAMILY',
              dívida: 'DEBT',
              condomínio: 'CONDOMINIUM',
              consumidor: 'CONSUMER',
              trabalhista: 'LABOR',
              empresarial: 'BUSINESS',
              contratual: 'CONTRACTUAL',
              outro: 'OTHER',
            };

            for (const [keyword, type] of Object.entries(typeKeywords)) {
              if (searchLower.includes(keyword)) {
                return conflict.conflict_type === type;
              }
            }

            return conflict.conflict_type.toLowerCase().includes(searchLower);
          })();

          // Busca por status (inclui tradução)
          const statusMatch = (() => {
            const statusKeywords = {
              pendente: 'PENDING',
              'em análise': 'UNDER_ANALYSIS',
              agendado: 'SCHEDULED',
              resolvido: 'RESOLVED',
              cancelado: 'CANCELED',
              confirmado: 'CONFIRMED',
            };

            for (const [keyword, status] of Object.entries(statusKeywords)) {
              if (searchLower.includes(keyword)) {
                return conflict.status === status;
              }
            }

            return conflict.status.toLowerCase().includes(searchLower);
          })();

          const conflictMatches =
            valueMatch ||
            documentMatch ||
            typeMatch ||
            statusMatch ||
            conflict.description?.toLowerCase().includes(searchLower) ||
            conflict.created_at.toLowerCase().includes(searchLower) ||
            conflict.updated_at?.toLowerCase().includes(searchLower) ||
            conflict.claimant_name?.toLowerCase().includes(searchLower) ||
            conflict.respondent_name?.toLowerCase().includes(searchLower) ||
            conflict.respondent_email?.toLowerCase().includes(searchLower) ||
            conflict.respondent_whatsapp?.toLowerCase().includes(searchLower) ||
            conflict.respondent_document_type?.toLowerCase().includes(searchLower) ||
            conflict.respondent_document?.toLowerCase().includes(searchLower) ||
            conflict.has_judicial_process?.toString().includes(searchLower) ||
            conflict.judicial_process_info?.toLowerCase().includes(searchLower) ||
            conflict.audience_time_preference?.toLowerCase().includes(searchLower) ||
            conflict.terms_accepted?.toString().includes(searchLower) ||
            conflict.submitted_by?.email.toLowerCase().includes(searchLower) ||
            conflict.submitted_by?.profile?.name?.toLowerCase().includes(searchLower) ||
            conflict.submitted_by?.profile?.document?.toLowerCase().includes(searchLower) ||
            conflict.submitted_by?.profile?.document_type?.toLowerCase().includes(searchLower) ||
            conflict.submitted_by?.profile?.gender?.toLowerCase().includes(searchLower) ||
            conflict.submitted_by?.profile?.trade_name?.toLowerCase().includes(searchLower) ||
            conflict.submitted_by?.profile?.emails?.some(email =>
              email.email.toLowerCase().includes(searchLower),
            ) ||
            conflict.submitted_by?.profile?.phones?.some(
              phone =>
                phone.number.toLowerCase().includes(searchLower) ||
                phone.type?.toLowerCase().includes(searchLower),
            ) ||
            conflict.submitted_by?.profile?.addresses?.some(
              address =>
                address.street?.toLowerCase().includes(searchLower) ||
                address.number?.toLowerCase().includes(searchLower) ||
                address.complement?.toLowerCase().includes(searchLower) ||
                address.district?.toLowerCase().includes(searchLower) ||
                address.city?.toLowerCase().includes(searchLower) ||
                address.state?.toLowerCase().includes(searchLower) ||
                address.zip_code?.toLowerCase().includes(searchLower) ||
                address.country?.toLowerCase().includes(searchLower) ||
                address.type?.toLowerCase().includes(searchLower),
            ) ||
            conflict.applicant?.email.toLowerCase().includes(searchLower) ||
            conflict.applicant?.profile?.name?.toLowerCase().includes(searchLower) ||
            conflict.applicant?.profile?.document?.toLowerCase().includes(searchLower) ||
            conflict.applicant?.profile?.document_type?.toLowerCase().includes(searchLower) ||
            conflict.applicant?.profile?.gender?.toLowerCase().includes(searchLower) ||
            conflict.applicant?.profile?.trade_name?.toLowerCase().includes(searchLower) ||
            conflict.applicant?.profile?.emails?.some(email =>
              email.email.toLowerCase().includes(searchLower),
            ) ||
            conflict.applicant?.profile?.phones?.some(
              phone =>
                phone.number.toLowerCase().includes(searchLower) ||
                phone.type?.toLowerCase().includes(searchLower),
            ) ||
            conflict.applicant?.profile?.addresses?.some(
              address =>
                address.street?.toLowerCase().includes(searchLower) ||
                address.number?.toLowerCase().includes(searchLower) ||
                address.complement?.toLowerCase().includes(searchLower) ||
                address.district?.toLowerCase().includes(searchLower) ||
                address.city?.toLowerCase().includes(searchLower) ||
                address.state?.toLowerCase().includes(searchLower) ||
                address.zip_code?.toLowerCase().includes(searchLower) ||
                address.country?.toLowerCase().includes(searchLower) ||
                address.type?.toLowerCase().includes(searchLower),
            ) ||
            conflict.claimant?.email.toLowerCase().includes(searchLower) ||
            conflict.claimant?.profile?.name?.toLowerCase().includes(searchLower) ||
            conflict.claimant?.profile?.document?.toLowerCase().includes(searchLower) ||
            conflict.claimant?.profile?.document_type?.toLowerCase().includes(searchLower) ||
            conflict.claimant?.profile?.gender?.toLowerCase().includes(searchLower) ||
            conflict.claimant?.profile?.trade_name?.toLowerCase().includes(searchLower) ||
            conflict.claimant?.profile?.emails?.some(email =>
              email.email.toLowerCase().includes(searchLower),
            ) ||
            conflict.claimant?.profile?.phones?.some(
              phone =>
                phone.number.toLowerCase().includes(searchLower) ||
                phone.type?.toLowerCase().includes(searchLower),
            ) ||
            conflict.claimant?.profile?.addresses?.some(
              address =>
                address.street?.toLowerCase().includes(searchLower) ||
                address.number?.toLowerCase().includes(searchLower) ||
                address.complement?.toLowerCase().includes(searchLower) ||
                address.district?.toLowerCase().includes(searchLower) ||
                address.city?.toLowerCase().includes(searchLower) ||
                address.state?.toLowerCase().includes(searchLower) ||
                address.zip_code?.toLowerCase().includes(searchLower) ||
                address.country?.toLowerCase().includes(searchLower) ||
                address.type?.toLowerCase().includes(searchLower),
            ) ||
            conflict.respondent?.email.toLowerCase().includes(searchLower) ||
            conflict.respondent?.profile?.name?.toLowerCase().includes(searchLower) ||
            conflict.respondent?.profile?.document?.toLowerCase().includes(searchLower) ||
            conflict.respondent?.profile?.document_type?.toLowerCase().includes(searchLower) ||
            conflict.respondent?.profile?.gender?.toLowerCase().includes(searchLower) ||
            conflict.respondent?.profile?.trade_name?.toLowerCase().includes(searchLower) ||
            conflict.respondent?.profile?.emails?.some(email =>
              email.email.toLowerCase().includes(searchLower),
            ) ||
            conflict.respondent?.profile?.phones?.some(
              phone =>
                phone.number.toLowerCase().includes(searchLower) ||
                phone.type?.toLowerCase().includes(searchLower),
            ) ||
            conflict.respondent?.profile?.addresses?.some(
              address =>
                address.street?.toLowerCase().includes(searchLower) ||
                address.number?.toLowerCase().includes(searchLower) ||
                address.complement?.toLowerCase().includes(searchLower) ||
                address.district?.toLowerCase().includes(searchLower) ||
                address.city?.toLowerCase().includes(searchLower) ||
                address.state?.toLowerCase().includes(searchLower) ||
                address.zip_code?.toLowerCase().includes(searchLower) ||
                address.country?.toLowerCase().includes(searchLower) ||
                address.type?.toLowerCase().includes(searchLower),
            );

          return conflictMatches;
        });

        // If client data matches, include all conflicts
        if (clientMatches) {
          return client;
        }

        // If conflicts match, return client with only matching conflicts
        if (filteredConflicts.length > 0) {
          return {
            ...client,
            conflicts_submitted: filteredConflicts,
          };
        }

        // No matches
        return null;
      })
      .filter(Boolean) as Client[];
  }, [clients, searchTerm]);

  // Calculate total of cause values from filtered conflicts
  const totalCauseValue = useMemo(() => {
    return filteredClients.reduce((total, client) => {
      return (
        total +
        client.conflicts_submitted.reduce((clientTotal, conflict) => {
          return clientTotal + (conflict.cause_value || 0);
        }, 0)
      );
    }, 0);
  }, [filteredClients]);

  if (loading) {
    return (
      <div className="space-y-6 p-4">
        <div className="text-center py-8">
          <div className="text-gray-500">Carregando clientes...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Usuários com Conflitos</h1>
        <p className="text-gray-600">
          Lista de todos os usuários que possuem conflitos registrados no sistema
        </p>
      </div>

      {/* Search Input */}
      <div className="mb-4">
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar por valor, documentos, tipo, status, nomes, etc..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full px-4 py-2 pl-10 pr-4 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg
              className="h-5 w-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        {/* Dicas de busca */}
        {searchTerm && (
          <div className="mt-2 text-xs text-gray-500">
            <span className="font-medium">Dicas de busca:</span>
            <ul className="mt-1 space-y-1">
              <li>
                • <strong>Valor:</strong> Digite números (ex: "50000", "100000")
              </li>
              <li>
                • <strong>Documentos:</strong> Digite "baixar" ou "documento"
              </li>
              <li>
                • <strong>Tipo:</strong> Digite "família", "dívida", "condomínio", etc.
              </li>
              <li>
                • <strong>Status:</strong> Digite "pendente", "resolvido", "agendado", etc.
              </li>
              <li>
                • <strong>Nomes:</strong> Digite qualquer nome de pessoa
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Contador de resultados */}
      <div className="flex justify-between items-center">
        <div className="text-sm text-gray-600">
          Total de {filteredClients.length} usuários
          {searchTerm && filteredClients.length !== clients.length && (
            <span className="ml-2 text-blue-600">(filtrados de {clients.length})</span>
          )}
        </div>
        <div className="text-sm text-gray-600">
          <span className="font-semibold">Total dos Conflitos:</span>{' '}
          <span className="text-lg font-bold text-green-600">
            {formatCurrency(totalCauseValue)}
          </span>
        </div>
      </div>

      {/* Tabela para telas médias e maiores */}
      <div className="hidden md:block overflow-x-auto rounded-lg shadow border border-gray-100 bg-white">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50 sticky top-0 z-10">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Solicitante
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Requerente
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Requerido
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Descrição do Conflito
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Valor da Causa
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Documentos
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Data / Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredClients.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8 text-gray-400">
                  {searchTerm
                    ? 'Nenhum resultado encontrado para a busca.'
                    : 'Nenhum conflito encontrado.'}
                </td>
              </tr>
            ) : (
              filteredClients.flatMap(client =>
                client.conflicts_submitted.map((conflict, conflictIndex) => {
                  const applicantInfo = getApplicantInfo(conflict);

                  return (
                    <tr
                      key={`${client.id}-${conflict.id}`}
                      className={conflictIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex flex-col">
                          {applicantInfo.isSameAsClaimant ? (
                            <span className="inline-block px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 w-fit">
                              REQUERENTE
                            </span>
                          ) : (
                            <>
                              <div className="font-medium text-gray-900">{applicantInfo.name}</div>
                              <div className="text-sm text-gray-600">{applicantInfo.email}</div>
                              <div className="text-sm text-gray-600">{applicantInfo.phone}</div>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                        <div className="flex flex-col">
                          <div className="font-medium">
                            {conflict.claimant?.profile?.name || conflict.claimant?.email || '-'}
                          </div>
                          <div className="text-sm text-gray-600">
                            {conflict.claimant?.email || '-'}
                          </div>
                          <div className="text-sm text-gray-600">
                            {conflict.claimant?.profile?.phones?.[0]?.number
                              ? formatPhone(conflict.claimant.profile.phones[0].number)
                              : '-'}
                          </div>
                          <div className="text-sm text-gray-600 mt-1">
                            <span className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700">
                              {getConflictTypeLabel(conflict.conflict_type)}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                        <div className="flex flex-col">
                          <div className="font-medium">
                            {conflict.respondent?.profile?.name ||
                              conflict.respondent_name ||
                              conflict.respondent?.email ||
                              '-'}
                          </div>
                          <div className="text-sm text-gray-600">
                            {conflict.respondent?.email || '-'}
                          </div>
                          <div className="text-sm text-gray-600">
                            {conflict.respondent?.profile?.phones?.[0]?.number
                              ? formatPhone(conflict.respondent.profile.phones[0].number)
                              : conflict.respondent_whatsapp || '-'}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="max-w-xs">
                          <div
                            className="text-sm text-gray-900 cursor-pointer hover:text-blue-600 transition-colors"
                            onClick={() => openDescriptionModal(conflict.description || '')}
                          >
                            {conflict.description ? (
                              conflict.description.length > 100 ? (
                                <span>
                                  {conflict.description.substring(0, 100)}...
                                  <span className="text-blue-600 ml-1">(ver mais)</span>
                                </span>
                              ) : (
                                conflict.description
                              )
                            ) : (
                              '-'
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        <span className="text-base font-bold">
                          {formatCurrency(conflict.cause_value)}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex flex-wrap gap-1">
                          {conflict.documents && conflict.documents.length > 0 ? (
                            <>
                              {conflict.documents.length > 1 && (
                                <button
                                  onClick={e => {
                                    e.stopPropagation(); // Prevent row click
                                    downloadAllDocuments(conflict.documents);
                                  }}
                                  className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors mb-1"
                                  title="Baixar todos os documentos"
                                >
                                  <svg
                                    className="w-3 h-3 mr-1"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                  </svg>
                                  Baixar Todos ({conflict.documents.length})
                                </button>
                              )}
                              {conflict.documents.map((doc, index) => (
                                <div key={doc.id} className="flex items-center space-x-1">
                                  <button
                                    onClick={e => {
                                      e.stopPropagation(); // Prevent row click
                                      downloadDocument(doc);
                                    }}
                                    className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                                    title={`Baixar ${doc.name}${doc.size ? ` (${(doc.size / 1024).toFixed(1)} KB)` : ''}`}
                                  >
                                    <svg
                                      className="w-3 h-3 mr-1"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                      />
                                    </svg>
                                    Baixar
                                  </button>

                                  {index < conflict.documents.length - 1 && (
                                    <span className="text-gray-300">|</span>
                                  )}
                                </div>
                              ))}
                            </>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex flex-col">
                          <div className="text-gray-600">{formatDate(conflict.created_at)}</div>
                          <span
                            className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(conflict.status)}`}
                          >
                            {getStatusLabel(conflict.status)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        <div className="relative menu-container">
                          <button
                            onClick={e => {
                              e.stopPropagation();
                              toggleMenu(conflict.id);
                            }}
                            className="p-1 rounded-full hover:bg-gray-100 transition-colors"
                            title="Ações"
                          >
                            <svg
                              className="w-5 h-5 text-gray-600"
                              fill="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path d="M12 13a1 1 0 100-2 1 1 0 000 2zM12 6a1 1 0 100-2 1 1 0 000 2zM12 20a1 1 0 100-2 1 1 0 000 2z" />
                            </svg>
                          </button>

                          {openMenuId === conflict.id && (
                            <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                              <div className="py-1">
                                <button
                                  onClick={e => {
                                    e.stopPropagation();
                                    handleNotificationLogin(conflict);
                                  }}
                                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                                >
                                  Notificação Login
                                </button>
                                <button
                                  onClick={e => {
                                    e.stopPropagation();
                                    handleNotificationContract(conflict);
                                  }}
                                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                                >
                                  Notificação Contrato
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                }),
              )
            )}
          </tbody>
        </table>
      </div>

      {/* Cards para telas pequenas */}
      <div className="md:hidden space-y-4">
        {filteredClients.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            {searchTerm
              ? 'Nenhum resultado encontrado para a busca.'
              : 'Nenhum conflito encontrado.'}
          </div>
        ) : (
          filteredClients.flatMap(client =>
            client.conflicts_submitted.map((conflict, conflictIndex) => {
              const applicantInfo = getApplicantInfo(conflict);

              return (
                <div
                  key={`${client.id}-${conflict.id}`}
                  className={`bg-white rounded-lg shadow border border-gray-100 p-4 ${
                    conflictIndex % 2 === 0 ? '' : 'bg-gray-50'
                  }`}
                >
                  <div className="space-y-3">
                    <div>
                      <h3 className="font-semibold text-gray-900">Solicitante</h3>
                      {applicantInfo.isSameAsClaimant ? (
                        <span className="inline-block px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 w-fit">
                          REQUERENTE
                        </span>
                      ) : (
                        <div className="text-sm text-gray-700">
                          <div>{applicantInfo.name}</div>
                          <div>{applicantInfo.email}</div>
                          <div>{applicantInfo.phone}</div>
                        </div>
                      )}
                    </div>

                    {/* Layout de duas colunas para Requerente e Requerido */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-3 text-center">REQUERENTE</h3>
                        <div className="space-y-2">
                          <div className="font-medium text-gray-900">
                            {conflict.claimant?.profile?.name || conflict.claimant?.email || '-'}
                          </div>
                          <div className="text-sm text-gray-600 flex items-center gap-1">
                            <span role="img" aria-label="email">
                              ✉
                            </span>
                            {conflict.claimant?.email || '-'}
                          </div>
                          <div className="text-sm text-gray-600 flex items-center gap-1">
                            <span role="img" aria-label="phone">
                              📱
                            </span>
                            {conflict.claimant?.profile?.phones?.[0]?.number
                              ? formatPhone(conflict.claimant.profile.phones[0].number)
                              : '-'}
                          </div>
                          <div className="mt-2">
                            <span className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                              {getConflictTypeLabel(conflict.conflict_type)}
                            </span>
                          </div>
                          {conflict.claimant?.profile?.document && (
                            <div className="mt-2">
                              <span className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                                {(() => {
                                  const document = conflict.claimant?.profile?.document;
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

                      <div className="bg-white border border-gray-200 rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-3 text-center">REQUERIDO</h3>
                        <div className="space-y-2">
                          <div className="font-medium text-gray-900">
                            {conflict.respondent?.profile?.name ||
                              conflict.respondent_name ||
                              conflict.respondent?.email ||
                              '-'}
                          </div>
                          <div className="text-sm text-gray-600 flex items-center gap-1">
                            <span role="img" aria-label="phone">
                              📱
                            </span>
                            {conflict.respondent?.profile?.phones?.[0]?.number
                              ? formatPhone(conflict.respondent.profile.phones[0].number)
                              : conflict.respondent_whatsapp || '-'}
                          </div>
                          <div className="text-sm text-gray-600 flex items-center gap-1">
                            <span role="img" aria-label="email">
                              ✉
                            </span>
                            {conflict.respondent?.email || '-'}
                          </div>
                          {conflict.respondent?.profile?.document && (
                            <div className="mt-2">
                              <span className="inline-flex px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">
                                {(() => {
                                  const document = conflict.respondent?.profile?.document;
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
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900">Descrição do Conflito</h3>
                      <div
                        className="text-sm text-gray-700 cursor-pointer hover:text-blue-600 transition-colors"
                        onClick={() => openDescriptionModal(conflict.description || '')}
                      >
                        {conflict.description ? (
                          conflict.description.length > 100 ? (
                            <span>
                              {conflict.description.substring(0, 100)}...
                              <span className="text-blue-600 ml-1">(ver mais)</span>
                            </span>
                          ) : (
                            conflict.description
                          )
                        ) : (
                          '-'
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900">Valor da Causa</h3>
                      <div className="text-base font-bold text-gray-700">
                        {formatCurrency(conflict.cause_value)}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900">Documentos</h3>
                      <div className="flex flex-wrap gap-1">
                        {conflict.documents && conflict.documents.length > 0 ? (
                          <>
                            {conflict.documents.length > 1 && (
                              <button
                                onClick={e => {
                                  e.stopPropagation(); // Prevent row click
                                  downloadAllDocuments(conflict.documents);
                                }}
                                className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition-colors mb-1"
                                title="Baixar todos os documentos"
                              >
                                <svg
                                  className="w-3 h-3 mr-1"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                  />
                                </svg>
                                Baixar Todos ({conflict.documents.length})
                              </button>
                            )}
                            {conflict.documents.map((doc, index) => (
                              <div key={doc.id} className="flex items-center space-x-1">
                                <button
                                  onClick={e => {
                                    e.stopPropagation(); // Prevent row click
                                    downloadDocument(doc);
                                  }}
                                  className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                                  title={`Baixar ${doc.name}${doc.size ? ` (${(doc.size / 1024).toFixed(1)} KB)` : ''}`}
                                >
                                  <svg
                                    className="w-3 h-3 mr-1"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                  </svg>
                                  Baixar
                                </button>

                                {index < conflict.documents.length - 1 && (
                                  <span className="text-gray-300">|</span>
                                )}
                              </div>
                            ))}
                          </>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900">Data / Status</h3>
                      <div className="text-sm text-gray-700">
                        <div>{formatDate(conflict.created_at)}</div>
                        <span
                          className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(conflict.status)}`}
                        >
                          {getStatusLabel(conflict.status)}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-semibold text-gray-900">Ações</h3>
                      <div className="relative menu-container">
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            toggleMenu(conflict.id);
                          }}
                          className="p-2 rounded-full hover:bg-gray-100 transition-colors"
                          title="Ações"
                        >
                          <svg
                            className="w-5 h-5 text-gray-600"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path d="M12 13a1 1 0 100-2 1 1 0 000 2zM12 6a1 1 0 100-2 1 1 0 000 2zM12 20a1 1 0 100-2 1 1 0 000 2z" />
                          </svg>
                        </button>

                        {openMenuId === conflict.id && (
                          <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 z-50">
                            <div className="py-1">
                              <button
                                onClick={e => {
                                  e.stopPropagation();
                                  handleNotificationLogin(conflict);
                                }}
                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                              >
                                Notificação Login
                              </button>
                              <button
                                onClick={e => {
                                  e.stopPropagation();
                                  handleNotificationContract(conflict);
                                }}
                                className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                              >
                                Notificação Contrato
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            }),
          )
        )}
      </div>

      {/* Modal para mostrar descrição completa */}
      {showDescriptionModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                Descrição Completa do Conflito
              </h3>
              <button
                onClick={closeDescriptionModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(80vh-120px)]">
              <div className="text-sm text-gray-700 whitespace-pre-wrap">
                {selectedDescription || 'Nenhuma descrição disponível.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para mostrar conflitos do cliente */}
      {showConflictsModal && selectedClient && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                Conflitos de {selectedClient.profile?.name || selectedClient.email}
              </h3>
              <button
                onClick={closeConflictsModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(80vh-120px)]">
              <div className="space-y-4">
                {selectedClient.conflicts_submitted.map((conflict, index) => {
                  const applicantInfo = getApplicantInfo(conflict);

                  return (
                    <div key={conflict.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2">
                            Informações do Conflito
                          </h4>
                          <div className="space-y-2 text-sm">
                            <div>
                              <span className="font-medium">Tipo:</span>{' '}
                              {getConflictTypeLabel(conflict.conflict_type)}
                            </div>
                            <div>
                              <span className="font-medium">Status:</span>{' '}
                              {getStatusLabel(conflict.status)}
                            </div>
                            <div>
                              <span className="font-medium">Valor:</span>{' '}
                              {formatCurrency(conflict.cause_value)}
                            </div>
                            <div>
                              <span className="font-medium">Data:</span>{' '}
                              {formatDate(conflict.created_at)}
                            </div>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-semibold text-gray-900 mb-2">Partes Envolvidas</h4>
                          <div className="space-y-2 text-sm">
                            <div>
                              <span className="font-medium">Requerente:</span>{' '}
                              {conflict.claimant?.profile?.name || conflict.claimant?.email || '-'}
                            </div>
                            <div>
                              <span className="font-medium">Requerido:</span>{' '}
                              {conflict.respondent?.profile?.name ||
                                conflict.respondent_name ||
                                conflict.respondent?.email ||
                                '-'}
                            </div>
                            <div>
                              <span className="font-medium">Solicitante:</span> {applicantInfo.name}
                            </div>
                          </div>
                        </div>
                      </div>
                      {conflict.description && (
                        <div className="mt-4">
                          <h4 className="font-semibold text-gray-900 mb-2">Descrição</h4>
                          <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                            {conflict.description}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

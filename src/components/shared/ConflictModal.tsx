import React, { useState, useEffect } from 'react';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import CurrencyInput from 'react-currency-input-field';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Trash2 } from 'lucide-react';
import api from '@/services/api';
import { useAuthStore } from '@/hooks/useAuthStore';
import { mapErrorMessages, isValidEmail, getEmailErrorMessage } from '@/utils/errorMessages';
import { useNotificationSystem } from '@/utils/notificationSystem';
import toast from 'react-hot-toast';

// Funções de formatação
function formatCPF(value: string) {
  const numbers = value.replace(/\D/g, '');
  return numbers.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

function formatCNPJ(value: string) {
  const numbers = value.replace(/\D/g, '');
  return numbers.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
}

function formatPhone(value: string) {
  const numbers = value.replace(/\D/g, '');
  if (numbers.length <= 10) {
    return numbers.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  } else {
    return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  }
}

interface ConflictModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConflictAdded?: () => void; // Função opcional para atualizar a lista de conflitos
  initialData?: any; // Dados iniciais para edição (opcional)
  mode?: 'create' | 'edit'; // Modo do modal: criar ou editar
}

const ConflictModal: React.FC<ConflictModalProps> = ({
  open,
  onOpenChange,
  onConflictAdded,
  initialData = null,
  mode = 'create',
}) => {
  const { notify, SYSTEM_MESSAGES } = useNotificationSystem();
  const [docType, setDocType] = useState<'cpf' | 'cnpj'>('cpf');
  const [cpf, setCpf] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [respondentName, setRespondentName] = useState('');
  const [respondentEmail, setRespondentEmail] = useState('');
  const [respondentWhatsapp, setRespondentWhatsapp] = useState('');
  const [respondentWhatsapps, setRespondentWhatsapps] = useState<string[]>(['']);
  const [conflictType, setConflictType] = useState('FAMILY');
  const [description, setDescription] = useState('');
  const [value, setValue] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);
  const { user } = useAuthStore();

  // Estados para dados do requerente (quando perfil é SOLICITANTE)
  const [claimantName, setClaimantName] = useState('');
  const [claimantEmail, setClaimantEmail] = useState('');
  const [claimantWhatsapp, setClaimantWhatsapp] = useState('');
  const [claimantWhatsapps, setClaimantWhatsapps] = useState<string[]>(['']);
  const [claimantDocType, setClaimantDocType] = useState<'cpf' | 'cnpj'>('cpf');
  const [claimantCpf, setClaimantCpf] = useState('');
  const [claimantCnpj, setClaimantCnpj] = useState('');

  // Detectar se o usuário é SOLICITANTE (APPLICANT)
  const isApplicant = user?.conflict_role === 'APPLICANT';
  const isClaimant = user?.conflict_role === 'CLAIMANT';

  // Estado para armazenar documentos existentes (em caso de edição)
  const [existingDocuments, setExistingDocuments] = useState<
    Array<{ id: string; name: string; url: string }>
  >([]);

  // Funções para gerenciar múltiplos WhatsApps do requerido
  const addWhatsapp = () => {
    setRespondentWhatsapps([...respondentWhatsapps, '']);
  };

  const removeWhatsapp = (index: number) => {
    if (respondentWhatsapps.length > 1) {
      const newWhatsapps = respondentWhatsapps.filter((_, i) => i !== index);
      setRespondentWhatsapps(newWhatsapps);
    }
  };

  const updateWhatsapp = (index: number, value: string) => {
    const formatted = formatPhone(value);
    const newWhatsapps = [...respondentWhatsapps];
    newWhatsapps[index] = formatted;
    setRespondentWhatsapps(newWhatsapps);
  };

  // Funções para gerenciar múltiplos WhatsApps do requerente
  const addClaimantWhatsapp = () => {
    setClaimantWhatsapps([...claimantWhatsapps, '']);
  };

  const removeClaimantWhatsapp = (index: number) => {
    if (claimantWhatsapps.length > 1) {
      const newWhatsapps = claimantWhatsapps.filter((_, i) => i !== index);
      setClaimantWhatsapps(newWhatsapps);
    }
  };

  const updateClaimantWhatsapp = (index: number, value: string) => {
    const formatted = formatPhone(value);
    const newWhatsapps = [...claimantWhatsapps];
    newWhatsapps[index] = formatted;
    setClaimantWhatsapps(newWhatsapps);
  };

  useEffect(() => {
    console.log('🔍 ConflictModal - useEffect triggered');
    console.log('🔍 initialData:', initialData);
    console.log('🔍 initialData type:', typeof initialData);
    console.log('🔍 initialData keys:', initialData ? Object.keys(initialData) : 'null');
    console.log('🔍 mode:', mode);
    console.log('🔍 open:', open);
    console.log(
      '🔍 Condição (initialData && mode === "edit"):',
      !!(initialData && mode === 'edit'),
    );

    if (initialData && mode === 'edit') {
      console.log('🔍 Carregando dados para edição...');
      console.log('🔍 respondent_name:', initialData.respondent_name);
      console.log('🔍 respondent_email:', initialData.respondent_email);
      console.log('🔍 respondent_whatsapp:', initialData.respondent_whatsapp);
      console.log('🔍 respondent_document_type:', initialData.respondent_document_type);
      console.log('🔍 respondent_document:', initialData.respondent_document);
      console.log('🔍 parties:', initialData.parties);
      console.log('🔍 conflict_type:', initialData.conflict_type);
      console.log('🔍 description:', initialData.description);
      console.log('🔍 cause_value:', initialData.cause_value);
      console.log('🔍 has_judicial_process:', initialData.has_judicial_process);

      // Verificar se há dados do respondente na estrutura de parties
      const respondentParty = initialData.parties?.find(party => party.role === 'RESPONDENT');
      if (respondentParty) {
        console.log('🔍 Respondent party encontrado:', respondentParty);
        console.log('🔍 Respondent user:', respondentParty.user);
        console.log('🔍 Respondent profile:', respondentParty.user?.profile);
      }

      // Mapear dados do respondente - PRIORIZAR CAMPOS LEGADOS primeiro
      // Se campos legados existem (mesmo que vazios), usar eles. Só usar perfil se campos legados não existirem
      const respondentName =
        initialData.respondent_name !== null && initialData.respondent_name !== undefined
          ? initialData.respondent_name
          : respondentParty?.user?.profile?.name || '';

      const respondentEmail =
        initialData.respondent_email !== null && initialData.respondent_email !== undefined
          ? initialData.respondent_email
          : respondentParty?.user?.email || '';

      const respondentWhatsapp =
        initialData.respondent_whatsapp !== null && initialData.respondent_whatsapp !== undefined
          ? initialData.respondent_whatsapp
          : respondentParty?.user?.profile?.phones?.find(phone => phone.is_primary)?.number || '';

      // Detectar tipo de documento baseado no número de dígitos - PRIORIZAR CAMPOS LEGADOS
      const rawDocument =
        initialData.respondent_document !== null && initialData.respondent_document !== undefined
          ? initialData.respondent_document
          : respondentParty?.user?.profile?.document || respondentParty?.user?.document || '';

      // Se não há tipo definido, detectar automaticamente pelo número de dígitos
      let respondentDocumentType = initialData.respondent_document_type;
      if (!respondentDocumentType && rawDocument) {
        const digitsOnly = rawDocument.replace(/\D/g, '');
        respondentDocumentType = digitsOnly.length === 14 ? 'CNPJ' : 'CPF';
        console.log(
          '🔍 Tipo de documento detectado automaticamente:',
          respondentDocumentType,
          'para documento:',
          rawDocument,
        );
      }

      // Fallback para CPF se não conseguir detectar (só se não for campo legado vazio)
      if (
        !respondentDocumentType &&
        (initialData.respondent_document_type === null ||
          initialData.respondent_document_type === undefined)
      ) {
        respondentDocumentType = 'CPF';
        console.log('🔍 Usando fallback CPF para tipo de documento');
      }

      const respondentDocument = rawDocument;

      console.log('🔍 Dados mapeados do respondente:');
      console.log('🔍 - Nome:', respondentName);
      console.log('🔍 - Email:', respondentEmail);
      console.log('🔍 - WhatsApp:', respondentWhatsapp);
      console.log('🔍 - Documento:', respondentDocument);
      console.log('🔍 - Tipo de Documento:', respondentDocumentType);

      console.log('🔍 Debug detalhado dos campos legados:');
      console.log('🔍 - initialData.respondent_name:', initialData.respondent_name);
      console.log('🔍 - initialData.respondent_email:', initialData.respondent_email);
      console.log('🔍 - initialData.respondent_whatsapp:', initialData.respondent_whatsapp);
      console.log('🔍 - initialData.respondent_document:', initialData.respondent_document);
      console.log(
        '🔍 - initialData.respondent_document_type:',
        initialData.respondent_document_type,
      );

      console.log('🔍 Debug detalhado das parties:');
      console.log('🔍 - respondentParty:', respondentParty);
      if (respondentParty?.user) {
        console.log('🔍 - respondentParty.user:', respondentParty.user);
        console.log('🔍 - respondentParty.user.email:', respondentParty.user.email);
        console.log('🔍 - respondentParty.user.profile:', respondentParty.user.profile);
        if (respondentParty.user.profile) {
          console.log('🔍 - respondentParty.user.profile.name:', respondentParty.user.profile.name);
          console.log(
            '🔍 - respondentParty.user.profile.phones:',
            respondentParty.user.profile.phones,
          );
          console.log(
            '🔍 - respondentParty.user.profile.document:',
            respondentParty.user.profile.document,
          );
        }
      }

      // Se não há dados do respondente, informar
      if (!respondentName && !respondentEmail && !respondentDocument) {
        console.log(
          '⚠️ Aviso: Conflito não possui dados do respondente. Usuário deve preencher manualmente.',
        );
      }

      // Atualizar o initialData com os dados mapeados para que os campos sejam preenchidos
      if (initialData) {
        initialData.respondent_name = respondentName;
        initialData.respondent_email = respondentEmail;
        initialData.respondent_whatsapp = respondentWhatsapp;
        initialData.respondent_document_type = respondentDocumentType;
        initialData.respondent_document = respondentDocument;

        // Carregar múltiplos WhatsApps do perfil do respondente
        const respondentPhones = respondentParty?.user?.profile?.phones || [];
        const whatsappNumbers = respondentPhones
          .filter(phone => phone.type === 'MOBILE')
          .map(phone => phone.number);

        // Se não há telefones no perfil, usar o campo legado
        if (whatsappNumbers.length === 0 && respondentWhatsapp) {
          whatsappNumbers.push(respondentWhatsapp);
        }

        // Garantir pelo menos um campo vazio
        setRespondentWhatsapps(whatsappNumbers.length > 0 ? whatsappNumbers : ['']);
      }

      setRespondentName(respondentName || '');
      setRespondentEmail(respondentEmail || '');
      setRespondentWhatsapp(respondentWhatsapp || '');
      setDocType(respondentDocumentType === 'CNPJ' ? 'cnpj' : 'cpf');
      setCpf(respondentDocumentType === 'CPF' ? respondentDocument || '' : '');
      setCnpj(respondentDocumentType === 'CNPJ' ? respondentDocument || '' : '');

      console.log('🔍 Estados atualizados:');
      console.log('🔍 - docType:', respondentDocumentType === 'CNPJ' ? 'cnpj' : 'cpf');
      console.log('🔍 - cpf:', respondentDocumentType === 'CPF' ? respondentDocument : '');
      console.log('🔍 - cnpj:', respondentDocumentType === 'CNPJ' ? respondentDocument : '');
      setConflictType(initialData.conflict_type || 'FAMILY');
      setDescription(initialData.description || '');
      setValue(initialData.cause_value ? initialData.cause_value.toString() : '');
      setExistingDocuments(initialData.documents || []);

      console.log('🔍 Estados finais definidos:');
      console.log('🔍 - conflictType:', initialData.conflict_type || 'FAMILY');
      console.log('🔍 - description:', initialData.description || '');
      console.log('🔍 - value:', initialData.cause_value ? initialData.cause_value.toString() : '');
      console.log('🔍 - existingDocuments:', initialData.documents || []);

      // Carregar dados do requerente se necessário (para perfil APPLICANT)
      if (isApplicant) {
        const claimantParty = initialData.parties?.find(party => party.role === 'CLAIMANT');
        if (claimantParty) {
          const claimantName = claimantParty.user?.profile?.name || '';
          const claimantEmail = claimantParty.user?.email || '';
          const claimantWhatsapp =
            claimantParty.user?.profile?.phones?.find(phone => phone.is_primary)?.number || '';
          const claimantDocument = claimantParty.user?.profile?.document || '';

          setClaimantName(claimantName);
          setClaimantEmail(claimantEmail);
          setClaimantWhatsapp(claimantWhatsapp);

          // Carregar múltiplos WhatsApps do requerente
          const claimantPhones = claimantParty.user?.profile?.phones || [];
          const claimantWhatsappNumbers = claimantPhones
            .filter(phone => phone.type === 'MOBILE')
            .map(phone => phone.number);

          if (claimantWhatsappNumbers.length === 0 && claimantWhatsapp) {
            claimantWhatsappNumbers.push(claimantWhatsapp);
          }

          setClaimantWhatsapps(claimantWhatsappNumbers.length > 0 ? claimantWhatsappNumbers : ['']);

          // Detectar tipo de documento do requerente
          if (claimantDocument) {
            const digitsOnly = claimantDocument.replace(/\D/g, '');
            const claimantDocumentType = digitsOnly.length === 14 ? 'CNPJ' : 'CPF';
            setClaimantDocType(claimantDocumentType === 'CNPJ' ? 'cnpj' : 'cpf');
            setClaimantCpf(claimantDocumentType === 'CPF' ? claimantDocument : '');
            setClaimantCnpj(claimantDocumentType === 'CNPJ' ? claimantDocument : '');
          }
        }
      }
      // Adicione outros campos se necessário
    } else {
      console.log('🔍 Limpando dados (modo create)');
      console.log('🔍 - initialData:', initialData);
      console.log('🔍 - mode:', mode);
      setRespondentName('');
      setRespondentEmail('');
      setRespondentWhatsapp('');
      setRespondentWhatsapps(['']);
      setDocType('cpf');
      setCpf('');
      setCnpj('');
      setConflictType('FAMILY');
      setDescription('');
      setValue('');
      setExistingDocuments([]);
      setFiles([]); // Limpar arquivos quando criar novo conflito

      // Limpar dados do requerente
      setClaimantName('');
      setClaimantEmail('');
      setClaimantWhatsapp('');
      setClaimantWhatsapps(['']);
      setClaimantDocType('cpf');
      setClaimantCpf('');
      setClaimantCnpj('');
    }
  }, [initialData, open]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      const maxSize = 5 * 1024 * 1024; // 5MB
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/jpeg',
        'image/png',
        'image/gif',
      ];

      const validFiles: File[] = [];
      const invalidFiles: string[] = [];

      newFiles.forEach(file => {
        let errorMessage = '';

        if (file.size > maxSize) {
          errorMessage = `${file.name} (${formatFileSize(file.size)}) - muito grande`;
        } else if (!allowedTypes.includes(file.type)) {
          errorMessage = `${file.name} - tipo não permitido`;
        }

        if (errorMessage) {
          invalidFiles.push(errorMessage);
        } else {
          validFiles.push(file);
        }
      });

      if (invalidFiles.length > 0) {
        notify.error(
          `Arquivos inválidos: ${invalidFiles.join(', ')}. Tipos aceitos: PDF, DOC, DOCX, JPG, PNG, GIF (máx. 5MB)`,
          { duration: 6000 },
        );
      }

      if (validFiles.length > 0) {
        setFiles(prev => [...prev, ...validFiles]);
        notify.success(`${validFiles.length} arquivo(s) adicionado(s) com sucesso!`);
      }
    }
  }

  function removeFile(idx: number) {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  }

  function removeExistingDocument(idx: number) {
    const doc = existingDocuments[idx];
    if (doc && initialData?.id) {
      api
        .delete(`/conflicts/${initialData.id}/documents/${doc.id}`)
        .then(() => {
          setExistingDocuments(prev => prev.filter((_, i) => i !== idx));
          notify.success(SYSTEM_MESSAGES.SUCCESS.DOCUMENT_DELETED);
        })
        .catch(() => {
          notify.error('Erro ao remover documento!');
        });
    }
  }

  function formatFileSize(size: number) {
    if (size > 1024 * 1024) return (size / (1024 * 1024)).toFixed(2) + ' MB';
    if (size > 1024) return (size / 1024).toFixed(2) + ' KB';
    return size + ' B';
  }

  // Função para converter valor brasileiro para americano (para parseFloat)
  const convertBrazilianToAmerican = (val: string): string => {
    if (!val || val.trim() === '') return '0';

    // Remove o prefixo "R$ " se existir
    const cleanVal = val.replace(/R\$\s*/g, '').trim();

    // Se o valor já tem ponto decimal (formato americano), não processar
    if (cleanVal.includes('.') && !cleanVal.includes(',')) {
      return cleanVal;
    }

    // Se tem vírgula (formato brasileiro), converter
    if (cleanVal.includes(',')) {
      // Remove pontos de milhares e substitui vírgula por ponto
      return cleanVal.replace(/\./g, '').replace(',', '.');
    }

    // Se não tem nem ponto nem vírgula, retornar como está
    return cleanVal;
  };

  async function handleSave() {
    if (!user?.id) {
      toast.error('Usuário não autenticado!');
      return;
    }

    // Validação de emails no frontend antes de enviar
    if (respondentEmail && !isValidEmail(respondentEmail)) {
      toast.error(getEmailErrorMessage('requerido'), {
        duration: 6000,
        position: 'top-center',
        style: {
          background: '#fee2e2',
          color: '#dc2626',
          border: '1px solid #fecaca',
        },
      });
      return;
    }

    // Validação do email do requerente (se perfil é APPLICANT)
    if (isApplicant && claimantEmail && !isValidEmail(claimantEmail)) {
      toast.error(getEmailErrorMessage('requerente'), {
        duration: 6000,
        position: 'top-center',
        style: {
          background: '#fee2e2',
          color: '#dc2626',
          border: '1px solid #fecaca',
        },
      });
      return;
    }

    // Validação dos campos obrigatórios
    const respondentNameTrimmed = respondentName?.trim();
    const respondentDocument =
      docType === 'cpf' ? cpf?.replace(/\D/g, '') : cnpj?.replace(/\D/g, '');
    const descriptionTrimmed = description?.trim();

    // Validação dos campos do requerente (se perfil é APPLICANT)
    const claimantNameTrimmed = claimantName?.trim();
    const claimantDocument =
      claimantDocType === 'cpf'
        ? claimantCpf?.replace(/\D/g, '')
        : claimantCnpj?.replace(/\D/g, '');

    console.log('🔍 Validação - Dados coletados:');
    console.log('🔍 - respondentName:', respondentNameTrimmed);
    console.log('🔍 - docType:', docType);
    console.log('🔍 - cpf:', cpf);
    console.log('🔍 - cnpj:', cnpj);
    console.log('🔍 - respondentDocument:', respondentDocument);
    console.log('🔍 - description:', descriptionTrimmed);

    // Verificar campos obrigatórios
    if (!respondentNameTrimmed) {
      toast.error('Nome do requerido é obrigatório!');
      return;
    }

    // ✅ Validações para SOLICITANTE (REQUIRED APENAS quando for SOLICITANTE)
    if (isApplicant) {
      if (!claimantNameTrimmed) {
        toast.error('Nome do requerente é obrigatório!');
        return;
      }

      // ✅ Email do requerente é obrigatório apenas para SOLICITANTE
      if (!claimantEmail || !claimantEmail.trim()) {
        toast.error('Email do requerente é obrigatório!');
        return;
      }
    }

    // ✅ Email do requerido NÃO é obrigatório (conforme solicitado)
    // O email do requerido é opcional, então não validamos aqui

    // Documento do respondente agora é opcional
    // if (!respondentDocument) {
    //   toast.error('Documento do requerido é obrigatório!');
    //   console.log('❌ Erro: Documento do respondente está vazio');
    //   console.log('❌ docType:', docType);
    //   console.log('❌ cpf:', cpf);
    //   console.log('❌ cnpj:', cnpj);
    //   return;
    // }

    // Validações de tamanho do documento agora são opcionais
    // if (docType === 'cpf' && respondentDocument.length !== 11) {
    //   toast.error('CPF deve ter 11 dígitos!');
    //   return;
    // }

    // if (docType === 'cnpj' && respondentDocument.length !== 14) {
    //   toast.error('CNPJ deve ter 14 dígitos!');
    //   return;
    // }

    if (!conflictType) {
      toast.error('Tipo de conflito é obrigatório!');
      return;
    }

    if (!descriptionTrimmed) {
      toast.error('Descrição é obrigatória!');
      return;
    }

    if (descriptionTrimmed.length < 10) {
      toast.error('Descrição deve ter pelo menos 10 caracteres!');
      return;
    }

    try {
      // Variável para armazenar o ID do respondente (usado em create e edit)
      let respondentId = '';

      if (mode === 'create') {
        // Checar se o respondent_email já existe como usuário
        const respondentEmail =
          (document.getElementById('emailRequerido') as HTMLInputElement)?.value?.trim() || '';
        if (respondentEmail) {
          try {
            const res = await api.get(
              `/users/check-email?email=${encodeURIComponent(respondentEmail)}`,
            );
            if (res.data.exists && res.data.id) {
              respondentId = res.data.id;
            } else {
              // ✅ CORREÇÃO: Não criar usuário para requerido
              // Os dados do requerido são salvos diretamente na tabela conflict (campos legados)
              console.log(
                '🔍 ConflictModal - Requerido não é usuário, será salvo como dados legados',
              );
              // respondentId permanece vazio, dados serão salvos nos campos legados
            }
          } catch (err) {
            toast.error('Erro ao verificar usuário do requerido.');
            return;
          }
        }

        // Criação: usar FormData se houver arquivos
        const formData = new FormData();
        console.log('🔍 ConflictModal - Dados do usuário:', {
          id: user.id,
          email: user.email,
          chamber_id: user.chamber_id,
        });

        formData.append('submitted_by_id', user.id);

        // Lógica diferenciada baseada no perfil
        if (isApplicant) {
          // Para SOLICITANTE: definir o usuário logado como applicant_id
          formData.append('applicant_id', user.id);
          // Para SOLICITANTE: criar/encontrar usuário do requerente
          let claimantId = '';
          if (claimantEmail) {
            try {
              const res = await api.get(
                `/users/check-email?email=${encodeURIComponent(claimantEmail)}`,
              );
              if (res.data.exists && res.data.id) {
                claimantId = res.data.id;
              } else {
                // Se não existe, cria usuário do requerente
                try {
                  const createRes = await api.post('/users/public', {
                    email: claimantEmail,
                    password: 'Mudar@123',
                    name: claimantNameTrimmed,
                  });
                  claimantId = createRes.data.id;
                } catch (createErr: any) {
                  console.error(
                    '🔍 ConflictModal - Erro ao criar usuário do requerente:',
                    createErr,
                  );
                  toast.error(
                    'Erro ao criar usuário do requerente. Verifique os dados informados.',
                  );
                  return;
                }
              }
            } catch (err) {
              toast.error('Erro ao verificar usuário do requerente.');
              return;
            }
          }
          formData.append('claimant_id', claimantId || '');
        } else {
          // Para REQUERENTE: usuário logado é o requerente
          formData.append('claimant_id', user.id);
        }

        // Não enviar status - deixar o backend definir o padrão (UNDER_ANALYSIS)
        formData.append('chamber_id', user.chamber_id || ''); // Câmara do usuário

        console.log('🔍 ConflictModal - chamber_id sendo enviado:', user.chamber_id || '');

        // Adicionar respondent_id se foi criado/encontrado
        if (respondentId) {
          formData.append('respondent_id', respondentId);
        }

        formData.append('respondent_name', respondentNameTrimmed);
        formData.append('respondent_email', respondentEmail);
        // Enviar múltiplos WhatsApps (primeiro como campo legado, depois como array)
        const primaryWhatsapp = respondentWhatsapps[0] || '';
        formData.append('respondent_whatsapp', primaryWhatsapp);

        // Enviar array de WhatsApps
        console.log('🔍 ConflictModal - Enviando WhatsApps:', respondentWhatsapps);
        const validWhatsapps = respondentWhatsapps.filter(w => w.trim());
        console.log('🔍 ConflictModal - WhatsApps válidos:', validWhatsapps);

        // Enviar como JSON string para garantir que o array seja processado corretamente
        formData.append('respondent_whatsapps', JSON.stringify(validWhatsapps));

        // Adicionar dados do requerente se perfil é APPLICANT
        if (isApplicant) {
          formData.append('claimant_name', claimantNameTrimmed);
          formData.append('claimant_email', claimantEmail);
          const primaryClaimantWhatsapp = claimantWhatsapps[0] || '';
          formData.append('claimant_whatsapp', primaryClaimantWhatsapp);

          const validClaimantWhatsapps = claimantWhatsapps.filter(w => w.trim());
          formData.append('claimant_whatsapps', JSON.stringify(validClaimantWhatsapps));

          if (claimantDocument) {
            formData.append('claimant_document_type', claimantDocType === 'cpf' ? 'CPF' : 'CNPJ');
            formData.append('claimant_document', claimantDocument);
          } else {
            formData.append('claimant_document_type', '');
            formData.append('claimant_document', '');
          }
        }
        // Só enviar tipo e documento se o documento não estiver vazio
        if (respondentDocument) {
          formData.append('respondent_document_type', docType === 'cpf' ? 'CPF' : 'CNPJ');
          formData.append('respondent_document', respondentDocument);
        } else {
          formData.append('respondent_document_type', '');
          formData.append('respondent_document', '');
        }
        formData.append('conflict_type', conflictType);
        formData.append('description', descriptionTrimmed);
        const convertedValue = value ? convertBrazilianToAmerican(value) : '0';
        const parsedValue = parseFloat(convertedValue);
        formData.append('cause_value', (parsedValue || 0).toString());
        // Sempre salvar como false para novos conflitos
        formData.append('has_judicial_process', 'false');
        files.forEach(file => formData.append('documents', file));
        await api.post('/conflicts', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        notify.success(SYSTEM_MESSAGES.SUCCESS.CONFLICT_CREATED);
      } else {
        // Edição: buscar respondentId se necessário
        if (respondentEmail) {
          try {
            const res = await api.get(
              `/users/check-email?email=${encodeURIComponent(respondentEmail)}`,
            );
            if (res.data.exists && res.data.id) {
              respondentId = res.data.id;
            }
          } catch (err) {
            console.log('⚠️ Não foi possível verificar o email do respondente:', err);
          }
        }

        console.log('🔍 Edição - respondentId encontrado:', respondentId);

        // Edição: sempre PATCH JSON puro
        const payload: any = {
          submitted_by_id: user.id,
          claimant_id: user.id, // Usuário logado é o requerente
          respondent_name: respondentNameTrimmed,
          respondent_email: respondentEmail,
          respondent_whatsapp: respondentWhatsapps[0] || '',
          respondent_whatsapps: respondentWhatsapps.filter(w => w.trim()),
          respondent_document_type: respondentDocument ? (docType === 'cpf' ? 'CPF' : 'CNPJ') : '',
          respondent_document: respondentDocument || '',
          conflict_type: conflictType,
          description: descriptionTrimmed,
          cause_value: value ? parseFloat(convertBrazilianToAmerican(value)) : 0,
          has_judicial_process: false,
          // Adicionar respondent_id se disponível
          ...(respondentId && { respondent_id: respondentId }),
          // NÃO envie existing_documents
        };

        // ✅ CORREÇÃO: Adicionar dados do requerente se perfil é APPLICANT
        if (isApplicant) {
          // ✅ NOVA CORREÇÃO: Verificar se email do requerente já existe
          let claimantId = '';
          if (claimantEmail) {
            try {
              const res = await api.get(
                `/users/check-email?email=${encodeURIComponent(claimantEmail)}`,
              );
              if (res.data.exists && res.data.id) {
                claimantId = res.data.id;
                console.log('🔍 Edição - Requerente já existe, usando ID:', claimantId);
              } else {
                console.log(
                  '🔍 Edição - Requerente não existe, será criado/atualizado via backend',
                );
              }
            } catch (err) {
              console.error('🔍 Edição - Erro ao verificar email do requerente:', err);
              // Continuar mesmo com erro na verificação
            }
          }

          payload.claimant_name = claimantNameTrimmed;
          payload.claimant_email = claimantEmail;
          const primaryClaimantWhatsapp = claimantWhatsapps[0] || '';
          payload.claimant_whatsapp = primaryClaimantWhatsapp;
          payload.claimant_whatsapps = claimantWhatsapps.filter(w => w.trim());

          if (claimantDocument) {
            payload.claimant_document_type = claimantDocType === 'cpf' ? 'CPF' : 'CNPJ';
            payload.claimant_document = claimantDocument;
          } else {
            payload.claimant_document_type = '';
            payload.claimant_document = '';
          }

          // Adicionar claimant_id se encontrado
          if (claimantId) {
            payload.claimant_id = claimantId;
          }

          console.log('🔍 Edição - Dados do requerente sendo enviados:', {
            claimant_id: payload.claimant_id,
            claimant_name: payload.claimant_name,
            claimant_email: payload.claimant_email,
            claimant_whatsapp: payload.claimant_whatsapp,
            claimant_whatsapps: payload.claimant_whatsapps,
            claimant_document_type: payload.claimant_document_type,
            claimant_document: payload.claimant_document,
          });
        }
        await api.patch(`/conflicts/${initialData.id}`, payload);
        // Se houver arquivos novos, faz upload separado
        if (files.length > 0) {
          const formData = new FormData();
          files.forEach(file => formData.append('documents', file));
          await api.post(`/conflicts/${initialData.id}/documents`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
        notify.success(SYSTEM_MESSAGES.SUCCESS.CONFLICT_UPDATED);
      }
      // Limpar os campos do formulário
      setCpf('');
      setCnpj('');
      setDescription('');
      setValue('');
      setFiles([]);
      setExistingDocuments([]);
      onOpenChange(false);
      if (onConflictAdded) {
        console.log('🔍 ConflictModal - Chamando onConflictAdded callback');
        onConflictAdded();
      } else {
        console.log('⚠️ ConflictModal - onConflictAdded callback não fornecido');
      }
    } catch (err: any) {
      console.error('🔍 ConflictModal - Erro capturado:', err);

      // Tratar erros de validação da API
      if (err.response?.data?.message && Array.isArray(err.response.data.message)) {
        const validationErrors = err.response.data.message;
        const friendlyErrors = mapErrorMessages(validationErrors);

        // Mostrar cada erro de validação
        friendlyErrors.forEach((errorMsg: string) => {
          toast.error(errorMsg, {
            duration: 6000,
            position: 'top-center',
            style: {
              background: '#fee2e2',
              color: '#dc2626',
              border: '1px solid #fecaca',
            },
          });
        });

        // Mostrar mensagem geral
        toast.error(
          `Encontrados ${friendlyErrors.length} problema(s) no formulário. Verifique os campos destacados.`,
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
        // Erro genérico
        const errorMessage = err.response?.data?.message || err.message || 'Erro desconhecido';
        toast.error(
          `Erro ao ${mode === 'create' ? 'cadastrar' : 'atualizar'} conflito: ${errorMessage}`,
          {
            duration: 4000,
            position: 'top-right',
          },
        );
      }
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto m-4">
        <div className="p-6 border-b border-gray-200 flex justify-between items-start">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {mode === 'create' ? 'Adicionar Conflito' : 'Editar Conflito'}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Preencha os dados abaixo para {mode === 'create' ? 'cadastrar' : 'atualizar'} um
              conflito
            </p>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="text-gray-400 hover:text-gray-600 transition-colors duration-200 p-1 rounded-full hover:bg-gray-100"
            title="Fechar modal"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          {/* REQUERENTE - Só mostrar se perfil é APPLICANT */}
          {isApplicant && (
            <div className="bg-blue-50 p-4 rounded-md">
              <h3 className="text-lg font-semibold mb-3">Dados do Requerente</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="nomeRequerente">
                    Nome do Requerente <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="nomeRequerente"
                    type="text"
                    placeholder="Nome completo"
                    value={claimantName}
                    onChange={e => setClaimantName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="emailRequerente">
                    Email do Requerente <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="emailRequerente"
                    type="email"
                    placeholder="email@exemplo.com"
                    value={claimantEmail}
                    onChange={e => setClaimantEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="md:col-span-2">
                  <Label>WhatsApp(s) do Requerente</Label>
                  <div className="space-y-2">
                    {claimantWhatsapps.map((whatsapp, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <Input
                          type="tel"
                          placeholder="(00) 00000-0000"
                          maxLength={15}
                          value={whatsapp}
                          onChange={e => updateClaimantWhatsapp(index, e.target.value)}
                          className="flex-1"
                        />
                        {claimantWhatsapps.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => removeClaimantWhatsapp(index)}
                            className="px-2 py-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            ✕
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addClaimantWhatsapp}
                      className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                    >
                      + Adicionar WhatsApp
                    </Button>
                  </div>
                </div>
                <div>
                  <Label>Documento do Requerente</Label>
                  <div className="flex space-x-4 mt-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="claimant-cpf"
                        checked={claimantDocType === 'cpf'}
                        onChange={() => setClaimantDocType('cpf')}
                        className="w-4 h-4"
                      />
                      <Label htmlFor="claimant-cpf">CPF</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="claimant-cnpj"
                        checked={claimantDocType === 'cnpj'}
                        onChange={() => setClaimantDocType('cnpj')}
                        className="w-4 h-4"
                      />
                      <Label htmlFor="claimant-cnpj">CNPJ</Label>
                    </div>
                  </div>
                  {claimantDocType === 'cpf' && (
                    <Input
                      className="mt-2"
                      placeholder="000.000.000-00"
                      value={claimantCpf}
                      onChange={e => {
                        const formatted = formatCPF(e.target.value);
                        setClaimantCpf(formatted);
                      }}
                    />
                  )}
                  {claimantDocType === 'cnpj' && (
                    <Input
                      className="mt-2"
                      placeholder="00.000.000/0000-00"
                      value={claimantCnpj}
                      onChange={e => {
                        const formatted = formatCNPJ(e.target.value);
                        setClaimantCnpj(formatted);
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {/* REQUERIDO */}
          <div className="bg-gray-50 p-4 rounded-md">
            <h3 className="text-lg font-semibold mb-3">Dados do Requerido</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nomeRequerido">
                  Nome do Requerido <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="nomeRequerido"
                  type="text"
                  placeholder="Nome completo"
                  value={respondentName}
                  onChange={e => {
                    setRespondentName(e.target.value);
                    // Atualizar o initialData se necessário
                    if (initialData) {
                      initialData.respondent_name = e.target.value;
                    }
                  }}
                  required
                />
              </div>
              <div>
                <Label htmlFor="emailRequerido">
                  Email do Requerido <span className="text-gray-500 text-sm">(opcional)</span>
                </Label>
                <Input
                  id="emailRequerido"
                  type="email"
                  placeholder="email@exemplo.com"
                  value={respondentEmail}
                  onChange={e => {
                    setRespondentEmail(e.target.value);
                    if (initialData) {
                      initialData.respondent_email = e.target.value;
                    }
                  }}
                />
              </div>
              <div className="md:col-span-2">
                <Label>WhatsApp(s) do Requerido</Label>
                <div className="space-y-2">
                  {respondentWhatsapps.map((whatsapp, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <Input
                        type="tel"
                        placeholder="(00) 00000-0000"
                        maxLength={15}
                        value={whatsapp}
                        onChange={e => updateWhatsapp(index, e.target.value)}
                        className="flex-1"
                      />
                      {respondentWhatsapps.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeWhatsapp(index)}
                          className="px-2 py-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          ✕
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addWhatsapp}
                    className="w-full text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                  >
                    + Adicionar WhatsApp
                  </Button>
                </div>
              </div>
              <div>
                <Label>
                  Documento <span className="text-red-500">*</span>
                </Label>
                <div className="flex space-x-4 mt-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="cpf"
                      checked={docType === 'cpf'}
                      onChange={() => setDocType('cpf')}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="cpf">CPF</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input
                      type="radio"
                      id="cnpj"
                      checked={docType === 'cnpj'}
                      onChange={() => setDocType('cnpj')}
                      className="w-4 h-4"
                    />
                    <Label htmlFor="cnpj">CNPJ</Label>
                  </div>
                </div>
                {docType === 'cpf' && (
                  <Input
                    className="mt-2"
                    placeholder="000.000.000-00"
                    value={cpf}
                    onChange={e => {
                      const formatted = formatCPF(e.target.value);
                      setCpf(formatted);
                    }}
                  />
                )}
                {docType === 'cnpj' && (
                  <Input
                    className="mt-2"
                    placeholder="00.000.000/0000-00"
                    value={cnpj}
                    onChange={e => {
                      const formatted = formatCNPJ(e.target.value);
                      setCnpj(formatted);
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* INFORMAÇÕES DO CONFLITO */}
          <div className="bg-gray-50 p-4 rounded-md">
            <h3 className="text-lg font-semibold mb-3">Informações do Conflito</h3>

            <div className="mt-2">
              <Label>
                Tipo de Conflito <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2">
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'FAMILY' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('FAMILY')}
                >
                  <input type="radio" checked={conflictType === 'FAMILY'} readOnly />
                  <span className="font-medium">Família</span>
                </div>
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'DEBT' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('DEBT')}
                >
                  <input type="radio" checked={conflictType === 'DEBT'} readOnly />
                  <span className="font-medium">Dívida</span>
                </div>
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'LABOR' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('LABOR')}
                >
                  <input type="radio" checked={conflictType === 'LABOR'} readOnly />
                  <span className="font-medium">Trabalhista</span>
                </div>
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'CONDOMINIUM' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('CONDOMINIUM')}
                >
                  <input type="radio" checked={conflictType === 'CONDOMINIUM'} readOnly />
                  <span className="font-medium">Condomínio</span>
                </div>
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'CONSUMER' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('CONSUMER')}
                >
                  <input type="radio" checked={conflictType === 'CONSUMER'} readOnly />
                  <span className="font-medium">Consumidor</span>
                </div>
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'BUSINESS' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('BUSINESS')}
                >
                  <input type="radio" checked={conflictType === 'BUSINESS'} readOnly />
                  <span className="font-medium">Empresarial</span>
                </div>
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'CONTRACTUAL' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('CONTRACTUAL')}
                >
                  <input type="radio" checked={conflictType === 'CONTRACTUAL'} readOnly />
                  <span className="font-medium">Contratual</span>
                </div>
                <div
                  className={`flex items-center space-x-2 border rounded-md p-2 cursor-pointer transition-colors ${conflictType === 'OTHER' ? 'bg-yellow-100 border-yellow-500' : ''}`}
                  onClick={() => setConflictType('OTHER')}
                >
                  <input type="radio" checked={conflictType === 'OTHER'} readOnly />
                  <span className="font-medium">Outro</span>
                </div>
              </div>
            </div>

            <div className="mt-4">
              <Label htmlFor="description">
                Descrição do Conflito <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="description"
                placeholder="Descreva os detalhes do conflito"
                className="h-24"
                value={description}
                onChange={e => setDescription(e.target.value)}
              />
            </div>

            <div className="mt-4">
              <Label htmlFor="value">Valor da Causa</Label>
              <CurrencyInput
                id="value"
                placeholder="R$ 0,00"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                decimalsLimit={2}
                decimalSeparator=","
                groupSeparator="."
                prefix="R$ "
                value={value}
                onValueChange={setValue}
              />
            </div>

            <div className="mt-4">
              <Label>Documentos (opcional)</Label>
              {/* Área de upload e lista de arquivos */}
              <div className="mb-4">
                <input
                  type="file"
                  multiple
                  className="hidden"
                  id="file-upload"
                  onChange={handleFileChange}
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer border-2 border-dashed border-gray-300 rounded-lg p-6 flex flex-col items-center justify-center text-center text-gray-500 hover:bg-gray-50 transition mb-2"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-10 w-10 mb-2"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M7 16V4a1 1 0 011-1h8a1 1 0 011 1v12m-4 4h-4a1 1 0 01-1-1v-4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1z"
                    />
                  </svg>
                  <span>Adicionar ou arraste arquivos</span>
                  <span className="text-xs text-muted-foreground">
                    PDF, DOC, DOCX, JPG, PNG, GIF até 5MB
                  </span>
                </label>

                {/* Documentos existentes (em modo de edição) */}
                {existingDocuments.length > 0 && (
                  <>
                    <h4 className="text-sm font-medium mt-4 mb-2">Documentos existentes:</h4>
                    <ul>
                      {existingDocuments.map((doc, idx) => (
                        <li
                          key={`existing-${doc.id}`}
                          className="flex items-center justify-between border-b py-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-gray-700">{doc.name}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeExistingDocument(idx)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={18} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}

                {/* Novos arquivos */}
                {files.length > 0 && (
                  <>
                    <h4 className="text-sm font-medium mt-4 mb-2">Novos arquivos:</h4>
                    <ul>
                      {files.map((file, idx) => (
                        <li
                          key={`new-${idx}`}
                          className="flex items-center justify-between border-b py-2"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-gray-700">{file.name}</span>
                            <span className="text-xs text-gray-400 ml-2">
                              {formatFileSize(file.size)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(idx)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={18} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 p-6 border-t border-gray-200">
          <button
            className="px-4 py-2 text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50"
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </button>
          <button
            className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 px-6 rounded"
            onClick={e => {
              e.preventDefault();
              handleSave();
            }}
          >
            {mode === 'create' ? 'Salvar' : 'Atualizar'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConflictModal;

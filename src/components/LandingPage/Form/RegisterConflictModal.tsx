import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
// Form components removed - using custom implementation
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import toast from 'react-hot-toast';
import { Upload, X, CheckCircle } from 'lucide-react';
import axios from 'axios';
import { cn } from '@/lib/utils';
import { IMaskInput } from 'react-imask';
import { InitialFormData } from './InitialFormData';
import { RespondentFormData } from './RespondentFormData';
import { DetailedFormData } from './DetailedFormData';
import { SuccessLeadModal } from './SuccessLeadModal';
import { mapErrorMessages, isValidEmail, getEmailErrorMessage } from '@/utils/errorMessages';
import imageCompression from 'browser-image-compression';

// Seleciona a URL da API
const apiBaseUrl = import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api';

if (!apiBaseUrl) {
  throw new Error('API base URL não definida! Verifique as variáveis de ambiente.');
}

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    Accept: 'application/json',
  },
  withCredentials: false,
});

const conflictSchema = z.object({
  chamber_id: z.string().min(1, 'Selecione uma câmara'),
  ar_selected: z.boolean().default(false),
  is_claimant: z.boolean({
    required_error: 'Obrigatório escolher uma das opções',
    invalid_type_error: 'Obrigatório escolher uma das opções',
  }),
  claimant_name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
  claimant_email: z.string().email('E-mail inválido'),
  claimant_whatsapp: z
    .string()
    .min(10, 'O número deve ter pelo menos 10 dígitos')
    .regex(/^[0-9]+$/, 'O número deve conter apenas dígitos'),
  claimant_type: z.enum(['pf', 'pj']),
  claimant_document: z
    .string()
    .optional()
    .refine(
      val => {
        if (!val || val === '') return true; // Documento é opcional
        const digits = val.replace(/\D/g, '');
        return digits.length === 11 || digits.length === 14;
      },
      {
        message: 'CPF deve ter 11 dígitos ou CNPJ 14 dígitos',
      },
    )
    .refine(val => !val || val === '' || /^[0-9]+$/.test(val), {
      message: 'O documento deve conter apenas dígitos',
    }),
  applicant_name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres').optional(),
  applicant_email: z.string().email('E-mail inválido').optional(),
  applicant_whatsapp: z
    .string()
    .min(10, 'O número deve ter pelo menos 10 dígitos')
    .regex(/^[0-9]+$/, 'O número deve conter apenas dígitos')
    .optional(),
  applicant_adv: z.enum(['SIM', 'NÃO']).optional(),
  applicant_doc: z.string().optional(),
  respondent_type: z.enum(['pf', 'pj']),
  respondent_document: z
    .string()
    .or(z.literal(''))
    .optional()
    .refine(
      val => {
        if (!val || val === '') return true; // Documento é opcional
        const digits = val.replace(/\D/g, '');
        return digits.length === 11 || digits.length === 14;
      },
      {
        message: 'CPF deve ter 11 dígitos ou CNPJ 14 dígitos',
      },
    )
    .refine(val => !val || val === '' || /^[0-9]+$/.test(val), {
      message: 'O documento deve conter apenas dígitos',
    }),
  respondent_name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
  respondent_email: z
    .string()
    .or(z.literal(''))
    .refine(val => !val || /.+@.+\..+/.test(val), {
      message: 'Email inválido',
    })
    .default(''),
  respondent_whatsapp: z
    .string()
    .min(10, 'O número deve ter pelo menos 10 dígitos')
    .regex(/^[0-9]+$/, 'O número deve conter apenas dígitos'),
  conflict_type: z.string().min(3, 'Selecione o tipo de conflito'),
  description: z.string().min(20, 'A descrição deve ter pelo menos 20 caracteres'),
  resolution_type: z.literal('mediacao'),
  has_judicial_process: z.enum(['sim', 'nao']),
  judicial_process_info: z.string().optional(),
  audience_time_preference: z.enum(['manha', 'tarde', 'noite', 'flexivel']),
  cause_value: z.number().min(0, 'O valor deve ser maior ou igual a zero'),
  terms_accepted: z.boolean().refine(val => val === true, {
    message: 'Você precisa concordar com os termos e condições',
  }),
  claimant_street: z.string().min(1, 'Rua é obrigatória'),
  claimant_number: z.string().min(1, 'Número é obrigatório'),
  claimant_complement: z.string().optional(),
  claimant_cep: z.string().min(1, 'CEP é obrigatório'),
  claimant_neighborhood: z.string().min(1, 'Bairro é obrigatório'),
  claimant_city: z.string().min(1, 'Cidade é obrigatória'),
  claimant_state: z.string().min(1, 'Estado é obrigatório'),
  document_urls: z.array(z.string()).optional().default([]),
});

type ConflictFormValues = z.infer<typeof conflictSchema>;

interface RegisterConflictModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const RegisterConflictModal = ({ isOpen, onClose }: RegisterConflictModalProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [formStep, setFormStep] = useState<'initial' | 'respondent' | 'detailed'>('initial');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isFirstOpen, setIsFirstOpen] = useState(true);
  const [triedSubmit, setTriedSubmit] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const form = useForm<z.infer<typeof conflictSchema>>({
    resolver: zodResolver(conflictSchema),
    mode: 'onChange',
    defaultValues: {
      chamber_id: '',
      ar_selected: false,
      claimant_name: '',
      claimant_email: '',
      claimant_whatsapp: '',
      claimant_type: 'pf',
      claimant_document: '',
      conflict_type: '',
      description: '',
      respondent_name: '',
      respondent_email: '',
      respondent_whatsapp: '',
      resolution_type: 'mediacao',
      has_judicial_process: 'nao',
      judicial_process_info: '',
      audience_time_preference: 'manha',
      cause_value: 0,
      terms_accepted: false,
      respondent_type: 'pf',
      respondent_document: '',
    },
  });

  // Limpar formulário apenas na primeira vez que o modal for aberto
  useEffect(() => {
    if (isOpen && isFirstOpen) {
      form.reset();
      setFiles([]);
      setFormStep('initial');
      setIsFirstOpen(false);
    } else if (!isOpen) {
      setIsFirstOpen(true); // Reseta o flag quando o modal for fechado completamente
    }
  }, [isOpen, form, isFirstOpen]);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
  }, [formStep]);

  // Verificar se todos os campos obrigatórios estão preenchidos
  const isFormValid = form.formState.isValid;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      // Limite de arquivos - não permitir mais que 3 arquivos
      const totalFilesAfterAdd = files.length + selectedFiles.length;
      if (totalFilesAfterAdd > 3) {
        toast.error(
          `Limite máximo de 3 arquivos atingido. Por favor, remova alguns arquivos antes de adicionar novos.`,
          {
            duration: 5000,
            position: 'top-right',
          },
        );
        return;
      }

      // Opções de compressão ultra-agressivas
      const compressOptions = {
        maxSizeMB: 0.3, // reduzido para 300KB
        maxWidthOrHeight: 1024, // reduzida ainda mais a resolução
        useWebWorker: true,
        alwaysKeepResolution: false, // permitir redução de resolução
        initialQuality: 0.7, // qualidade inicial reduzida
      };

      // Processando os arquivos
      const compressedFiles: File[] = [];
      let rejectedFiles = false;
      let successCount = 0;

      // Limite máximo de tamanho por arquivo (ainda mais restrito: 1MB)
      const MAX_FILE_SIZE = 1 * 1024 * 1024;

      for (const file of selectedFiles) {
        try {
          // Verificar o tipo de arquivo - restringir a tipos comuns mais compactos
          const acceptedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
          if (!acceptedTypes.includes(file.type)) {
            toast.error(
              `Tipo de arquivo não suportado: ${file.name}. Use apenas JPG, PNG, WebP ou PDF.`,
              {
                duration: 4000,
                position: 'top-right',
              },
            );
            rejectedFiles = true;
            continue;
          }

          // Verificação prévia de tamanho para rejeitar arquivos muito grandes
          if (file.size > 15 * 1024 * 1024) {
            // > 15MB
            toast.error(
              `Arquivo ${file.name} é muito grande (${(file.size / (1024 * 1024)).toFixed(2)}MB). Limite máximo é 15MB.`,
              {
                duration: 4000,
                position: 'top-right',
              },
            );
            rejectedFiles = true;
            continue;
          }

          // Comprimir imagens
          if (file.type.startsWith('image/')) {
            // Tentativa de compressão em dois níveis se necessário
            let compressedFile = await imageCompression(file, compressOptions);

            // Se ainda estiver muito grande, comprimir ainda mais
            if (compressedFile.size > MAX_FILE_SIZE) {
              const extraCompressOptions = {
                ...compressOptions,
                maxSizeMB: 0.2,
                maxWidthOrHeight: 800,
                initialQuality: 0.6,
              };
              compressedFile = await imageCompression(compressedFile, extraCompressOptions);

              // Terceiro nível de compressão se ainda for grande
              if (compressedFile.size > MAX_FILE_SIZE) {
                const finalCompressOptions = {
                  ...extraCompressOptions,
                  maxSizeMB: 0.1,
                  maxWidthOrHeight: 640,
                  initialQuality: 0.5,
                };
                compressedFile = await imageCompression(compressedFile, finalCompressOptions);
              }
            }

            // Verificar tamanho final
            if (compressedFile.size > MAX_FILE_SIZE) {
              toast.error(
                `Não foi possível reduzir suficientemente o tamanho da imagem ${file.name}`,
                {
                  duration: 4000,
                  position: 'top-right',
                },
              );
              rejectedFiles = true;
              continue;
            }

            compressedFiles.push(compressedFile);
            successCount++;
          } else if (file.type === 'application/pdf') {
            // PDFs são aceitos, mas com limite de tamanho
            if (file.size > MAX_FILE_SIZE) {
              toast.error(
                `O arquivo PDF ${file.name} excede o limite de 1MB. Por favor, reduza o tamanho do arquivo.`,
                {
                  duration: 4000,
                  position: 'top-center',
                },
              );
              rejectedFiles = true;
              continue;
            }
            compressedFiles.push(file);
            successCount++;
          }
        } catch (error) {
          console.error(`[ERRO] Erro ao processar arquivo ${file.name}:`, error);
          toast.error(`Erro ao processar ${file.name}. Por favor, tente outro arquivo.`, {
            duration: 3000,
            position: 'top-center',
          });
          rejectedFiles = true;
        }
      }

      // Adicionar apenas os arquivos processados com sucesso
      if (compressedFiles.length > 0) {
        setFiles(prev => [...prev, ...compressedFiles]);

        // Calcular tamanho total atual
        const totalSizeKB = compressedFiles.reduce((total, file) => total + file.size, 0) / 1024;

        if (successCount > 0) {
          toast.success(
            `${successCount} arquivo(s) adicionado(s) com sucesso! Tamanho total: ${totalSizeKB.toFixed(0)}KB`,
            {
              duration: 3000,
              position: 'top-center',
              icon: '📎',
            },
          );
        }
      }

      // Aviso se alguns arquivos foram rejeitados
      if (rejectedFiles) {
        toast('Alguns arquivos não puderam ser adicionados devido ao tamanho ou formato.', {
          duration: 5000,
          position: 'top-center',
          icon: '⚠️',
        });
      }
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
    toast('Arquivo removido', {
      position: 'top-center',
    });
  };

  const handleSubmit = async (data: ConflictFormValues) => {
    if (!data.terms_accepted) {
      toast.error('Você precisa aceitar os termos e condições para continuar.');
      return;
    }

    // Validação de email no frontend antes de enviar
    if (data.respondent_email && !isValidEmail(data.respondent_email)) {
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

    if (data.claimant_email && !isValidEmail(data.claimant_email)) {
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

    if (data.applicant_email && !isValidEmail(data.applicant_email)) {
      toast.error(getEmailErrorMessage('solicitante'), {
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

    setLoading(true);
    try {
      // Criar um objeto FormData para enviar os arquivos
      const formData = new FormData();

      // Função para converter tipos de conflito do português para inglês
      const convertConflictType = (type: string): string => {
        const conflictTypeMap: Record<string, string> = {
          familia: 'FAMILY',
          divida: 'DEBT',
          condominio: 'CONDOMINIUM',
          consumidor: 'CONSUMER',
          trabalho: 'LABOR',
          negocio: 'BUSINESS',
          contratual: 'CONTRACTUAL',
          outro: 'OTHER',
        };
        return conflictTypeMap[type.toLowerCase()] || type.toUpperCase();
      };

      // Função para converter tipo de resolução
      const convertResolutionType = (type: string): string => {
        const resolutionTypeMap: Record<string, string> = {
          mediacao: 'MEDIATION',
          arbitragem: 'ARBITRATION',
        };
        return resolutionTypeMap[type.toLowerCase()] || type.toUpperCase();
      };

      // Preparar os dados do formulário
      console.log('=== DADOS DO FORMULÁRIO ===');
      console.log('Data recebida:', data);

      const leadData = {
        chamber_id: data.chamber_id || '',
        claimant_name: data.claimant_name || '',
        claimant_email: data.claimant_email || '',
        claimant_whatsapp: data.claimant_whatsapp || '',
        claimant_type: data.claimant_type === 'pf' ? 'CPF' : 'CNPJ',
        claimant_document_type: data.claimant_type === 'pf' ? 'CPF' : 'CNPJ',
        claimant_document: data.claimant_document || '',
        applicant_name: data.applicant_name || '',
        applicant_email: data.applicant_email || '',
        applicant_whatsapp: data.applicant_whatsapp || '',
        applicant_adv: data.applicant_adv || '',
        applicant_doc: data.applicant_doc || '',
        respondent_type: data.respondent_type === 'pf' ? 'CPF' : 'CNPJ',
        respondent_document_type: data.respondent_type === 'pf' ? 'CPF' : 'CNPJ',
        respondent_document: data.respondent_document || '',
        respondent_name: data.respondent_name || '',
        respondent_email: data.respondent_email || '',
        respondent_whatsapp: data.respondent_whatsapp || '',
        conflict_type: convertConflictType(data.conflict_type),
        description: data.description || '',
        resolution_type: convertResolutionType(data.resolution_type),
        has_judicial_process: data.has_judicial_process === 'sim' ? 'sim' : 'nao',
        judicial_process_info: data.judicial_process_info || '',
        terms_accepted: Boolean(data.terms_accepted),
        audience_time_preference: data.audience_time_preference || '',
        cause_value:
          typeof data.cause_value === 'number' ? data.cause_value : Number(data.cause_value) || 0,
        ar_selected: Boolean(data.ar_selected || false),
        source: 'website',
        claimant_street: data.claimant_street || '',
        claimant_number: data.claimant_number || '',
        claimant_complement: data.claimant_complement || '',
        claimant_cep: data.claimant_cep || '',
        claimant_neighborhood: data.claimant_neighborhood || '',
        claimant_city: data.claimant_city || '',
        claimant_state: data.claimant_state || '',
        document_urls: data.document_urls || [],
      };

      console.log('=== DADOS CONVERTIDOS ===');
      console.log('LeadData:', leadData);
      console.log('Conflict Type Original:', data.conflict_type);
      console.log('Conflict Type Convertido:', convertConflictType(data.conflict_type));
      console.log('Resolution Type Original:', data.resolution_type);
      console.log('Resolution Type Convertido:', convertResolutionType(data.resolution_type));

      // Adicionar os dados do formulário ao FormData
      console.log('=== ADICIONANDO AO FORMDATA ===');
      Object.entries(leadData).forEach(([key, value]) => {
        console.log(`Adicionando campo: ${key} = ${value} (tipo: ${typeof value})`);
        if (key === 'cause_value') {
          formData.append(key, String(Number(value) || 0));
        } else if (key === 'document_urls') {
          // Adicionar cada Base64 como um campo separado
          if (Array.isArray(value) && value.length > 0) {
            value.forEach((base64, index) => {
              formData.append(`document_urls[${index}]`, base64);
            });
          }
        } else {
          const stringValue = value === null || value === undefined ? '' : String(value);
          formData.append(key, stringValue);
        }
      });

      // Verificar o tamanho total dos arquivos
      const totalFileSize = files.reduce((total, file) => total + file.size, 0);

      // Limite seguro para upload (mantido em 5MB mas com margem de segurança)
      const MAX_UPLOAD_SIZE = 4.8 * 1024 * 1024; // 4.8MB para garantir que fique abaixo do limite

      if (totalFileSize > MAX_UPLOAD_SIZE) {
        toast.error(
          `Tamanho total dos arquivos (${(totalFileSize / (1024 * 1024)).toFixed(2)}MB) excede o limite de 5MB. Por favor, remova alguns arquivos ou use arquivos menores.`,
          {
            duration: 6000,
            position: 'top-right',
          },
        );
        setLoading(false);
        return;
      }

      // Verificar quantidade de arquivos
      if (files.length > 3) {
        toast.error(`Número máximo de arquivos excedido. O limite é de 3 arquivos.`, {
          duration: 5000,
          position: 'top-right',
        });
        setLoading(false);
        return;
      }

      // Adicionar arquivos ao FormData com tamanho limitado
      files.forEach((file, index) => {
        formData.append('documents', file, file.name);
      });

      // Enviar para o backend
      console.log('=== ENVIANDO PARA O BACKEND ===');
      console.log('URL:', `${apiBaseUrl}/leads/public`);
      console.log('FormData entries:');
      for (const [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }

      const response = await api.post('/leads/public', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      if (response.status === 201) {
        toast.success('Conflito registrado com sucesso! Aguarde o contato da nossa equipe.', {
          duration: 4000,
          position: 'top-center',
        });
        setShowSuccessModal(true);
      } else {
        toast.error('Não foi possível registrar o conflito. Tente novamente.', {
          duration: 2000,
          position: 'top-center',
        });
      }
    } catch (error) {
      console.error('[ERRO] Falha ao registrar lead:', error);

      if (axios.isAxiosError(error) && error.response?.status === 413) {
        console.error('[ERRO] Erro 413: Request Entity Too Large');
        toast.error(
          'Os arquivos anexados são muito grandes. Por favor, limite-se a no máximo 3 arquivos pequenos (até 1MB cada).',
          {
            duration: 8000,
            position: 'top-right',
          },
        );
      } else if (axios.isAxiosError(error)) {
        console.error('[ERRO] Detalhes da resposta:', {
          status: error.response?.status,
          data: error.response?.data,
          headers: error.response?.headers,
        });

        // Tratar erros de validação de forma mais amigável
        const responseData = error.response?.data;

        if (responseData?.message && Array.isArray(responseData.message)) {
          // Erros de validação do NestJS
          const validationErrors = responseData.message;

          // Mapear erros técnicos para mensagens amigáveis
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
          const errorMessage = responseData?.message || error.message || 'Erro desconhecido';
          toast.error(`Erro ao registrar o conflito: ${errorMessage}`, {
            duration: 4000,
            position: 'top-right',
          });
        }
      } else if (error instanceof Error) {
        console.error('[ERRO] Erro inesperado:', error);
        toast.error(`Erro inesperado: ${error.message}`, {
          duration: 4000,
          position: 'top-right',
        });
      } else {
        console.error('[ERRO] Erro desconhecido:', error);
        toast.error('Erro desconhecido ao processar sua solicitação.', {
          duration: 4000,
          position: 'top-right',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  // Adicionar log de depuração do estado do formulário

  const nextStep = () => {
    if (formStep === 'initial') setFormStep('respondent');
    else if (formStep === 'respondent') setFormStep('detailed');
  };

  const prevStep = () => {
    if (formStep === 'respondent') setFormStep('initial');
    else if (formStep === 'detailed') setFormStep('respondent');
  };

  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('overflow-hidden');
    } else {
      document.body.classList.remove('overflow-hidden');
    }
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [isOpen]);

  useEffect(() => {
    if (formStep === 'detailed') {
      setTriedSubmit(false);
      setTimeout(() => {
        form.trigger([
          'conflict_type',
          'description',
          'cause_value',
          'has_judicial_process',
          'audience_time_preference',
          'terms_accepted',
        ]);
      }, 0);
    }
  }, [formStep, form]);

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-4xl mx-4 relative max-h-[90vh] flex flex-col">
            {/* Header fixo */}
            <div className="p-0 border-b">
              <div className="flex justify-between items-center bg-white px-6 py-4 relative">
                <div className="flex items-center gap-4">
                  <h2 className="text-xl font-bold text-black uppercase">REGISTRAR CONFLITO</h2>
                </div>
                <button
                  onClick={onClose}
                  className="text-black hover:text-black absolute right-2 top-2 bg-white/80 rounded-full p-1 shadow transition"
                  aria-label="Fechar"
                >
                  <X className="h-8 w-8" />
                </button>
              </div>
            </div>

            {/* Conteúdo com scroll */}
            <div className="p-6 overflow-y-auto" ref={contentRef}>
              <form
                onSubmit={form.handleSubmit(data => {
                  setTriedSubmit(true);
                  handleSubmit(data);
                })}
                className="space-y-8"
              >
                {/* Informações iniciais */}
                {formStep === 'initial' && (
                  <>
                    <div className="mb-6">
                      <p className="text-gray-600 mb-4">
                        Você está prestes a iniciar um procedimento de Mediação com o apoio da
                        equipe do DATA Mediar — uma plataforma extrajudicial que
                        <strong> resolve conflitos de forma rápida, acessível e 100% legal</strong>,
                        sem precisar entrar com processo na Justiça.
                      </p>
                      <p className="text-gray-600 mb-4">
                        Preencha o formulário abaixo com as informações básicas sobre o conflito.
                        <strong> Após o envio, nossa equipe entrará em contato</strong> para
                        orientar os próximos passos e dar andamento ao seu caso.
                      </p>
                      <div className="flex items-center gap-2 text-gray-600 mb-2">
                        <span>🛡️</span>
                        <span>Tudo é feito com segurança, sigilo e base legal.</span>
                      </div>
                      <div className="flex items-center gap-2 text-gray-600">
                        <span>💬</span>
                        <span>Se tiver dúvidas, fale com nosso time de suporte pelo WhatsApp.</span>
                      </div>
                    </div>
                    <InitialFormData form={form} formStep={formStep} />
                  </>
                )}

                {/* Dados do requerido */}
                {formStep === 'respondent' && (
                  <RespondentFormData form={form} formStep={formStep} />
                )}

                {/* Formulário detalhado */}
                {formStep === 'detailed' && (
                  <DetailedFormData
                    form={form}
                    files={files}
                    onFileChange={handleFileChange}
                    onRemoveFile={removeFile}
                    onSubmit={form.handleSubmit(data => {
                      setTriedSubmit(true);
                      handleSubmit(data);
                    })}
                    triedSubmit={triedSubmit}
                  />
                )}

                {/* Botões de navegação */}
                <div className="flex justify-end gap-4 mt-8">
                  <Button
                    type="button"
                    onClick={onClose}
                    className="border border-slate-600 text-[#4A3B2B] bg-transparent hover:border-brand-gold hover:text-[#4A3B2B] hover:bg-transparent"
                  >
                    Cancelar
                  </Button>
                  {formStep !== 'initial' && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={prevStep}
                      className="border border-slate-600 text-[#4A3B2B] bg-transparent hover:border-brand-gold hover:text-[#4A3B2B] hover:bg-transparent"
                    >
                      Voltar
                    </Button>
                  )}
                  {formStep === 'initial' && (
                    <Button
                      type="button"
                      className="bg-brand-gold text-[#4A3B2B] hover:bg-black hover:text-white hover:border-brand-gold"
                      onClick={async () => {
                        // Remover campos de endereço do array de requiredFields
                        const requiredFields: (keyof ConflictFormValues)[] = [
                          'chamber_id',
                          'is_claimant',
                          'claimant_name',
                          'claimant_email',
                          'claimant_whatsapp',
                          'claimant_type',
                          'claimant_document',
                          'claimant_street',
                          'claimant_number',
                          'claimant_cep',
                          'claimant_neighborhood',
                          'claimant_city',
                          'claimant_state',
                        ];
                        if (!form.getValues('is_claimant')) {
                          requiredFields.push(
                            'applicant_name',
                            'applicant_email',
                            'applicant_whatsapp',
                          );
                        }
                        const valid = await form.trigger(requiredFields);
                        if (valid) setFormStep('respondent');
                      }}
                    >
                      Continuar
                    </Button>
                  )}
                  {formStep === 'respondent' && (
                    <Button
                      type="button"
                      className="bg-brand-gold text-[#4A3B2B] hover:bg-black hover:text-white hover:border-brand-gold"
                      onClick={async () => {
                        const valid = await form.trigger([
                          'respondent_type',
                          'respondent_document',
                          'respondent_name',
                          'respondent_email',
                          'respondent_whatsapp',
                        ] as (keyof ConflictFormValues)[]);
                        if (valid) setFormStep('detailed');
                      }}
                    >
                      Continuar
                    </Button>
                  )}
                  {formStep === 'detailed' && (
                    <Button
                      type="submit"
                      disabled={!isFormValid || loading}
                      className="bg-brand-gold text-[#4A3B2B] hover:bg-black hover:text-white hover:border-brand-gold flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <>
                          <svg
                            className="animate-spin h-5 w-5 mr-2 text-[#4A3B2B]"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="currentColor"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="currentColor"
                              d="M4 12a8 8 0 018-8v8z"
                            ></path>
                          </svg>
                          Enviando...
                        </>
                      ) : (
                        'Registrar Conflito'
                      )}
                    </Button>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      {showSuccessModal && (
        <SuccessLeadModal
          open={showSuccessModal}
          onClose={() => {
            setShowSuccessModal(false);
            onClose();
          }}
        />
      )}
    </>
  );
};

export default RegisterConflictModal;

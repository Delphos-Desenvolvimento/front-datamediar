import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useEffect, useState, useRef } from 'react';
import api from '@/services/api';
import { useAuthStore } from '@/hooks/useAuthStore';
import axios from 'axios';
import toast from 'react-hot-toast';
import { compressAndConvertToBase64 } from '@/utils/image';
import imageCompression from 'browser-image-compression';
import { IMaskInput } from 'react-imask';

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
  // Limita a 11 dígitos (DDD + 9 dígitos)
  const limitedNumbers = numbers.slice(0, 11);

  if (limitedNumbers.length <= 10) {
    return limitedNumbers.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  } else {
    return limitedNumbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  }
}

// Verificar se a função está sendo importada

import { Camera, Upload, X, User, Mail, Phone, MapPin, Edit, Settings } from 'lucide-react';

// Schema de validação com Zod
const profileSchema = z
  .object({
    fullName: z.string().min(3, 'O nome completo é obrigatório.'),
    whatsapp: z
      .string()
      .min(10, 'O WhatsApp é obrigatório.')
      .max(15, 'O WhatsApp deve ter no máximo 11 dígitos.'),
    email: z.string().email('O e-mail é inválido.'),
    documentType: z.enum(['cpf', 'cnpj'], { required_error: 'Selecione o tipo de documento.' }),
    cpf: z.string().optional(),
    cnpj: z.string().optional(),
    address: z.object({
      zipCode: z.string().min(8, 'O CEP é obrigatório.'),
      street: z.string().min(3, 'A rua é obrigatória.'),
      number: z.string().min(1, 'O número é obrigatório.'),
      complement: z.string().optional(),
      neighborhood: z.string().min(3, 'O bairro é obrigatório.'),
      city: z.string().min(3, 'A cidade é obrigatória.'),
      state: z.string().min(2, 'O estado é obrigatório.'),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.documentType === 'cpf' && (!data.cpf || data.cpf.length < 11)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'O CPF é obrigatório.',
        path: ['cpf'],
      });
    }
    if (data.documentType === 'cnpj' && (!data.cnpj || data.cnpj.length < 14)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'O CNPJ é obrigatório.',
        path: ['cnpj'],
      });
    }
  });

type ProfileFormValues = z.infer<typeof profileSchema>;

// Interface para o tipo de perfil
interface UserProfile {
  name: string;
  phones?: Array<{ number: string; is_primary: boolean }>;
  document_type?: string;
  document?: string;
  photos?: Array<{
    id: string;
    photo_base64?: string;
    photo_url?: string;
    file_name?: string;
    file_size?: number;
    mime_type?: string;
    width?: number;
    height?: number;
    is_primary: boolean;
    is_active: boolean;
  }>;
  addresses?: Array<{
    zip_code: string;
    street: string;
    number: string;
    complement?: string;
    district: string;
    city: string;
    state: string;
  }>;
}

const states = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
];

interface ProfileProps {
  onSaveSuccess?: () => void;
}

const Profile = ({ onSaveSuccess }: ProfileProps) => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [photoBase64, setPhotoBase64] = useState<string>('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [tempPhoto, setTempPhoto] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      whatsapp: '',
      email: '',
      documentType: 'cpf',
      cpf: '',
      cnpj: '',
      address: {
        zipCode: '',
        street: '',
        number: '',
        complement: '',
        neighborhood: '',
        city: '',
        state: '',
      },
    },
  });

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = form;

  const zipCode = watch('address.zipCode');
  const documentType = watch('documentType');

  // Função para buscar o perfil do usuário
  const fetchProfile = async () => {
    setLoading(true);
    setError(null);

    try {
      // Usar endpoint específico do perfil em vez de /auth/me
      const response = await api.get('/users/profile');
      const userData = response.data;

      if (!userData || !userData.profile) {
        throw new Error('Dados do usuário inválidos');
      }

      // Atualizar o estado do Zustand com os novos dados
      const { updateUser } = useAuthStore.getState();
      updateUser(userData);

      const profile = userData.profile as UserProfile;
      const resetData: ProfileFormValues = {
        fullName: profile?.name || '',
        email: userData.email || '',
        whatsapp:
          Array.isArray(profile?.phones) && profile.phones.length > 0
            ? (
                profile.phones.find((p: { is_primary: boolean }) => p.is_primary) ||
                profile.phones[0]
              ).number
            : '',
        documentType: (profile?.document_type === 'CNPJ' ? 'cnpj' : 'cpf') as 'cpf' | 'cnpj',
        cpf: profile?.document_type === 'CPF' ? profile?.document || '' : '',
        cnpj: profile?.document_type === 'CNPJ' ? profile?.document || '' : '',
        address: {
          zipCode:
            Array.isArray(profile?.addresses) && profile.addresses.length > 0
              ? profile.addresses[0].zip_code || ''
              : '',
          street:
            Array.isArray(profile?.addresses) && profile.addresses.length > 0
              ? profile.addresses[0].street || ''
              : '',
          number:
            Array.isArray(profile?.addresses) && profile.addresses.length > 0
              ? profile.addresses[0].number || ''
              : '',
          complement:
            Array.isArray(profile?.addresses) && profile.addresses.length > 0
              ? profile.addresses[0].complement || ''
              : '',
          neighborhood:
            Array.isArray(profile?.addresses) && profile.addresses.length > 0
              ? profile.addresses[0].district || ''
              : '',
          city:
            Array.isArray(profile?.addresses) && profile.addresses.length > 0
              ? profile.addresses[0].city || ''
              : '',
          state:
            Array.isArray(profile?.addresses) && profile.addresses.length > 0
              ? profile.addresses[0].state || ''
              : '',
        },
      };

      // Atualiza apenas photo_base64
      if (profile?.photos && profile.photos.length > 0) {
        const primaryPhoto = profile.photos.find(p => p.is_primary && p.is_active);
        if (primaryPhoto?.photo_base64) {
          setPhotoBase64(primaryPhoto.photo_base64);
        } else {
          setPhotoBase64('');
        }
      } else {
        setPhotoBase64('');
      }

      reset(resetData);
    } catch (error) {
      console.error('Erro ao buscar perfil:', error);
      setError('Erro ao carregar dados do perfil');
    } finally {
      setLoading(false);
    }
  };

  // Efeito para carregar o perfil quando o componente for montado
  useEffect(() => {
    fetchProfile();
  }, []); // Executa apenas uma vez quando o componente é montado

  // Buscar endereço pelo CEP
  useEffect(() => {
    const fetchAddress = async (cep: string) => {
      try {
        const response = await axios.get(`https://viacep.com.br/ws/${cep}/json/`);
        const data = response.data;

        if (!data.erro) {
          setValue('address.street', data.logradouro);
          setValue('address.neighborhood', data.bairro);
          setValue('address.city', data.localidade);
          setValue('address.state', data.uf);
        }
      } catch (error) {
        console.error('Erro ao buscar CEP:', error);
      }
    };

    if (zipCode && zipCode.replace(/\D/g, '').length === 8) {
      fetchAddress(zipCode.replace(/\D/g, ''));
    }
  }, [zipCode, setValue]);

  const onSubmit = async (data: ProfileFormValues) => {
    setSaving(true);
    try {
      console.log('🔍 Profile.tsx - onSubmit iniciado');
      console.log('🔍 Profile.tsx - Dados do formulário:', data);

      // Verificar token atual
      const currentToken = localStorage.getItem('auth-token');
      console.log('🔍 Profile.tsx - Token atual:', currentToken ? 'Presente' : 'Ausente');
      console.log('🔍 Profile.tsx - Token (primeiros 50 chars):', currentToken?.substring(0, 50));

      // Verificar se o token ainda é válido
      try {
        console.log('🔍 Profile.tsx - Testando token...');
        await api.get('/auth/me');
        console.log('✅ Profile.tsx - Token válido');
      } catch (tokenError) {
        console.error('❌ Profile.tsx - Token inválido:', tokenError.response?.data);
        toast.error('Sessão expirada. Por favor, faça login novamente.');
        // Redirecionar para login
        window.location.href = '/';
        return;
      }

      const payload = {
        name: data.fullName,
        document_type: data.documentType === 'cpf' ? 'CPF' : 'CNPJ',
        document: data.documentType === 'cpf' ? data.cpf : data.cnpj,
        phones: [
          {
            number: data.whatsapp,
            is_primary: true,
          },
        ],
        addresses: [
          {
            zip_code: data.address.zipCode,
            street: data.address.street,
            number: data.address.number,
            complement: data.address.complement || '',
            district: data.address.neighborhood,
            city: data.address.city,
            state: data.address.state,
            is_primary: true,
          },
        ],
        // Incluindo dados de foto se disponível
        ...(tempPhoto || photoBase64
          ? {
              photo: {
                photo_base64: tempPhoto || photoBase64,
                file_name: selectedFile?.name || 'profile_photo.jpg',
                file_size: selectedFile?.size || 0,
                mime_type: selectedFile?.type || 'image/jpeg',
                width: 400, // Tamanho padrão após compressão
                height: 400, // Tamanho padrão após compressão
              },
            }
          : {}),
      };

      console.log('🔍 Profile.tsx - Payload sendo enviado:', {
        hasPhoto: !!(tempPhoto || photoBase64),
        photoBase64Length: (tempPhoto || photoBase64)?.length,
        selectedFileName: selectedFile?.name,
        selectedFileSize: selectedFile?.size,
        payloadKeys: Object.keys(payload),
        payloadSize: JSON.stringify(payload).length,
      });

      console.log('🔍 Profile.tsx - Fazendo PUT para /users/profile...');
      const updateResponse = await api.put('/users/profile', payload);
      console.log('✅ Profile.tsx - PUT /users/profile bem-sucedido:', updateResponse.data);

      // Limpar estados temporários da foto
      if (tempPhoto) {
        setPhotoBase64(tempPhoto);
        setTempPhoto('');
        setSelectedFile(null);
      }

      // Atualizar o estado do Zustand com os novos dados
      console.log('🔍 Profile.tsx - Fazendo GET para /users/profile...');
      const response = await api.get('/users/profile');
      console.log('🔍 Profile.tsx - Dados atualizados recebidos:', response.data);

      const { updateUser } = useAuthStore.getState();
      console.log('🔍 Profile.tsx - Chamando updateUser com dados:', response.data);
      updateUser(response.data);
      console.log('🔍 Profile.tsx - updateUser concluído');

      toast.success('Perfil atualizado com sucesso!');

      // Fechar modal se a função foi fornecida
      if (onSaveSuccess) {
        console.log('🔍 Profile.tsx - Chamando onSaveSuccess');
        onSaveSuccess();
      }
    } catch (error) {
      console.error('❌ Profile.tsx - Erro ao atualizar perfil:', error);
      console.error('❌ Profile.tsx - Error response:', error.response?.data);
      console.error('❌ Profile.tsx - Error status:', error.response?.status);
      console.error('❌ Profile.tsx - Error message:', error.message);
      toast.error('Erro ao atualizar perfil');
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshData = async () => {
    await fetchProfile();
    toast.success('Dados atualizados!');
  };

  // Função para validar arquivo de imagem
  const validateImageFile = (file: File): boolean => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    if (file.size > maxSize) {
      toast.error('Arquivo muito grande. Máximo 10MB.');
      return false;
    }

    if (!allowedTypes.includes(file.type)) {
      toast.error('Tipo de arquivo não suportado. Use JPG, PNG ou WebP.');
      return false;
    }

    return true;
  };

  // Função para processar e mostrar preview da foto
  const handlePhotoPreview = async (file: File) => {
    if (!validateImageFile(file)) {
      return;
    }

    setUploadingPhoto(true);

    try {
      // Verificar se a função está disponível
      if (typeof compressAndConvertToBase64 !== 'function') {
        throw new Error('Função compressAndConvertToBase64 não está disponível');
      }

      const base64 = await compressAndConvertToBase64(file, 400, 400, 0.6);

      if (!base64 || typeof base64 !== 'string') {
        throw new Error('Compressão retornou resultado inválido');
      }

      setTempPhoto(base64);
      setSelectedFile(file);

      toast.success('Foto processada com sucesso! Será salva quando você salvar o perfil.');
    } catch (error) {
      console.error('❌ Erro ao processar foto:', error);
      toast.error(`Erro ao processar a foto: ${error.message}`);
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Função para remover foto
  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    try {
      await api.delete('/users/profile/photo');

      // Remove apenas photo_base64
      setPhotoBase64('');
      setTempPhoto('');
      setSelectedFile(null);

      toast.success('Foto removida com sucesso!');
    } catch (error) {
      console.error('Erro ao remover foto:', error);
      toast.error('Erro ao remover foto.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Função para abrir seletor de arquivo
  const handleSelectFile = () => {
    console.log('🖱️ Clicou no botão de upload');
    console.log('📁 fileInputRef.current:', fileInputRef.current);
    console.log('🔍 Verificando se input existe...');

    if (fileInputRef.current) {
      console.log('✅ Input encontrado, clicando...');
      fileInputRef.current.click();
    } else {
      console.log('❌ Input não encontrado!');
      console.log('🔍 Tentando encontrar input por querySelector...');

      // Fallback: tentar encontrar o input por querySelector
      const inputElement = document.querySelector(
        'input[type="file"][accept*="image"]',
      ) as HTMLInputElement;
      if (inputElement) {
        console.log('✅ Input encontrado via querySelector, clicando...');
        inputElement.click();
      } else {
        console.log('❌ Input não encontrado nem via querySelector!');
        toast.error('Erro: Input de arquivo não encontrado');
      }
    }
  };

  // Função para lidar com mudança de arquivo
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handlePhotoPreview(file);
    }
  };

  // Gera iniciais do nome
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const userName = user?.profile?.name || user?.name || 'Usuário';
  // Usa apenas tempPhoto (preview) ou photoBase64
  const displayPhotoUrl = tempPhoto || photoBase64;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Carregando perfil...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
          <div className="text-center">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Erro ao carregar</h2>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={fetchProfile}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Meus Dados</h1>
              <p className="text-gray-600 mt-1">Mantenha suas informações sempre atualizadas.</p>
            </div>
            <button
              onClick={handleRefreshData}
              disabled={loading || saving}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                  Atualizando...
                </>
              ) : (
                <>
                  <svg
                    className="w-4 h-4 mr-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  Atualizar Dados
                </>
              )}
            </button>
          </div>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
          {/* Seção de Foto */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
              {/* Avatar */}
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden border-4 border-gray-200">
                  {displayPhotoUrl ? (
                    <img
                      src={displayPhotoUrl}
                      alt={userName}
                      className="w-full h-full object-cover"
                      onLoad={() => console.log('Avatar carregado com sucesso:', displayPhotoUrl)}
                      onError={e => console.log('Erro ao carregar avatar:', e, displayPhotoUrl)}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                      <span className="text-white text-xl font-bold">{getInitials(userName)}</span>
                    </div>
                  )}

                  {uploadingPhoto && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                    </div>
                  )}
                </div>

                <div className="text-xs text-gray-500 mt-2 text-center">
                  {displayPhotoUrl ? 'Foto presente' : 'Sem foto'}
                </div>
              </div>

              {/* Informações e botões */}
              <div className="flex-1 space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{userName}</h3>
                  <p className="text-sm text-gray-500">
                    {tempPhoto && !photoBase64
                      ? 'Preview da foto (será salva com o perfil)'
                      : displayPhotoUrl
                        ? 'Foto personalizada'
                        : 'Sem foto de perfil'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleSelectFile}
                    disabled={uploadingPhoto}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    {tempPhoto
                      ? 'Selecionar Nova Foto'
                      : displayPhotoUrl
                        ? 'Alterar Foto'
                        : 'Adicionar Foto'}
                  </button>

                  {tempPhoto && selectedFile && !photoBase64 && (
                    <div className="text-sm text-green-600 font-medium">
                      ✅ Foto selecionada - será salva com o perfil
                    </div>
                  )}

                  {photoBase64 && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      disabled={uploadingPhoto}
                      className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <X className="w-4 h-4 mr-2" />
                      Remover
                    </button>
                  )}
                </div>

                {/* Dicas */}
                <div className="text-xs text-gray-500 space-y-1">
                  <p>• Formatos aceitos: JPG, PNG, WebP</p>
                  <p>• Tamanho máximo: 10MB</p>
                  <p>• Dimensão recomendada: 400x400 pixels</p>
                </div>
              </div>
            </div>

            {/* Input de arquivo oculto */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Debug do input */}
            <div className="text-xs text-gray-500 mt-2">
              Debug Input: {fileInputRef.current ? '✅ Renderizado' : '❌ Não renderizado'}
            </div>
          </div>

          {/* Dados Pessoais */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <User className="w-5 h-5 mr-2" />
              Dados Pessoais
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Nome Completo */}
              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-2">
                  Nome Completo
                </label>
                <input
                  id="fullName"
                  type="text"
                  {...register('fullName')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Digite seu nome completo"
                />
                {errors.fullName && (
                  <p className="text-red-500 text-sm mt-1">{errors.fullName.message}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  E-mail
                </label>
                <input
                  id="email"
                  type="email"
                  {...register('email')}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                  placeholder="Digite seu e-mail"
                />
                <p className="text-sm text-gray-500 mt-1">E-mail de login não pode ser alterado.</p>
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                )}
              </div>

              {/* WhatsApp */}
              <div>
                <label htmlFor="whatsapp" className="block text-sm font-medium text-gray-700 mb-2">
                  WhatsApp
                </label>
                <Controller
                  name="whatsapp"
                  control={control}
                  render={({ field }) => (
                    <input
                      type="tel"
                      value={field.value}
                      onChange={e => {
                        const formatted = formatPhone(e.target.value);
                        field.onChange(formatted);
                      }}
                      onBlur={field.onBlur}
                      maxLength={15}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="(00) 00000-0000"
                    />
                  )}
                />
                {errors.whatsapp && (
                  <p className="text-red-500 text-sm mt-1">{errors.whatsapp.message}</p>
                )}
              </div>

              {/* Tipo de Documento */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo de Documento
                </label>
                <div className="flex space-x-4">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="cpf"
                      {...register('documentType')}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">CPF</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      value="cnpj"
                      {...register('documentType')}
                      className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">CNPJ</span>
                  </label>
                </div>
                {errors.documentType && (
                  <p className="text-red-500 text-sm mt-1">{errors.documentType.message}</p>
                )}
              </div>

              {/* CPF */}
              {documentType === 'cpf' && (
                <div>
                  <label htmlFor="cpf" className="block text-sm font-medium text-gray-700 mb-2">
                    CPF
                  </label>
                  <Controller
                    name="cpf"
                    control={control}
                    render={({ field }) => (
                      <input
                        value={field.value}
                        onChange={e => {
                          const formatted = formatCPF(e.target.value);
                          field.onChange(formatted);
                        }}
                        onBlur={field.onBlur}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="000.000.000-00"
                      />
                    )}
                  />
                  {errors.cpf && <p className="text-red-500 text-sm mt-1">{errors.cpf.message}</p>}
                </div>
              )}

              {/* CNPJ */}
              {documentType === 'cnpj' && (
                <div>
                  <label htmlFor="cnpj" className="block text-sm font-medium text-gray-700 mb-2">
                    CNPJ
                  </label>
                  <Controller
                    name="cnpj"
                    control={control}
                    render={({ field }) => (
                      <input
                        value={field.value}
                        onChange={e => {
                          const formatted = formatCNPJ(e.target.value);
                          field.onChange(formatted);
                        }}
                        onBlur={field.onBlur}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="00.000.000/0000-00"
                      />
                    )}
                  />
                  {errors.cnpj && (
                    <p className="text-red-500 text-sm mt-1">{errors.cnpj.message}</p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Endereço */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-6 flex items-center">
              <MapPin className="w-5 h-5 mr-2" />
              Endereço
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* CEP */}
              <div>
                <label htmlFor="zipCode" className="block text-sm font-medium text-gray-700 mb-2">
                  CEP
                </label>
                <Controller
                  name="address.zipCode"
                  control={control}
                  render={({ field }) => (
                    <IMaskInput
                      mask="00000-000"
                      value={field.value}
                      onAccept={value => field.onChange(value)}
                      onBlur={field.onBlur}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="00000-000"
                    />
                  )}
                />
                {errors.address?.zipCode && (
                  <p className="text-red-500 text-sm mt-1">{errors.address.zipCode.message}</p>
                )}
              </div>

              {/* Rua */}
              <div className="md:col-span-2">
                <label htmlFor="street" className="block text-sm font-medium text-gray-700 mb-2">
                  Rua
                </label>
                <input
                  type="text"
                  {...register('address.street')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Digite o nome da rua"
                />
                {errors.address?.street && (
                  <p className="text-red-500 text-sm mt-1">{errors.address.street.message}</p>
                )}
              </div>

              {/* Número */}
              <div>
                <label htmlFor="number" className="block text-sm font-medium text-gray-700 mb-2">
                  Número
                </label>
                <input
                  type="text"
                  {...register('address.number')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="123"
                />
                {errors.address?.number && (
                  <p className="text-red-500 text-sm mt-1">{errors.address.number.message}</p>
                )}
              </div>

              {/* Complemento */}
              <div>
                <label
                  htmlFor="complement"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Complemento
                </label>
                <input
                  type="text"
                  {...register('address.complement')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Apto, bloco, etc."
                />
                {errors.address?.complement && (
                  <p className="text-red-500 text-sm mt-1">{errors.address.complement.message}</p>
                )}
              </div>

              {/* Bairro */}
              <div>
                <label
                  htmlFor="neighborhood"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Bairro
                </label>
                <input
                  type="text"
                  {...register('address.neighborhood')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Digite o bairro"
                />
                {errors.address?.neighborhood && (
                  <p className="text-red-500 text-sm mt-1">{errors.address.neighborhood.message}</p>
                )}
              </div>

              {/* Cidade */}
              <div>
                <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-2">
                  Cidade
                </label>
                <input
                  type="text"
                  {...register('address.city')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Digite a cidade"
                />
                {errors.address?.city && (
                  <p className="text-red-500 text-sm mt-1">{errors.address.city.message}</p>
                )}
              </div>

              {/* Estado */}
              <div>
                <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-2">
                  Estado
                </label>
                <select
                  {...register('address.state')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Selecione o estado</option>
                  {states.map(state => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
                {errors.address?.state && (
                  <p className="text-red-500 text-sm mt-1">{errors.address.state.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Botões de Ação */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <div className="flex flex-col sm:flex-row gap-4 justify-end">
              <button
                type="button"
                onClick={() => {
                  reset();
                  if (onSaveSuccess) {
                    onSaveSuccess();
                  }
                }}
                className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 border border-transparent rounded-lg text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2 inline"></div>
                    Salvando...
                  </>
                ) : (
                  'Salvar Alterações'
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;

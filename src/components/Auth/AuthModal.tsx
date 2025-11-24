import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Eye, EyeOff, User, Users, Shield, Building, Camera } from 'lucide-react';
import axios from 'axios';
import { useAuthStore } from '@/hooks/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '@/hooks/useNotifications';
import { usePermissions } from '@/hooks/usePermissions';

const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const api = axios.create({
  baseURL: apiBaseUrl,
  headers: { Accept: 'application/json' },
});

const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin?: (data: LoginFormValues) => Promise<void>;
}

interface AvailableRole {
  role: string;
  conflict_id: string;
  conflict_description: string;
}

const AuthModal = ({ isOpen, onClose, onLogin }: AuthModalProps) => {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requiresRoleSelection, setRequiresRoleSelection] = useState(false);
  const [availableRoles, setAvailableRoles] = useState<AvailableRole[]>([]);
  const [tempUser, setTempUser] = useState<any>(null);
  const navigate = useNavigate();
  const { success, error: showError } = useNotifications();
  const { refetch: refetchPermissions } = usePermissions();

  const rememberedEmail = localStorage.getItem('rememberedEmail');

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: rememberedEmail || '',
      password: '',
      rememberMe: !!rememberedEmail,
    },
  });

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'CLAIMANT':
        return <User className="h-5 w-5" />;
      case 'RESPONDENT':
        return <Users className="h-5 w-5" />;
      case 'MEDIATOR':
        return <Shield className="h-5 w-5" />;
      case 'ARBITRATOR':
        return <Building className="h-5 w-5" />;
      default:
        return <User className="h-5 w-5" />;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'CLAIMANT':
        return 'Requerente';
      case 'RESPONDENT':
        return 'Requerido';
      case 'MEDIATOR':
        return 'Mediador';
      case 'ARBITRATOR':
        return 'Árbitro';
      case 'SECRETARY':
        return 'Secretário';
      case 'APPLICANT':
        return 'Solicitante';
      default:
        return role;
    }
  };

  const handleSubmit = async (data: LoginFormValues) => {
    setError(null);
    setLoading(true);
    try {
      const rememberMe = form.getValues('rememberMe');
      const { email, password } = data;
      const response = await api.post('/auth/login', { email, password });

      // Verificar se precisa de seleção de role
      if (response.data.requires_role_selection) {
        // Role selection required
        setRequiresRoleSelection(true);
        setAvailableRoles(response.data.available_roles);
        setTempUser(response.data.user);
        setLoading(false);
        return;
      }

      // Login normal
      const { access_token, user } = response.data;
      // Aguardar a conclusão do login do Zustand
      await useAuthStore.getState().login(user, access_token, rememberMe);

      // Forçar o carregamento das permissões
      refetchPermissions();

      if (rememberMe) {
        localStorage.setItem('rememberedEmail', user.email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }

      success('Login realizado com sucesso!');

      if (onLogin) {
        await onLogin(data);
      }
      onClose();
      // Navegando após login

      // Aguardar mais tempo para garantir que o estado foi atualizado
      setTimeout(() => {
        // Verificar se o estado foi atualizado corretamente
        const currentUser = useAuthStore.getState().user;
        // Verificando estado após login

        if (currentUser) {
          // Estado atualizado, navegando
          handleNavigation(currentUser);
        } else {
          // Estado não atualizado, tentando novamente
          setTimeout(() => {
            const retryUser = useAuthStore.getState().user;
            // Retry - Estado
            handleNavigation(retryUser || user);
          }, 500);
        }
      }, 1000); // Aumentado para 1000ms para dar tempo das permissões carregarem
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string };
      const errorMessage = error.response?.data?.message || error.message || 'Erro ao fazer login';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setRequiresRoleSelection(false);
    setAvailableRoles([]);
    setTempUser(null);
    setError(null);
  };

  const handleRoleSelection = async (selectedRole: AvailableRole) => {
    setLoading(true);
    try {
      const rememberMe = form.getValues('rememberMe');
      const response = await api.post('/auth/confirm-role', {
        userId: tempUser.id,
        selectedRole: selectedRole.role,
        conflictId: selectedRole.conflict_id,
      });

      const { access_token, user } = response.data;

      // Aguardar a conclusão do login do Zustand
      await useAuthStore.getState().login(user, access_token, rememberMe);
      // Zustand login completed for role selection

      // Forçar o carregamento das permissões
      // Forcing permissions reload for role selection
      refetchPermissions();

      if (rememberMe) {
        localStorage.setItem('rememberedEmail', user.email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }

      success('Login realizado com sucesso!');

      if (onLogin) {
        await onLogin(form.getValues());
      }
      onClose();

      // Aguardar mais tempo para garantir que o estado foi atualizado
      setTimeout(() => {
        // Verificar se o estado foi atualizado corretamente
        const currentUser = useAuthStore.getState().user;
        // Verificando estado após role selection

        if (currentUser) {
          // Estado atualizado, navegando
          handleNavigation(currentUser);
        } else {
          // Estado não atualizado, tentando novamente
          setTimeout(() => {
            const retryUser = useAuthStore.getState().user;
            // Retry - Estado
            handleNavigation(retryUser || user);
          }, 500);
        }
      }, 1000); // Aumentado para 1000ms para dar tempo das permissões carregarem
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } }; message?: string };
      const errorMessage =
        error.response?.data?.message || error.message || 'Erro ao confirmar login';
      setError(errorMessage);
      showError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleNavigation = (user: any) => {
    // Verificar o estado atual do usuário no Zustand
    const currentUser = useAuthStore.getState().user;

    // Usar o usuário do Zustand se disponível, senão usar o passado como parâmetro
    const userToUse = currentUser || user;

    // Função para navegar com fallback
    const navigateWithFallback = (path: string) => {
      // Navegando para o path

      try {
        navigate(path);
        // Navegação realizada com sucesso
      } catch (error) {
        console.error('🔍 AuthModal - Navigation error via navigate:', error);
        // Usando fallback para navegação
        window.location.href = path;
      }
    };

    // Se o usuário tem role de conflito, usar ele para navegação
    if (userToUse.conflict_role) {
      if (userToUse.conflict_role === 'CLAIMANT' || userToUse.conflict_role === 'RESPONDENT') {
        navigateWithFallback('/my-cases');
      } else if (userToUse.conflict_role === 'APPLICANT') {
        navigateWithFallback('/admin/dashboard');
      } else if (userToUse.conflict_role === 'MASTER' || userToUse.conflict_role === 'ADMIN') {
        navigateWithFallback('/admin/dashboard');
      } else if (
        userToUse.conflict_role === 'MEDIATOR' ||
        userToUse.conflict_role === 'ARBITRATOR'
      ) {
        navigateWithFallback('/mediator-arbitrator');
      } else {
        navigateWithFallback('/');
      }
    } else {
      // Se não tem conflict_role, usar o role do usuário
      if (userToUse.role === 'MASTER' || userToUse.role === 'ADMIN') {
        navigateWithFallback('/admin/dashboard');
      } else if (userToUse.role === 'CLAIMANT' || userToUse.role === 'RESPONDENT') {
        navigateWithFallback('/my-cases');
      } else if (userToUse.role === 'APPLICANT') {
        navigateWithFallback('/admin/dashboard');
      } else if (userToUse.role === 'MEDIATOR' || userToUse.role === 'ARBITRATOR') {
        navigateWithFallback('/mediator-arbitrator');
      } else {
        navigateWithFallback('/');
      }
    }
  };

  if (!isOpen) return null;

  // Tela de seleção de role
  if (requiresRoleSelection) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 relative animate-fade-in flex flex-col">
          {/* Header */}
          <div className="flex justify-between items-center p-6 border-b">
            <div>
              <h2 className="text-2xl font-bold text-brand-black">Selecione seu Perfil</h2>
              <p className="text-slate-500 text-sm mt-1">
                Você possui múltiplos perfis diferentes. Escolha como deseja acessar a plataforma.
              </p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="mb-4">
              <div className="flex items-center gap-3 mb-2">
                {tempUser?.photo ? (
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-gray-200 flex items-center justify-center">
                    {tempUser.photo.photo_base64 ? (
                      <img
                        src={tempUser.photo.photo_base64}
                        alt="Foto do usuário"
                        className="w-full h-full object-cover"
                      />
                    ) : tempUser.photo.photo_url ? (
                      <img
                        src={tempUser.photo.photo_url}
                        alt="Foto do usuário"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Camera className="h-6 w-6 text-gray-400" />
                    )}
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                    <User className="h-6 w-6 text-gray-400" />
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-gray-900">{tempUser?.name || 'Usuário'}</p>
                  <p className="text-sm text-gray-600">{tempUser?.email}</p>
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              {availableRoles.map((role, index) => (
                <Card
                  key={index}
                  className="cursor-pointer hover:shadow-md transition-shadow border-2 hover:border-brand-gold"
                  onClick={() => handleRoleSelection(role)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      {getRoleIcon(role.role)}
                      <div>
                        <CardTitle className="text-lg">{getRoleLabel(role.role)}</CardTitle>
                        {/* ✅ REMOVIDO: Descrição do conflito conforme solicitado */}
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>

            {error && <div className="mt-4 text-red-500 text-sm text-center">{error}</div>}

            <div className="mt-6 flex gap-3">
              <Button
                variant="outline"
                onClick={handleBackToLogin}
                className="flex-1"
                disabled={loading}
              >
                Voltar
              </Button>
              <Button onClick={onClose} variant="outline" className="flex-1" disabled={loading}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Tela de login normal
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 relative animate-fade-in flex flex-col">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-2xl font-bold text-brand-black">Entrar na Plataforma</h2>
            <p className="text-slate-500 text-sm mt-1">Acesse sua conta para continuar</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X className="h-6 w-6" />
          </button>
        </div>
        {/* Form */}
        <form onSubmit={form.handleSubmit(handleSubmit)} className="flex flex-col gap-6 p-6">
          <div>
            <label className="block text-sm font-medium text-brand-black mb-1">E-mail</label>
            <Input
              type="email"
              autoComplete="email"
              placeholder="seu@email.com"
              {...form.register('email')}
              className="w-full border border-slate-300 rounded px-3 py-2 focus:ring-2 focus:ring-brand-gold focus:border-brand-gold"
              disabled={loading}
            />
            {form.formState.errors.email && (
              <span className="text-xs text-red-500 mt-1 block">
                {form.formState.errors.email.message}
              </span>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-black mb-1">Senha</label>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Digite sua senha"
                {...form.register('password')}
                className="w-full border border-slate-300 rounded px-3 py-2 pr-10 focus:ring-2 focus:ring-brand-gold focus:border-brand-gold"
                disabled={loading}
              />
              <button
                type="button"
                tabIndex={-1}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-gold"
                onClick={() => setShowPassword(v => !v)}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
            {form.formState.errors.password && (
              <span className="text-xs text-red-500 mt-1 block">
                {form.formState.errors.password.message}
              </span>
            )}
          </div>

          {/* Remember me & Forgot password */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Controller
                name="rememberMe"
                control={form.control}
                render={({ field }) => (
                  <Checkbox
                    id="rememberMe"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={loading}
                  />
                )}
              />
              <Label
                htmlFor="rememberMe"
                className="text-sm font-medium text-gray-600 cursor-pointer select-none"
              >
                Lembre-se de mim
              </Label>
            </div>
            <a href="#" className="text-sm text-brand-gold hover:underline">
              Esqueceu a senha?
            </a>
          </div>
          {error && <div className="text-red-500 text-sm text-center">{error}</div>}
          <Button
            type="submit"
            className="w-full bg-brand-gold text-white hover:bg-brand-gold/90 font-semibold text-base py-2 rounded-lg mt-2"
            disabled={loading || !form.formState.isValid}
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;

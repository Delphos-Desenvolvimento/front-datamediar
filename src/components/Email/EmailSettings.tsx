import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, Settings, Eye, EyeOff, CheckCircle, AlertCircle, TestTube } from 'lucide-react';
import { EmailSettings as EmailSettingsType } from '@/types/email';
import { useNotifications } from '@/hooks/useNotifications';

interface EmailSettingsProps {
  settings: EmailSettingsType | null;
  onSave: (settings: Partial<EmailSettingsType>) => Promise<{ success: boolean; error?: string }>;
  onTest: () => Promise<{ success: boolean; message: string }>;
  loading: boolean;
}

export function EmailSettings({ settings, onSave, onTest, loading }: EmailSettingsProps) {
  const { success, error: showError, warning, info } = useNotifications();
  
  const [formData, setFormData] = useState({
    api_url: settings?.api_url || '',
    api_key: settings?.api_key || '',
    sender_email: settings?.sender_email || '',
    sender_name: settings?.sender_name || '',
  });

  const [showApiKey, setShowApiKey] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      info('Salvando configurações...');
      const result = await onSave(formData);
      if (result.success) {
        success('Configurações salvas com sucesso!');
      } else {
        const errorMessage = result.error || 'Erro ao salvar configurações';
        setError(errorMessage);
        showError(errorMessage);
      }
    } catch (err) {
      console.error('Erro ao atualizar configurações:', err);
      const errorMessage = 'Erro ao atualizar configurações';
      setError(errorMessage);
      showError(errorMessage);
    }
  };

  const handleTestConnection = async () => {
    setTestLoading(true);
    setTestResult(null);
    setError(null);

    try {
      info('Testando conexão com a API...');
      const result = await onTest();
      setTestResult(result.success ? 'success' : 'error');
      
      if (result.success) {
        success('Conexão testada com sucesso!');
      } else {
        showError(result.message || 'Falha no teste de conexão');
      }
    } catch (err) {
      setTestResult('error');
      showError('Erro ao testar conexão');
    } finally {
      setTestLoading(false);
    }
  };

  const maskApiKey = (key: string): string => {
    if (key.length <= 8) return '*'.repeat(key.length);
    return key.substring(0, 4) + '*'.repeat(key.length - 8) + key.substring(key.length - 4);
  };

  return (
    <div className="w-full space-y-6">
      {/* Status da configuração */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Settings className="h-5 w-5" />
            <span>Status da Configuração</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <Badge variant={settings?.is_configured ? 'default' : 'destructive'}>
              {settings?.is_configured ? 'Configurado' : 'Não Configurado'}
            </Badge>
            {settings?.is_configured && (
              <div className="text-sm text-gray-600">API: {settings.api_url}</div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Formulário de configuração */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Configurações da API de Email</CardTitle>
          <CardDescription>Configure as credenciais da API externa de email</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* URL da API */}
            <div className="space-y-2">
              <Label htmlFor="api_url">
                URL da API <span className="text-red-500">*</span>
              </Label>
              <Input
                id="api_url"
                type="url"
                placeholder="https://email.jm2.tec.br/api/send-custom-email"
                value={formData.api_url}
                onChange={e => handleInputChange('api_url', e.target.value)}
                required
              />
            </div>

            {/* API Key */}
            <div className="space-y-2">
              <Label htmlFor="api_key">
                API Key <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="api_key"
                  type={showApiKey ? 'text' : 'password'}
                  placeholder="Digite sua API key"
                  value={formData.api_key}
                  onChange={e => handleInputChange('api_key', e.target.value)}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {formData.api_key && !showApiKey && (
                <div className="text-sm text-gray-500">
                  Chave mascarada: {maskApiKey(formData.api_key)}
                </div>
              )}
            </div>

            {/* Email do Remetente */}
            <div className="space-y-2">
              <Label htmlFor="sender_email">
                Email do Remetente <span className="text-red-500">*</span>
              </Label>
              <Input
                id="sender_email"
                type="email"
                placeholder="remetente@exemplo.com"
                value={formData.sender_email}
                onChange={e => handleInputChange('sender_email', e.target.value)}
                required
              />
            </div>

            {/* Nome do Remetente */}
            <div className="space-y-2">
              <Label htmlFor="sender_name">
                Nome do Remetente <span className="text-red-500">*</span>
              </Label>
              <Input
                id="sender_name"
                type="text"
                placeholder="Nome do Remetente"
                value={formData.sender_name}
                onChange={e => handleInputChange('sender_name', e.target.value)}
                required
              />
            </div>

            <Separator />

            {/* Botões */}
            <div className="flex items-center space-x-4">
              <Button type="submit" disabled={loading} className="flex items-center space-x-2">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Settings className="h-4 w-4" />
                )}
                <span>{loading ? 'Salvando...' : 'Salvar Configurações'}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleTestConnection}
                disabled={testLoading || !formData.api_url || !formData.api_key}
                className="flex items-center space-x-2"
              >
                {testLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <TestTube className="h-4 w-4" />
                )}
                <span>{testLoading ? 'Testando...' : 'Testar Conexão'}</span>
              </Button>
            </div>

            {/* Alert de erro */}
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Resultado do teste */}
            {testResult && (
              <Alert variant={testResult === 'success' ? 'default' : 'destructive'}>
                {testResult === 'success' ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
                <AlertDescription>
                  {testResult === 'success'
                    ? 'Conexão testada com sucesso! As configurações estão corretas.'
                    : 'Falha na conexão. Verifique as configurações e tente novamente.'}
                </AlertDescription>
              </Alert>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

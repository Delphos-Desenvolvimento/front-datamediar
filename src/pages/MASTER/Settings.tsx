import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useNotifications } from '@/hooks/useNotifications';
import {
  Settings,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  Shield,
  Bot,
  CheckCircle,
  AlertCircle,
  Key,
} from 'lucide-react';
import axios from 'axios';

interface SettingsData {
  name: string;
  apiKey: string;
  isEnabled: boolean;
}

const MasterSettings: React.FC = () => {
  const [settings, setSettings] = useState<SettingsData>({
    name: 'Chave Principal',
    apiKey: '',
    isEnabled: false,
  });

  const [showApiKey, setShowApiKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const { success, error } = useNotifications();

  // Carregar configurações da API
  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const apiBaseUrl = import.meta.env.VITE_API_URL;
        const response = await axios.get(`${apiBaseUrl}/settings/artificial-key`);

        setSettings({
          name: response.data.name || 'Chave Principal',
          apiKey: response.data.apiKey || '',
          isEnabled: response.data.isEnabled || false,
        });
      } catch (error) {
        console.error('Erro ao carregar configurações:', error);
        // Se não encontrar configuração, usar valores padrão
        setSettings({
          name: 'Chave Principal',
          apiKey: '',
          isEnabled: false,
        });
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [error]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;

      const payload = {
        name: settings.name,
        apiKey: settings.apiKey,
        isEnabled: settings.isEnabled,
      };

      // Usar apenas o endpoint POST - o backend irá criar ou atualizar automaticamente
      await axios.post(`${apiBaseUrl}/settings/artificial-key`, payload);
      success('Configurações salvas com sucesso!');

      // Recarregar as configurações após salvar
      const response = await axios.get(`${apiBaseUrl}/settings/artificial-key`);
      setSettings({
        name: response.data.name || 'Chave Principal',
        apiKey: response.data.apiKey || '',
        isEnabled: response.data.isEnabled || false,
      });
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      error('Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTestResult(null);
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;
      const response = await axios.post(`${apiBaseUrl}/settings/artificial-key/test`, {
        apiKey: settings.apiKey,
      });

      if (response.data.success) {
        setTestResult('success');
        success('Conexão com Gemini testada com sucesso!');
      } else {
        setTestResult('error');
        error(response.data.message || 'Erro ao testar conexão com Gemini');
      }
    } catch (error) {
      console.error('Erro ao testar conexão:', error);
      setTestResult('error');
      error('Erro ao testar conexão com Gemini');
    }
  };

  const maskApiKey = (key: string) => {
    if (!key) return '';
    if (key.length <= 8) return '*'.repeat(key.length);
    return key.substring(0, 4) + '*'.repeat(key.length - 8) + key.substring(key.length - 4);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center space-x-2">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
          <span className="text-gray-600">Carregando configurações...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col">
      {/* Header Section */}
      <div className="flex-shrink-0 mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Settings className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Configurações Master</h1>
            <p className="text-gray-600">Gerencie as configurações da API do Gemini</p>
          </div>
        </div>
      </div>

      {/* Main Content - Ocupa todo o espaço restante */}
      <div className="flex-1 flex flex-col min-h-0 space-y-6">
        {/* Configurações do Gemini */}
        <Card className="border-0 shadow-lg flex-1 flex flex-col min-h-0">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Bot className="h-6 w-6 text-blue-600" />
                <div>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Configurações do Gemini
                  </CardTitle>
                  <p className="text-sm text-gray-600">
                    Configure a integração com a API do Google Gemini
                  </p>
                </div>
              </div>
              <Badge variant={settings.isEnabled ? 'default' : 'secondary'}>
                {settings.isEnabled ? 'Ativo' : 'Inativo'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col min-h-0 space-y-6">
            {/* Nome da Chave */}
            <div className="space-y-3">
              <Label htmlFor="name" className="text-sm font-medium">
                Nome da Chave
              </Label>
              <Input
                id="name"
                type="text"
                value={settings.name}
                onChange={e => setSettings(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Ex: Chave Principal, Chave de Teste"
              />
              <p className="text-xs text-gray-500">
                Nome para identificar esta chave da API. O nome deve ser GEMINI_KEY
              </p>
            </div>

            {/* Status da API */}
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div
                  className={`w-3 h-3 rounded-full ${settings.isEnabled ? 'bg-green-500' : 'bg-gray-400'}`}
                />
                <span className="font-medium">Status da API</span>
              </div>
              <Switch
                checked={settings.isEnabled}
                onCheckedChange={checked => setSettings(prev => ({ ...prev, isEnabled: checked }))}
              />
            </div>

            {/* Status da Chave Cadastrada */}
            {settings.apiKey ? (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">Chave Cadastrada</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-green-700">
                    {showApiKey ? settings.apiKey : maskApiKey(settings.apiKey)}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="text-green-600 hover:text-green-800"
                  >
                    {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <AlertCircle className="h-4 w-4 text-yellow-600" />
                  <span className="text-sm font-medium text-yellow-800">
                    Nenhuma Chave Cadastrada
                  </span>
                </div>
                <p className="text-sm text-yellow-700">
                  Configure uma chave da API do Gemini para ativar os recursos de IA
                </p>
              </div>
            )}

            {/* Chave da API */}
            <div className="space-y-3">
              <Label htmlFor="apiKey" className="text-sm font-medium">
                {settings.apiKey ? 'Nova Chave da API' : 'Chave da API do Gemini'}
              </Label>
              <div className="relative">
                <Input
                  id="apiKey"
                  type={showApiKey ? 'text' : 'password'}
                  value={showApiKey ? settings.apiKey : maskApiKey(settings.apiKey)}
                  onChange={e => setSettings(prev => ({ ...prev, apiKey: e.target.value }))}
                  placeholder={
                    settings.apiKey
                      ? 'Digite uma nova chave para substituir'
                      : 'Digite sua chave da API'
                  }
                  className="pr-12"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-gray-500">
                {settings.apiKey
                  ? 'Digite uma nova chave para substituir a atual'
                  : 'A chave da API é necessária para usar os recursos de IA do sistema'}
              </p>
            </div>

            {/* Ações */}
            <div className="flex items-center space-x-3 pt-4">
              <Button
                onClick={handleTestConnection}
                variant="outline"
                disabled={!settings.apiKey || !settings.isEnabled}
                style={{
                  color: 'white',
                  borderColor: 'white',
                }}
                className="flex items-center space-x-2 hover:bg-white/10"
              >
                <RefreshCw className="h-4 w-4" style={{ color: 'white' }} />
                <span style={{ color: 'white' }}>Testar Conexão</span>
              </Button>

              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? 'Salvando...' : 'Salvar Configurações'}</span>
              </Button>
            </div>

            {/* Resultado do Teste */}
            {testResult && (
              <Alert
                className={
                  testResult === 'success'
                    ? 'border-green-200 bg-green-50'
                    : 'border-red-200 bg-red-50'
                }
              >
                {testResult === 'success' ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600" />
                )}
                <AlertDescription
                  className={testResult === 'success' ? 'text-green-800' : 'text-red-800'}
                >
                  {testResult === 'success'
                    ? 'Conexão com Gemini estabelecida com sucesso!'
                    : 'Falha na conexão com Gemini. Verifique a chave da API.'}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Informações de Segurança */}
        <Card className="border-0 shadow-lg bg-gradient-to-r from-yellow-50 to-orange-50 flex-shrink-0">
          <CardHeader>
            <div className="flex items-center space-x-3">
              <Shield className="h-6 w-6 text-yellow-600" />
              <div>
                <CardTitle className="text-lg font-bold text-gray-900">Segurança da API</CardTitle>
                <p className="text-sm text-gray-600">
                  Sua chave da API é armazenada de forma segura e criptografada
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Key className="h-4 w-4 text-green-600" />
                <span className="text-sm text-gray-700">Chave criptografada no banco de dados</span>
              </div>
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-blue-600" />
                <span className="text-sm text-gray-700">Comunicação via HTTPS</span>
              </div>
              <div className="flex items-center space-x-2">
                <Settings className="h-4 w-4 text-blue-600" />
                <span className="text-sm text-gray-700">Logs de acesso monitorados</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MasterSettings;

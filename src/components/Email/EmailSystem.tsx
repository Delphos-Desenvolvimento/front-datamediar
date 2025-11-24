import React, { useState, useCallback } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEmailContext, EmailContext } from '@/hooks/useEmailContext';
import { EmailSender } from './EmailSender';
import { EmailTemplates } from './EmailTemplates';
import { EmailHistory } from './EmailHistory';
import { EmailSettings } from './EmailSettings';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Mail, Settings, History, FileText } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';

interface EmailSystemProps {
  context: EmailContext;
  title?: string;
  description?: string;
}

export function EmailSystem({ context, title, description }: EmailSystemProps) {
  const { success, error: showError, warning, info } = useNotifications();

  const {
    settings,
    templates,
    history,
    stats,
    loading,
    error,
    loadSettings,
    loadTemplates,
    loadHistory,
    loadStats,
    saveSettings,
    testConnection,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    sendEmail,
    getEmailDetails,
  } = useEmailContext(context);

  const [activeTab, setActiveTab] = useState('sender');

  // Generate title and description based on context
  const getTitle = useCallback(() => {
    if (title) return title;
    return 'Sistema de Emails da Câmara';
  }, [title]);

  const getDescription = useCallback(() => {
    if (description) return description;
    return 'Gerencie emails específicos desta câmara';
  }, [description]);

  const getContextBadge = useCallback(() => {
    return <Badge variant="secondary">Câmara</Badge>;
  }, []);

  // Wrapper functions to handle the response format from useEmailContext
  const handleCreateTemplate = useCallback(
    async (data: any) => {
      try {
        const result = await createTemplate(data);
        if (result.success) {
          // Recarregar templates após criar
          await loadTemplates();
          return result.template;
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        showError('Erro ao criar template');
        throw error;
      }
    },
    [createTemplate, loadTemplates, showError],
  );

  const handleUpdateTemplate = useCallback(
    async (id: string, data: any) => {
      try {
        const result = await updateTemplate(id, data);
        if (result.success) {
          // Recarregar templates após atualizar
          await loadTemplates();
          return result.template;
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        showError('Erro ao atualizar template');
        throw error;
      }
    },
    [updateTemplate, loadTemplates, showError],
  );

  const handleDeleteTemplate = useCallback(
    async (id: string) => {
      try {
        const result = await deleteTemplate(id);
        if (result.success) {
          // Recarregar templates após deletar
          await loadTemplates();
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        showError('Erro ao excluir template');
        throw error;
      }
    },
    [deleteTemplate, loadTemplates, showError],
  );

  const handleSendEmail = useCallback(
    async (data: any) => {
      try {
        const result = await sendEmail(data);
        if (result.success !== false) {
          // Recarregar histórico após enviar
          await loadHistory();
          await loadStats();
          return result;
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        showError('Erro ao enviar email');
        throw error;
      }
    },
    [sendEmail, loadHistory, loadStats, showError],
  );

  if (loading && !settings && !templates.length && !history.length) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="w-full">
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500 mx-auto mb-4"></div>
              <p className="text-gray-600 text-lg">Carregando sistema de emails...</p>
              <p className="text-gray-500 text-sm">Aguarde um momento</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between bg-white rounded-lg p-6 shadow-sm">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Mail className="h-6 w-6 text-amber-600" />
              <h1 className="text-2xl font-bold text-gray-900">{getTitle()}</h1>
              {getContextBadge()}
            </div>
            <p className="text-gray-600">{getDescription()}</p>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="w-full">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Enviados</CardTitle>
                <Mail className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{stats.total_sent}</div>
              </CardContent>
            </Card>

            <Card className="w-full">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Falharam</CardTitle>
                <AlertCircle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{stats.total_failed}</div>
              </CardContent>
            </Card>

            <Card className="w-full">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Taxa de Sucesso</CardTitle>
                <div className="h-4 w-4 text-blue-600">%</div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {stats.success_rate ? `${(stats.success_rate * 100).toFixed(1)}%` : '0%'}
                </div>
              </CardContent>
            </Card>

            <Card className="w-full">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Templates</CardTitle>
                <FileText className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">{stats.templates_count}</div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow-sm">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-4 rounded-t-lg rounded-b-none">
              <TabsTrigger value="sender" className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Enviar Email
              </TabsTrigger>
              <TabsTrigger value="templates" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Templates
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-2">
                <History className="h-4 w-4" />
                Histórico
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                Configurações
              </TabsTrigger>
            </TabsList>

            <TabsContent value="sender" className="p-6">
              <EmailSender
                isConfigured={loading ? false : (settings?.is_configured ?? false)}
                onEmailSent={() => {
                  loadHistory();
                  loadStats();
                }}
                context={context}
              />
            </TabsContent>

            <TabsContent value="templates" className="p-6">
              <EmailTemplates
                templates={templates}
                onCreate={handleCreateTemplate}
                onUpdate={handleUpdateTemplate}
                onDelete={handleDeleteTemplate}
                loading={loading}
                chamberId={context}
              />
            </TabsContent>

            <TabsContent value="history" className="p-6">
              <EmailHistory
                history={history}
                loading={loading}
                error={error}
                loadHistory={loadHistory}
                getEmailDetails={getEmailDetails}
              />
            </TabsContent>

            <TabsContent value="settings" className="p-6">
              <EmailSettings
                settings={settings}
                onSave={saveSettings}
                onTest={testConnection}
                loading={loading}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

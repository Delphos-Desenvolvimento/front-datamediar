import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Loader2,
  FileText,
  Plus,
  Edit,
  Trash2,
  AlertCircle,
  Eye,
  Code,
  HelpCircle,
  Mail,
} from 'lucide-react';
import { EmailTemplate, TemplateFormData } from '@/types/email';
import { EmailCKEditor } from './CKEditor';
import { useNotifications } from '@/hooks/useNotifications';
import { getAvailablePlaceholders, validateTemplatePlaceholders } from '@/utils/templateUtils';
import { generatePDFHeader, DEFAULT_HEADER_CONFIG } from '@/utils/pdfHeaderUtils';
import { useHeaderConfig, uploadImageFile, HeaderConfig } from '@/hooks/useHeaderConfig';
import { useAuthStore } from '@/hooks/useAuthStore';

interface EmailTemplatesProps {
  templates: EmailTemplate[];
  onCreate: (data: TemplateFormData) => Promise<EmailTemplate>;
  onUpdate: (id: string, data: Partial<TemplateFormData>) => Promise<EmailTemplate>;
  onDelete: (id: string) => Promise<void>;
  loading: boolean;
  chamberId?: string;
}

export function EmailTemplates({
  templates,
  onCreate,
  onUpdate,
  onDelete,
  loading,
  chamberId,
}: EmailTemplatesProps) {
  const { success, error: showError, warning, info } = useNotifications();

  // Hook para gerenciar configurações do cabeçalho
  const { token } = useAuthStore();
  const {
    headerConfig,
    loading: headerLoading,
    error: headerError,
    saveHeaderConfig,
    clearError: clearHeaderError,
  } = useHeaderConfig(chamberId);

  // Estado local para configurações do cabeçalho
  const [localHeaderConfig, setLocalHeaderConfig] = useState<HeaderConfig>({
    chamber_name: DEFAULT_HEADER_CONFIG.chamberName || '',
    address: DEFAULT_HEADER_CONFIG.address || '',
    cnpj: DEFAULT_HEADER_CONFIG.cnpj || '',
    phone: DEFAULT_HEADER_CONFIG.phone || '',
    logo_url: undefined,
  });

  console.log('🔍 EmailTemplates - Componente montado');
  console.log('🔍 EmailTemplates - chamberId:', chamberId);
  console.log('🔍 EmailTemplates - headerConfig inicial:', headerConfig);
  console.log('🔍 EmailTemplates - localHeaderConfig inicial:', localHeaderConfig);
  console.log('🔍 EmailTemplates - localHeaderConfig.logo_url:', localHeaderConfig.logo_url);
  console.log(
    '🔍 EmailTemplates - localHeaderConfig.logo_url type:',
    typeof localHeaderConfig.logo_url,
  );

  // Atualizar configuração local quando carregar do backend
  useEffect(() => {
    console.log('🔍 EmailTemplates - useEffect headerConfig disparado');
    console.log('🔍 EmailTemplates - headerConfig recebido:', headerConfig);
    console.log('🔍 EmailTemplates - headerConfig.logo_url:', headerConfig?.logo_url);
    console.log('🔍 EmailTemplates - headerConfig.logo_url type:', typeof headerConfig?.logo_url);
    console.log(
      '🔍 EmailTemplates - headerConfig.logo_url length:',
      headerConfig?.logo_url?.length || 0,
    );

    if (headerConfig) {
      const newConfig = {
        chamber_name: headerConfig.chamber_name ?? DEFAULT_HEADER_CONFIG.chamberName ?? '',
        address: headerConfig.address ?? DEFAULT_HEADER_CONFIG.address ?? '',
        cnpj: headerConfig.cnpj ?? DEFAULT_HEADER_CONFIG.cnpj ?? '',
        phone: headerConfig.phone ?? DEFAULT_HEADER_CONFIG.phone ?? '',
        logo_url: headerConfig.logo_url,
      };

      console.log('🔍 EmailTemplates - Novo localHeaderConfig:', newConfig);
      console.log('🔍 EmailTemplates - Novo logo_url:', newConfig.logo_url);
      console.log('🔍 EmailTemplates - Novo logo_url type:', typeof newConfig.logo_url);

      setLocalHeaderConfig(newConfig);

      console.log(
        '🔍 EmailTemplates - localHeaderConfig atualizado com logo_url:',
        newConfig.logo_url,
      );
    } else {
      console.log('🔍 EmailTemplates - headerConfig é null/undefined');
    }
  }, [headerConfig]);

  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [formData, setFormData] = useState<TemplateFormData>({
    name: '',
    subject: '',
    html_content: '',
    body: '',
    email_html_content: '',
    email_body: '',
    pdf_html_content: '',
    category: 'custom',
    is_default: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [showPlaceholders, setShowPlaceholders] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Debug: Log dos dados que estão sendo enviados
    console.log('📤 Dados sendo enviados:', formData);
    console.log('📧 email_html_content:', formData.email_html_content);
    console.log('📧 email_body:', formData.email_body);
    console.log('📄 pdf_html_content:', formData.pdf_html_content);

    try {
      if (editingTemplate) {
        info('Atualizando template...');
        await onUpdate(editingTemplate.id, formData);
        success('Template atualizado com sucesso!');
      } else {
        info('Criando novo template...');
        await onCreate(formData);
        success('Template criado com sucesso!');
      }

      // Limpar formulário
      setFormData({
        name: '',
        subject: '',
        html_content: '',
        body: '',
        email_html_content: '',
        email_body: '',
        pdf_html_content: '',
        category: 'custom',
        is_default: false,
      });
      setShowForm(false);
      setEditingTemplate(null);
    } catch (err: any) {
      console.error('Erro ao salvar template:', err);
      const errorMessage = err.message || 'Erro ao salvar template';
      setError(errorMessage);
      showError(errorMessage);
    }
  };

  const handleEdit = (template: EmailTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      subject: template.subject,
      html_content: template.html_content,
      body: template.body,
      email_html_content: template.email_html_content || template.html_content,
      email_body: template.email_body || template.body,
      pdf_html_content: template.pdf_html_content || template.html_content,
      category: template.category,
      is_default: template.is_default || false,
    });
    setShowForm(true);
  };

  const handleDelete = async (templateId: string) => {
    if (confirm('Tem certeza que deseja excluir este template?')) {
      try {
        info('Excluindo template...');
        await onDelete(templateId);
        success('Template excluído com sucesso!');
      } catch (err: any) {
        console.error('Erro ao excluir template:', err);
        const errorMessage = err.message || 'Erro ao excluir template';
        setError(errorMessage);
        showError(errorMessage);
      }
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingTemplate(null);
    setFormData({
      name: '',
      subject: '',
      html_content: '',
      body: '',
      email_html_content: '',
      email_body: '',
      pdf_html_content: '',
      category: 'custom',
      is_default: false,
    });
    setError(null);
  };

  // Função para lidar com upload de logo
  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log('🔍 handleLogoUpload - Iniciando upload...');
    const file = event.target.files?.[0];
    console.log('🔍 handleLogoUpload - Arquivo selecionado:', file);

    if (!file) {
      console.log('🔍 handleLogoUpload - Nenhum arquivo selecionado');
      return;
    }

    try {
      console.log('🔍 handleLogoUpload - Verificando tipo de arquivo:', file.type);
      // Verificar tipo de arquivo
      if (!file.type.startsWith('image/')) {
        console.log('🔍 handleLogoUpload - Tipo de arquivo inválido');
        showError('Por favor, selecione apenas arquivos de imagem');
        return;
      }

      console.log('🔍 handleLogoUpload - Verificando tamanho:', file.size);
      // Verificar tamanho (máximo 2MB)
      if (file.size > 2 * 1024 * 1024) {
        console.log('🔍 handleLogoUpload - Arquivo muito grande');
        showError('A imagem deve ter no máximo 2MB');
        return;
      }

      info('Fazendo upload da imagem...');
      console.log('🔍 handleLogoUpload - Fazendo upload para o servidor...');
      const filePath = await uploadImageFile(file, token || '');
      console.log('🔍 handleLogoUpload - Upload concluído, caminho:', filePath);

      console.log('🔍 handleLogoUpload - Atualizando configuração local...');
      setLocalHeaderConfig(prev => ({
        ...prev,
        logo_url: filePath, // Agora salva o caminho do arquivo
      }));

      console.log('🔍 handleLogoUpload - Upload concluído com sucesso');
      success('Logo enviada com sucesso!');
    } catch (err: any) {
      console.error('❌ Erro ao fazer upload da logo:', err);
      showError('Erro ao fazer upload da logo: ' + err.message);
    }
  };

  // Função para salvar configurações do cabeçalho
  const handleSaveHeaderConfig = async () => {
    try {
      console.log('🔍 EmailTemplates - Salvando configuração:', localHeaderConfig);
      console.log('🔍 EmailTemplates - logo_url sendo salva:', localHeaderConfig.logo_url);
      info('Salvando configurações...');
      const saved = await saveHeaderConfig(localHeaderConfig);

      if (saved) {
        success('Configurações salvas com sucesso!');
      } else {
        showError('Erro ao salvar configurações');
      }
    } catch (err: any) {
      console.error('Erro ao salvar configurações:', err);
      showError('Erro ao salvar configurações: ' + err.message);
    }
  };

  // Função para remover logo
  const handleRemoveLogo = () => {
    setLocalHeaderConfig(prev => ({
      ...prev,
      logo_url: undefined,
    }));
    success('Logo removida');
  };

  return (
    <div className="w-full space-y-6">
      {/* Lista de Templates */}
      <Card className="w-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Templates de Email</span>
              </CardTitle>
              <CardDescription>
                Gerencie templates reutilizáveis para envio de emails
              </CardDescription>
            </div>
            <Button onClick={() => setShowForm(true)} className="flex items-center space-x-2">
              <Plus className="h-4 w-4" />
              <span>Novo Template</span>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {templates.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Nenhum template criado ainda</p>
              <Button variant="outline" onClick={() => setShowForm(true)} className="mt-4">
                Criar Primeiro Template
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {templates.map(template => (
                <div key={template.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <h3 className="font-medium">{template.name}</h3>
                        <Badge variant="outline">{template.category}</Badge>
                        {template.is_default && <Badge variant="default">Padrão</Badge>}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{template.subject}</p>
                      <div className="text-sm text-gray-500 line-clamp-2">
                        {template.html_content ? (
                          <div
                            dangerouslySetInnerHTML={{
                              __html:
                                template.html_content.replace(/<[^>]*>/g, '').substring(0, 150) +
                                '...',
                            }}
                          />
                        ) : (
                          <p>{template.body}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm" onClick={() => handleEdit(template)}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(template.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Formulário de Template */}
      {showForm && (
        <Card className="w-full">
          <CardHeader>
            <CardTitle>{editingTemplate ? 'Editar Template' : 'Novo Template'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Nome */}
              <div className="space-y-2">
                <Label htmlFor="name">
                  Nome do Template <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="Ex: Boas-vindas, Notificação, etc."
                  value={formData.name}
                  onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              {/* Categoria */}
              <div className="space-y-2">
                <Label htmlFor="category">Categoria</Label>
                <Select
                  value={formData.category}
                  onValueChange={value =>
                    setFormData(prev => ({ ...prev, category: value as any }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="notification">Notificação</SelectItem>
                    <SelectItem value="welcome">Boas-vindas</SelectItem>
                    <SelectItem value="report">Relatório</SelectItem>
                    <SelectItem value="contract">Contrato</SelectItem>
                    <SelectItem value="term">Termo</SelectItem>
                    <SelectItem value="agreement">Acordo</SelectItem>
                    <SelectItem value="custom">Personalizado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Assunto */}
              <div className="space-y-2">
                <Label htmlFor="subject">
                  Assunto <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="subject"
                  placeholder="Assunto do email"
                  value={formData.subject}
                  onChange={e => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                  required
                />
              </div>

              {/* Conteúdo do Email */}
              <div className="space-y-2">
                <Label>
                  Conteúdo do Email <span className="text-red-500">*</span>
                </Label>
                <Tabs defaultValue="email" className="w-full">
                  <TabsList className="grid w-full grid-cols-6">
                    <TabsTrigger value="email" className="flex items-center space-x-2">
                      <Mail className="h-4 w-4" />
                      <span>Email</span>
                    </TabsTrigger>
                    <TabsTrigger value="pdf" className="flex items-center space-x-2">
                      <FileText className="h-4 w-4" />
                      <span>PDF</span>
                    </TabsTrigger>
                    <TabsTrigger value="preview" className="flex items-center space-x-2">
                      <Eye className="h-4 w-4" />
                      <span>Preview</span>
                    </TabsTrigger>
                    <TabsTrigger value="html" className="flex items-center space-x-2">
                      <Code className="h-4 w-4" />
                      <span>HTML</span>
                    </TabsTrigger>
                    <TabsTrigger value="placeholders" className="flex items-center space-x-2">
                      <HelpCircle className="h-4 w-4" />
                      <span>Placeholders</span>
                    </TabsTrigger>
                    <TabsTrigger value="header" className="flex items-center space-x-2">
                      <FileText className="h-4 w-4" />
                      <span>Cabeçalho</span>
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="email" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Conteúdo do Email (HTML)</Label>
                      <Alert className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Conteúdo específico para o email:</strong>
                          <br />• Este conteúdo será usado apenas no corpo do email
                          <br />• Para inserir imagens, use a aba "HTML" e adicione manualmente as
                          tags
                          <br />• As imagens serão automaticamente convertidas para base64
                        </AlertDescription>
                      </Alert>
                      <EmailCKEditor
                        value={formData.email_html_content}
                        onChange={htmlContent => {
                          setFormData(prev => ({ ...prev, email_html_content: htmlContent }));
                          // Extrair texto simples do HTML para o campo email_body
                          const tempDiv = document.createElement('div');
                          tempDiv.innerHTML = htmlContent;
                          const plainText = tempDiv.textContent || tempDiv.innerText || '';
                          setFormData(prev => ({ ...prev, email_body: plainText }));
                        }}
                        placeholder="Digite o conteúdo específico para o email..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Conteúdo do Email (Texto Simples)</Label>
                      <Textarea
                        placeholder="Versão em texto simples do email"
                        value={formData.email_body}
                        onChange={e =>
                          setFormData(prev => ({ ...prev, email_body: e.target.value }))
                        }
                        rows={4}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="pdf" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Conteúdo do PDF (HTML)</Label>
                      <Alert className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Conteúdo específico para o PDF:</strong>
                          <br />• Este conteúdo será usado apenas para gerar o PDF anexado
                          <br />• Use formatação adequada para documentos (Times New Roman, 12pt)
                          <br />• O cabeçalho da câmara será adicionado automaticamente
                        </AlertDescription>
                      </Alert>
                      <EmailCKEditor
                        value={formData.pdf_html_content}
                        onChange={htmlContent => {
                          setFormData(prev => ({ ...prev, pdf_html_content: htmlContent }));
                        }}
                        placeholder="Digite o conteúdo específico para o PDF..."
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="preview" className="space-y-4">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Preview do Email</Label>
                        <div className="border rounded-lg p-4 min-h-[200px] bg-white">
                          {formData.email_html_content ? (
                            <div
                              dangerouslySetInnerHTML={{ __html: formData.email_html_content }}
                            />
                          ) : (
                            <div className="text-gray-500 italic">
                              Nenhum conteúdo de email para visualizar. Use a aba "Email" para criar
                              o conteúdo.
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Preview do PDF</Label>
                        <div className="border rounded-lg p-4 min-h-[200px] bg-white">
                          {formData.pdf_html_content ? (
                            <div dangerouslySetInnerHTML={{ __html: formData.pdf_html_content }} />
                          ) : (
                            <div className="text-gray-500 italic">
                              Nenhum conteúdo de PDF para visualizar. Use a aba "PDF" para criar o
                              conteúdo.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="html" className="space-y-4">
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>HTML do Email</Label>
                        <Alert className="mb-4">
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>HTML específico para o email:</strong>
                            <br />• Para inserir imagens:
                            <code className="bg-gray-100 px-1 rounded text-sm block mt-1">
                              &lt;img src="https://exemplo.com/imagem.jpg" alt="Descrição"
                              style="max-width: 300px;"&gt;
                            </code>
                            • Para centralizar texto:
                            <code className="bg-gray-100 px-1 rounded text-sm block mt-1">
                              &lt;p style="text-align: center;"&gt;Texto centralizado&lt;/p&gt;
                            </code>
                          </AlertDescription>
                        </Alert>
                        <Textarea
                          placeholder="Conteúdo HTML do email"
                          value={formData.email_html_content}
                          onChange={e =>
                            setFormData(prev => ({ ...prev, email_html_content: e.target.value }))
                          }
                          rows={8}
                          className="font-mono text-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label>HTML do PDF</Label>
                        <Alert className="mb-4">
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>HTML específico para o PDF:</strong>
                            <br />• Use formatação adequada para documentos
                            <br />• O cabeçalho da câmara será adicionado automaticamente
                          </AlertDescription>
                        </Alert>
                        <Textarea
                          placeholder="Conteúdo HTML do PDF"
                          value={formData.pdf_html_content}
                          onChange={e =>
                            setFormData(prev => ({ ...prev, pdf_html_content: e.target.value }))
                          }
                          rows={8}
                          className="font-mono text-sm"
                        />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="placeholders" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Placeholders Disponíveis</Label>
                      <Alert className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Como usar:</strong>
                          <br />• Use os placeholders abaixo no formato{' '}
                          <code className="bg-gray-100 px-1 rounded text-sm">{`{{placeholder_name}}`}</code>
                          <br />• Eles serão automaticamente substituídos pelos dados reais do lead
                          quando o email for enviado
                          <br />• Exemplo:{' '}
                          <code className="bg-gray-100 px-1 rounded text-sm">
                            Olá {`{{claimant_name}}`}, seu processo tem valor de{' '}
                            {`{{formatted_cause_value}}`}
                          </code>
                        </AlertDescription>
                      </Alert>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                        {getAvailablePlaceholders().map(placeholder => (
                          <div key={placeholder.key} className="border rounded-lg p-3 bg-gray-50">
                            <div className="flex items-center justify-between mb-2">
                              <code className="bg-white px-2 py-1 rounded text-sm font-mono">
                                {`{{${placeholder.key}}}`}
                              </code>
                              <div className="flex space-x-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const textToAdd = `{{${placeholder.key}}}`;
                                    setFormData(prev => ({
                                      ...prev,
                                      email_html_content:
                                        (prev.email_html_content || '') + textToAdd,
                                    }));
                                  }}
                                >
                                  Email
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const textToAdd = `{{${placeholder.key}}}`;
                                    setFormData(prev => ({
                                      ...prev,
                                      pdf_html_content: (prev.pdf_html_content || '') + textToAdd,
                                    }));
                                  }}
                                >
                                  PDF
                                </Button>
                              </div>
                            </div>
                            <p className="text-sm font-medium text-gray-700">
                              {placeholder.description}
                            </p>
                            <p className="text-xs text-gray-500">Ex: {placeholder.example}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="header" className="space-y-4">
                    <div className="space-y-2">
                      <Label>Configuração do Cabeçalho PDF</Label>
                      <Alert className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Configuração do Cabeçalho:</strong>
                          <br />• O cabeçalho será automaticamente incluído nos PDFs gerados
                          <br />• Você pode personalizar as informações da câmara abaixo
                          <br />• O cabeçalho inclui logo, nome da câmara, endereço e contatos
                          <br />• As configurações são salvas automaticamente para esta câmara
                        </AlertDescription>
                      </Alert>

                      {/* Upload de Logo */}
                      <div className="space-y-2">
                        <Label>Logo da Câmara</Label>
                        <div className="flex items-center space-x-4">
                          <div className="flex-1">
                            <Input
                              type="file"
                              accept="image/*"
                              onChange={handleLogoUpload}
                              className="cursor-pointer"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              Formatos: JPG, PNG, GIF. Máximo: 2MB. Será otimizada automaticamente.
                            </p>
                          </div>
                          {localHeaderConfig.logo_url && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleRemoveLogo}
                              className="text-red-600 hover:text-red-700"
                            >
                              Remover
                            </Button>
                          )}
                        </div>

                        {/* Preview da Logo */}
                        {localHeaderConfig.logo_url && (
                          <div className="mt-2 p-2 border rounded bg-white">
                            {/* Botão de teste da URL */}
                            <div className="mb-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const imageUrl = localHeaderConfig.logo_url.startsWith('data:')
                                    ? localHeaderConfig.logo_url
                                    : `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3000'}/${localHeaderConfig.logo_url}`;

                                  console.log('🔍 Testando URL:', imageUrl);
                                  window.open(imageUrl, '_blank');
                                }}
                                className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
                              >
                                Testar URL
                              </button>
                            </div>
                            <img
                              src={(() => {
                                // Se for base64, usar diretamente
                                if (localHeaderConfig.logo_url.startsWith('data:')) {
                                  return localHeaderConfig.logo_url;
                                }

                                // Se for caminho de arquivo, usar endpoint de proxy
                                let baseUrl =
                                  import.meta.env.VITE_API_URL || 'http://localhost:3000';

                                // Corrigir duplicação de /api se existir
                                if (baseUrl.endsWith('/api')) {
                                  baseUrl = baseUrl.replace('/api', '');
                                }

                                const imageUrl = `${baseUrl}/api/email/test-image/${localHeaderConfig.logo_url.split('/').pop()}`;

                                console.log('🔍 EmailTemplates - Logo URL construída:', imageUrl);
                                console.log(
                                  '🔍 EmailTemplates - VITE_API_URL:',
                                  import.meta.env.VITE_API_URL,
                                );
                                console.log(
                                  '🔍 EmailTemplates - localHeaderConfig.logo_url:',
                                  localHeaderConfig.logo_url,
                                );
                                console.log('🔍 EmailTemplates - URL final:', imageUrl);

                                return imageUrl;
                              })()}
                              alt="Logo da câmara"
                              className="max-w-[120px] max-h-[80px] object-contain"
                              onLoad={() =>
                                console.log('🔍 EmailTemplates - Logo carregada com sucesso')
                              }
                              onError={e => {
                                console.error('🔍 EmailTemplates - Erro ao carregar logo:', e);
                                console.error('🔍 EmailTemplates - URL que falhou:', e.target?.src);

                                // Testar URL diretamente
                                const testUrl = e.target?.src;
                                if (testUrl) {
                                  console.log('🔍 EmailTemplates - Testando URL diretamente...');
                                  fetch(testUrl)
                                    .then(response => {
                                      console.log(
                                        '🔍 EmailTemplates - Response status:',
                                        response.status,
                                      );
                                      console.log(
                                        '🔍 EmailTemplates - Response headers:',
                                        response.headers,
                                      );
                                      return response.text();
                                    })
                                    .then(text => {
                                      console.log(
                                        '🔍 EmailTemplates - Response text (first 100 chars):',
                                        text.substring(0, 100),
                                      );
                                    })
                                    .catch(error => {
                                      console.error('🔍 EmailTemplates - Fetch error:', error);
                                    });
                                }
                              }}
                            />
                          </div>
                        )}
                        {!localHeaderConfig.logo_url && (
                          <div className="mt-2 p-2 border rounded bg-gray-50 text-gray-500 text-sm">
                            Nenhuma logo carregada
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="chamberName">Nome da Câmara</Label>
                          <Input
                            id="chamberName"
                            placeholder="Nome da câmara"
                            value={localHeaderConfig.chamber_name}
                            onChange={e => {
                              setLocalHeaderConfig(prev => ({
                                ...prev,
                                chamber_name: e.target.value,
                              }));
                            }}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="address">Endereço</Label>
                          <Input
                            id="address"
                            placeholder="Endereço completo"
                            value={localHeaderConfig.address}
                            onChange={e => {
                              setLocalHeaderConfig(prev => ({
                                ...prev,
                                address: e.target.value,
                              }));
                            }}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="cnpj">CNPJ</Label>
                          <Input
                            id="cnpj"
                            placeholder="CNPJ da câmara"
                            value={localHeaderConfig.cnpj}
                            onChange={e => {
                              setLocalHeaderConfig(prev => ({
                                ...prev,
                                cnpj: e.target.value,
                              }));
                            }}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="phone">Telefone</Label>
                          <Input
                            id="phone"
                            placeholder="Telefone de contato"
                            value={localHeaderConfig.phone}
                            onChange={e => {
                              setLocalHeaderConfig(prev => ({
                                ...prev,
                                phone: e.target.value,
                              }));
                            }}
                          />
                        </div>
                      </div>

                      {/* Botão Salvar */}
                      <div className="flex justify-end">
                        <Button
                          onClick={handleSaveHeaderConfig}
                          disabled={headerLoading}
                          className="flex items-center space-x-2"
                        >
                          {headerLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <FileText className="h-4 w-4" />
                          )}
                          <span>{headerLoading ? 'Salvando...' : 'Salvar Configurações'}</span>
                        </Button>
                      </div>

                      {/* Alert de erro do cabeçalho */}
                      {headerError && (
                        <Alert variant="destructive">
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            {headerError}
                            <Button
                              variant="link"
                              size="sm"
                              onClick={clearHeaderError}
                              className="p-0 h-auto text-white underline"
                            >
                              Fechar
                            </Button>
                          </AlertDescription>
                        </Alert>
                      )}

                      <div className="mt-4 p-4 border rounded-lg bg-gray-50">
                        <Label className="text-sm font-medium">Preview do Cabeçalho</Label>
                        <div
                          className="mt-2 p-4 border rounded bg-white"
                          dangerouslySetInnerHTML={{
                            __html: generatePDFHeader(localHeaderConfig),
                          }}
                        />
                      </div>
                    </div>
                  </TabsContent>
                </Tabs>
              </div>

              <Separator />

              {/* Botões */}
              <div className="flex items-center space-x-4">
                <Button type="submit" disabled={loading} className="flex items-center space-x-2">
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  <span>{loading ? 'Salvando...' : editingTemplate ? 'Atualizar' : 'Criar'}</span>
                </Button>

                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancelar
                </Button>
              </div>

              {/* Alert de erro */}
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

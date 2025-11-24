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
import {
  Loader2,
  Send,
  FileText,
  Users,
  AlertCircle,
  CheckCircle,
  Image,
  Trash2,
  Eye,
} from 'lucide-react';
import { EmailFormData, EmailTemplate } from '@/types/email';
import { useEmailContext, EmailContext } from '@/hooks/useEmailContext';
import { useNotifications } from '@/hooks/useNotifications';
import { convertImagesToBase64 } from '@/utils/image';
import { generateEmailHeader } from '@/utils/pdfHeaderUtils';
import { replaceTemplatePlaceholders } from '@/utils/templateUtils';
import { LeadData, Lead } from '@/types/lead';

interface EmailSenderProps {
  isConfigured: boolean;
  onEmailSent: () => void;
  context: EmailContext;
  leadData?: LeadData; // Dados do lead para substituição de placeholders
}

export function EmailSender({ isConfigured, onEmailSent, context, leadData }: EmailSenderProps) {
  const { settings, templates, sendEmail, loading, error, clearError, headerConfig } =
    useEmailContext(context);
  const { success, error: showError, warning, info } = useNotifications();

  // Usar as configurações do contexto se disponíveis, senão usar a prop
  const isEmailConfigured = settings?.is_configured ?? isConfigured;

  const [formData, setFormData] = useState<EmailFormData>({
    recipients: [],
    subject: '',
    html_content: '',
    body: '',
    email_html_content: '',
    email_body: '',
    pdf_html_content: '',
    template_id: undefined,
  });

  const [recipientsInput, setRecipientsInput] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('none');
  const [showPlaceholderForm, setShowPlaceholderForm] = useState(false);
  const [placeholderData, setPlaceholderData] = useState<Partial<Lead>>({
    claimant_name: '',
    claimant_email: '',
    claimant_document: '',
    respondent_name: '',
    respondent_document: '',
    cause_value: 0,
    conflict_type: '',
    description: '',
  });

  // Função para detectar placeholders no conteúdo
  const detectPlaceholders = (content: string): string[] => {
    const placeholderRegex = /\{\{([^}]+)\}\}/g;
    const placeholders: string[] = [];
    let match;
    while ((match = placeholderRegex.exec(content)) !== null) {
      placeholders.push(match[1]);
    }
    return [...new Set(placeholders)]; // Remove duplicatas
  };

  // Função para substituir placeholders com dados de teste
  const replacePlaceholdersWithTestData = (content: string, testData: Partial<Lead>): string => {
    let result = content;

    // Mapear dados de teste para placeholders
    const replacements: Record<string, string> = {
      claimant_name: testData.claimant_name || 'Nome do Cliente',
      claimant_email: testData.claimant_email || 'cliente@exemplo.com',
      claimant_document: testData.claimant_document || '123.456.789-00',
      respondent_name: testData.respondent_name || 'Nome do Respondente',
      respondent_document: testData.respondent_document || '987.654.321-00',
      cause_value: testData.cause_value ? `R$ ${testData.cause_value.toFixed(2)}` : 'R$ 1.000,00',
      conflict_type: testData.conflict_type || 'Contratual',
      description: testData.description || 'Descrição do conflito',
    };

    // Substituir placeholders
    Object.entries(replacements).forEach(([key, value]) => {
      const placeholder = `{{${key}}}`;
      result = result.replace(new RegExp(placeholder, 'g'), value);
    });

    return result;
  };

  const handleRecipientsChange = (value: string) => {
    setRecipientsInput(value);
    const emails = value
      .split(',')
      .map(email => email.trim())
      .filter(email => email && isValidEmail(email));
    setFormData(prev => ({ ...prev, recipients: emails }));
  };

  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);

    if (templateId === 'none') {
      // Limpar dados do template
      setFormData(prev => ({
        ...prev,
        template_id: undefined,
        subject: '',
        html_content: '',
        body: '',
        email_html_content: '',
        email_body: '',
        pdf_html_content: '',
      }));
      info('Template removido. Modo de email personalizado ativado.');
      return;
    }

    const template = templates?.find(t => t.id === templateId);
    if (template) {
      setFormData(prev => ({
        ...prev,
        template_id: templateId,
        subject: template.subject,
        // Usar campos específicos se disponíveis, senão usar os campos padrão
        html_content: template.email_html_content || template.html_content,
        body: template.email_body || template.body,
        email_html_content: template.email_html_content || template.html_content,
        email_body: template.email_body || template.body,
        pdf_html_content: template.pdf_html_content || template.html_content,
      }));
      success(`Template "${template.name}" carregado com sucesso!`);
    }
  };

  const handleTestImageConversion = async () => {
    if (!formData.html_content) {
      warning('Adicione conteúdo HTML primeiro para testar a conversão de imagens.');
      return;
    }

    try {
      info('🧪 Testando conversão de imagens...');
      const convertedHtml = await convertImagesToBase64(formData.html_content);

      // Atualizar o formulário com o HTML convertido
      setFormData(prev => ({ ...prev, html_content: convertedHtml }));

      success('✅ Conversão de imagens concluída!');
    } catch (error) {
      console.error('❌ Erro na conversão de imagens:', error);
      showError('Erro na conversão de imagens. Verifique o console para mais detalhes.');
    }
  };

  const handleInsertExample = () => {
    const exampleHtml = `
<h2 style="text-align: center;">Exemplo de Email com Imagens</h2>
<p>Este é um exemplo de email que contém imagens que serão convertidas para base64 automaticamente.</p>

<h3>Como inserir imagens:</h3>
<p>Para adicionar imagens ao seu email, insira manualmente as tags HTML com URLs:</p>
<pre>&lt;img src="https://exemplo.com/imagem.jpg" alt="Descrição" style="max-width: 300px;"&gt;</pre>

<h3>Como centralizar texto:</h3>
<p style="text-align: center;">Este texto está centralizado usando <code>style="text-align: center;"</code></p>

<h3>Imagem 1 - Logo</h3>
<img src="https://via.placeholder.com/300x100/007bff/ffffff?text=Logo+Empresa" alt="Logo da empresa" style="max-width: 300px;">

<h3>Imagem 2 - Banner</h3>
<img src="https://via.placeholder.com/600x200/28a745/ffffff?text=Banner+Promocional" alt="Banner promocional" style="max-width: 600px;">

<h3>Imagem 3 - Produto</h3>
<img src="https://via.placeholder.com/200x200/dc3545/ffffff?text=Produto" alt="Produto" style="max-width: 200px;">

<p><strong>Nota:</strong> Todas as imagens acima serão automaticamente convertidas para base64 quando você clicar em "Testar Conversão de Imagens" ou enviar o email.</p>
    `.trim();

    setFormData(prev => ({
      ...prev,
      subject: 'Exemplo de Email com Imagens',
      html_content: exampleHtml,
      body: 'Este é um exemplo de email que contém imagens que serão convertidas para base64 automaticamente.',
    }));

    alert('Exemplo inserido! Agora você pode testar a conversão de imagens.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (!formData.recipients.length) {
      warning('Adicione pelo menos um destinatário');
      return;
    }

    if (!formData.subject || !formData.body) {
      warning('Preencha o assunto e o conteúdo do email');
      return;
    }

    try {
      info('Enviando email...');

      // Debug: Log dos dados que estão sendo enviados
      console.log('📤 Dados sendo enviados:', formData);
      console.log('📧 email_html_content:', formData.email_html_content);
      console.log('📧 email_body:', formData.email_body);
      console.log('📄 pdf_html_content:', formData.pdf_html_content);
      console.log('🏷️ headerConfig:', headerConfig);
      console.log('👤 leadData:', leadData);

      // Preparar dados para envio
      const emailData = { ...formData };

      // Processar placeholders se leadData estiver disponível
      if (leadData) {
        console.log('🔧 Processando placeholders com dados do lead...');

        if (emailData.email_html_content) {
          emailData.email_html_content = replaceTemplatePlaceholders(
            emailData.email_html_content,
            leadData,
          );
        }
        if (emailData.email_body) {
          emailData.email_body = replaceTemplatePlaceholders(emailData.email_body, leadData);
        }
        if (emailData.html_content) {
          emailData.html_content = replaceTemplatePlaceholders(emailData.html_content, leadData);
        }
        if (emailData.body) {
          emailData.body = replaceTemplatePlaceholders(emailData.body, leadData);
        }
        if (emailData.pdf_html_content) {
          emailData.pdf_html_content = replaceTemplatePlaceholders(
            emailData.pdf_html_content,
            leadData,
          );
        }

        // Incluir dados do lead para processamento no backend
        emailData.lead_data = leadData;
      } else {
        // Se não há leadData, verificar se há placeholders e usar dados de teste
        const allContent = [
          emailData.email_html_content,
          emailData.email_body,
          emailData.html_content,
          emailData.body,
          emailData.pdf_html_content,
        ]
          .filter(Boolean)
          .join(' ');

        const placeholders = detectPlaceholders(allContent);

        if (placeholders.length > 0) {
          console.log('🔧 Placeholders detectados, usando dados de teste:', placeholders);

          // Usar dados de teste para substituir placeholders
          if (emailData.email_html_content) {
            emailData.email_html_content = replacePlaceholdersWithTestData(
              emailData.email_html_content,
              placeholderData,
            );
          }
          if (emailData.email_body) {
            emailData.email_body = replacePlaceholdersWithTestData(
              emailData.email_body,
              placeholderData,
            );
          }
          if (emailData.html_content) {
            emailData.html_content = replacePlaceholdersWithTestData(
              emailData.html_content,
              placeholderData,
            );
          }
          if (emailData.body) {
            emailData.body = replacePlaceholdersWithTestData(emailData.body, placeholderData);
          }
          if (emailData.pdf_html_content) {
            emailData.pdf_html_content = replacePlaceholdersWithTestData(
              emailData.pdf_html_content,
              placeholderData,
            );
          }

          // Incluir dados de teste como lead_data para processamento no backend
          emailData.lead_data = placeholderData;
        }
      }

      // Se temos configuração de cabeçalho, adicionar a logomarca ao conteúdo do email
      if (headerConfig) {
        const emailHeader = generateEmailHeader(headerConfig);

        // Adicionar cabeçalho ao conteúdo HTML do email
        if (emailData.email_html_content) {
          emailData.email_html_content = emailHeader + emailData.email_html_content;
        } else if (emailData.html_content) {
          emailData.html_content = emailHeader + emailData.html_content;
        } else {
          emailData.html_content = emailHeader + emailData.body;
        }
      }

      const result = await sendEmail(emailData);

      if (result.success) {
        success('Email enviado com sucesso!');

        // Limpar formulário
        setFormData({
          recipients: [],
          subject: '',
          html_content: '',
          body: '',
          email_html_content: '',
          email_body: '',
          pdf_html_content: '',
          template_id: undefined,
        });
        setRecipientsInput('');
        setSelectedTemplate('none');

        onEmailSent();
      } else {
        showError(result.error || 'Erro ao enviar email');
      }
    } catch (err) {
      console.error('Erro ao enviar email:', err);
      showError('Erro ao enviar email. Tente novamente.');
    }
  };

  if (!isEmailConfigured) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Send className="h-5 w-5" />
            <span>Enviar Email</span>
          </CardTitle>
          <CardDescription>
            Configure as credenciais de email para começar a enviar mensagens
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              O sistema de email não está configurado. Acesse a aba "Configurações" para configurar
              as credenciais.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Formulário de envio */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Send className="h-5 w-5" />
            <span>Enviar Email</span>
          </CardTitle>
          <CardDescription>
            Envie emails personalizados ou use templates pré-definidos
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Seleção de Template */}
            <div className="space-y-2">
              <Label htmlFor="template">Usar Template (opcional)</Label>
              <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um template ou deixe em branco para email personalizado" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="none">Email personalizado</SelectItem>
                  {templates?.map(template => (
                    <SelectItem key={template.id} value={template.id}>
                      <div className="flex items-center space-x-2">
                        <span>{template.name}</span>
                        <Badge variant="outline" className="text-xs">
                          {template.category}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Seção de Dados de Teste para Placeholders */}
            {(() => {
              const allContent = [
                formData.email_html_content,
                formData.email_body,
                formData.html_content,
                formData.body,
                formData.pdf_html_content,
              ]
                .filter(Boolean)
                .join(' ');

              const placeholders = detectPlaceholders(allContent);

              if (placeholders.length > 0 && !leadData) {
                return (
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-medium text-blue-800 mb-2">📝 Placeholders Detectados</h4>
                      <p className="text-sm text-blue-700 mb-3">
                        Os seguintes placeholders foram encontrados no conteúdo:{' '}
                        {placeholders.join(', ')}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="test-claimant-name">Nome do Cliente</Label>
                          <Input
                            id="test-claimant-name"
                            value={placeholderData.claimant_name}
                            onChange={e =>
                              setPlaceholderData(prev => ({
                                ...prev,
                                claimant_name: e.target.value,
                              }))
                            }
                            placeholder="Nome do cliente"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-claimant-email">Email do Cliente</Label>
                          <Input
                            id="test-claimant-email"
                            value={placeholderData.claimant_email}
                            onChange={e =>
                              setPlaceholderData(prev => ({
                                ...prev,
                                claimant_email: e.target.value,
                              }))
                            }
                            placeholder="cliente@exemplo.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-claimant-document">Documento do Cliente</Label>
                          <Input
                            id="test-claimant-document"
                            value={placeholderData.claimant_document}
                            onChange={e =>
                              setPlaceholderData(prev => ({
                                ...prev,
                                claimant_document: e.target.value,
                              }))
                            }
                            placeholder="123.456.789-00"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-respondent-name">Nome do Respondente</Label>
                          <Input
                            id="test-respondent-name"
                            value={placeholderData.respondent_name}
                            onChange={e =>
                              setPlaceholderData(prev => ({
                                ...prev,
                                respondent_name: e.target.value,
                              }))
                            }
                            placeholder="Nome do respondente"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-cause-value">Valor da Causa</Label>
                          <Input
                            id="test-cause-value"
                            type="number"
                            value={placeholderData.cause_value}
                            onChange={e =>
                              setPlaceholderData(prev => ({
                                ...prev,
                                cause_value: parseFloat(e.target.value) || 0,
                              }))
                            }
                            placeholder="1000"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="test-conflict-type">Tipo de Conflito</Label>
                          <Input
                            id="test-conflict-type"
                            value={placeholderData.conflict_type}
                            onChange={e =>
                              setPlaceholderData(prev => ({
                                ...prev,
                                conflict_type: e.target.value,
                              }))
                            }
                            placeholder="Contratual"
                          />
                        </div>
                      </div>
                      <div className="mt-4">
                        <Label htmlFor="test-description">Descrição</Label>
                        <Textarea
                          id="test-description"
                          value={placeholderData.description}
                          onChange={e =>
                            setPlaceholderData(prev => ({ ...prev, description: e.target.value }))
                          }
                          placeholder="Descrição do conflito"
                          rows={3}
                        />
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            })()}

            <Separator />

            {/* Destinatários */}
            <div className="space-y-2">
              <Label htmlFor="recipients">
                Destinatários <span className="text-red-500">*</span>
              </Label>
              <div className="space-y-2">
                <Input
                  id="recipients"
                  placeholder="email1@exemplo.com, email2@exemplo.com"
                  value={recipientsInput}
                  onChange={e => handleRecipientsChange(e.target.value)}
                />
                {formData.recipients.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.recipients.map((email, index) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className="flex items-center space-x-1"
                      >
                        <Users className="h-3 w-3" />
                        <span>{email}</span>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Assunto */}
            <div className="space-y-2">
              <Label htmlFor="subject">
                Assunto <span className="text-red-500">*</span>
              </Label>
              <Input
                id="subject"
                placeholder="Digite o assunto do email"
                value={formData.subject}
                onChange={e => setFormData(prev => ({ ...prev, subject: e.target.value }))}
              />
            </div>

            {/* Conteúdo */}
            <div className="space-y-2">
              <Label htmlFor="body">
                Conteúdo <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="body"
                placeholder="Digite o conteúdo do email"
                value={formData.body}
                onChange={e => setFormData(prev => ({ ...prev, body: e.target.value }))}
                rows={6}
              />
            </div>

            {/* Conteúdo HTML */}
            <div className="space-y-2">
              <Label htmlFor="html_content">Conteúdo HTML (opcional)</Label>
              <Textarea
                id="html_content"
                placeholder="Digite o conteúdo HTML do email"
                value={formData.html_content}
                onChange={e => setFormData(prev => ({ ...prev, html_content: e.target.value }))}
                rows={6}
              />
            </div>

            {/* Botões */}
            <div className="flex items-center space-x-4">
              <Button type="submit" disabled={loading} className="flex items-center space-x-2">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{loading ? 'Enviando...' : 'Enviar Email'}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPlaceholderForm(!showPlaceholderForm)}
              >
                <FileText className="h-4 w-4 mr-2" />
                {showPlaceholderForm
                  ? 'Ocultar Configurações de Teste'
                  : 'Mostrar Configurações de Teste'}
              </Button>

              <Button
                type="button"
                variant="secondary"
                onClick={handleTestImageConversion}
                disabled={!formData.html_content}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Testar Conversão de Imagens
              </Button>

              <Button type="button" variant="outline" onClick={handleInsertExample}>
                Inserir Exemplo HTML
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

      {/* Preview do email */}
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Eye className="h-5 w-5" />
            <span>Preview do Email</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="font-medium mb-2">Assunto:</h3>
            <p className="text-gray-700 mb-4">{formData.subject || 'Sem assunto'}</p>

            <h3 className="font-medium mb-2">Conteúdo:</h3>
            <div
              className="prose max-w-none"
              dangerouslySetInnerHTML={{
                __html: formData.html_content || formData.body || 'Sem conteúdo',
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

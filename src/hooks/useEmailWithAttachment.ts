import { useState } from 'react';
import { useAuthStore } from '@/hooks/useAuthStore';
import { generatePDFFromTemplate } from '@/utils/pdfUtils';
import { LeadData } from '../../types/lead';
import { EmailTemplate } from '../../types/email';
import { generateEmailHeader } from '@/utils/pdfHeaderUtils';
import { replaceTemplatePlaceholders } from '@/utils/templateUtils';

interface EmailRecipient {
  email: string;
  name: string;
}

interface UseEmailWithAttachmentReturn {
  sendEmailWithPDF: (
    template: EmailTemplate,
    leadData: LeadData,
    recipients: EmailRecipient[],
    subject: string,
    body: string,
    chamberId: string,
    documentType?: 'contract' | 'term' | 'agreement' | 'custom',
    headerConfig?: any,
  ) => Promise<boolean>;
  loading: boolean;
  error: string | null;
  clearError: () => void;
}

export function useEmailWithAttachment(): UseEmailWithAttachmentReturn {
  const { token } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = () => setError(null);

  const sendEmailWithPDF = async (
    template: EmailTemplate,
    leadData: LeadData,
    recipients: EmailRecipient[],
    subject: string,
    body: string,
    chamberId: string,
    documentType?: 'contract' | 'term' | 'agreement' | 'custom',
    headerConfig?: any,
  ): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      console.log('📄 Gerando PDF com jsPDF (frontend)...');
      console.log('📄 headerConfig recebido:', headerConfig);
      console.log('📄 headerConfig.logo_url:', headerConfig?.logo_url);

      // Usar conteúdo específico do PDF se disponível, senão usar o conteúdo padrão
      const pdfContent = template.pdf_html_content || template.html_content;

      // Substituir placeholders no conteúdo
      const processedContent = replaceTemplatePlaceholders(pdfContent, leadData);

      // Gerar PDF usando jsPDF (frontend)
      const pdfBlob = await generatePDFFromTemplate(processedContent, leadData, {
        title: template.name,
        filename: `${template.name.toLowerCase()}-${leadData.claimant_name || 'lead'}.pdf`,
        margins: { top: 15, bottom: 10, left: 15, right: 15 },
        headerConfig: headerConfig, // Passar configuração do cabeçalho
      });

      console.log('✅ PDF gerado com sucesso usando jsPDF!');

      // Preparar dados para envio
      const formData = new FormData();
      formData.append('recipients', JSON.stringify(recipients));
      formData.append('subject', subject);

      // Usar conteúdo específico do email se disponível, senão usar o conteúdo passado
      const emailBody = template.email_body || body;
      let emailHtmlContent = template.email_html_content || body;

      // Adicionar cabeçalho com logomarca ao conteúdo do email se headerConfig estiver disponível
      if (headerConfig) {
        const emailHeader = generateEmailHeader(headerConfig);
        emailHtmlContent = emailHeader + emailHtmlContent;
      }

      formData.append('body', emailBody);
      formData.append('html_content', emailHtmlContent);

      // Adicionar campos específicos do email se disponíveis no template
      if (template.email_html_content) {
        formData.append('email_html_content', template.email_html_content);
      }
      if (template.email_body) {
        formData.append('email_body', template.email_body);
      }
      if (template.pdf_html_content) {
        formData.append('pdf_html_content', template.pdf_html_content);
      }
      formData.append(
        'attachment_name',
        `${template.name.toLowerCase()}-${leadData.claimant_name || 'lead'}.pdf`,
      );
      formData.append(
        'file',
        pdfBlob,
        `${template.name.toLowerCase()}-${leadData.claimant_name || 'lead'}.pdf`,
      );

      // Enviar para o backend
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const response = await fetch(
        `${apiBaseUrl}/email/chambers/${chamberId}/send-with-attachment`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        },
      );

      if (!response.ok) {
        throw new Error(`Erro ao enviar email: ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ Email enviado com sucesso (jsPDF)');
      return result.success;
    } catch (err: any) {
      console.error('❌ Erro ao enviar email com PDF:', err);
      setError(err.message || 'Erro ao enviar email');
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    sendEmailWithPDF,
    loading,
    error,
    clearError,
  };
}

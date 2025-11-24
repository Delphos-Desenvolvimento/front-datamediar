// Tipos para o sistema de emails

export interface EmailRecipient {
  email: string;
  name?: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  html_content: string;
  body: string;
  // Novos campos para separar conteúdo do email do conteúdo do PDF
  email_html_content?: string; // Conteúdo específico para o email
  email_body?: string; // Corpo do email em texto simples
  pdf_html_content?: string; // Conteúdo específico para gerar o PDF
  category: 'notification' | 'welcome' | 'report' | 'custom' | 'contract' | 'term' | 'agreement';
  is_default?: boolean;
  created_at: string;
  updated_at: string;
}

export interface EmailHistory {
  id: string;
  recipients: EmailRecipient[];
  subject: string;
  body: string;
  html_content: string;
  template_id?: string;
  template_name?: string;
  status: 'sent' | 'failed' | 'pending';
  sent_at: string;
  error_message?: string;
  sent_by_id: string;
  sent_by_name: string;
  sent_by_email: string;
}

export interface SendEmailRequest {
  recipients: string[];
  subject: string;
  html_content: string;
  body: string;
  template_id?: string;
}

export interface SendEmailResponse {
  success: boolean;
  message: string;
  email_id?: string;
  error?: string;
}

export interface EmailSettings {
  api_url: string;
  api_key: string;
  sender_email: string;
  sender_name: string;
  is_configured: boolean;
}

export interface EmailStats {
  total_sent: number;
  total_failed: number;
  success_rate: number;
  last_sent: string;
  templates_count: number;
}

// Tipos para formulários
export interface EmailFormData {
  recipients: string[];
  subject: string;
  html_content: string;
  body: string;
  // Novos campos para separar conteúdo do email do conteúdo do PDF
  email_html_content?: string;
  email_body?: string;
  pdf_html_content?: string;
  template_id?: string;
}

export interface TemplateFormData {
  name: string;
  subject: string;
  html_content: string;
  body: string;
  // Novos campos para separar conteúdo do email do conteúdo do PDF
  email_html_content?: string;
  email_body?: string;
  pdf_html_content?: string;
  category: EmailTemplate['category'];
  is_default?: boolean;
}

// Tipos para filtros
export interface EmailHistoryFilters {
  status?: EmailHistory['status'] | '';
  template_id?: string;
  date_from?: string;
  date_to?: string;
  recipient?: string;
  sent_by?: string;
}

export interface EmailTemplateFilters {
  category?: EmailTemplate['category'];
  is_default?: boolean;
  search?: string;
}

export interface LeadData {
  // Dados do requerente
  claimant_name: string;
  claimant_document: string;
  claimant_document_type?: string;
  claimant_cep?: string;
  claimant_street?: string;
  claimant_number?: string;
  claimant_complement?: string;
  claimant_neighborhood?: string;
  claimant_city?: string;
  claimant_state?: string;

  // Dados do requerido
  respondent_name?: string;
  respondent_document?: string;
  respondent_document_type?: string;

  // Outros dados do lead
  process_number?: string;
  cause_value?: number;
  conflict_type?: string;
  description?: string;
  created_at?: string;
}

export interface Lead extends LeadData {
  id: string;
  claimant_email: string;
  claimant_whatsapp: string;
  respondent_email?: string;
  respondent_whatsapp?: string;
  resolution_type?: string;
  status?: string;
  document_urls?: string[];
  updated_at?: string;

  // Propriedades adicionais do modelo Prisma
  applicant_name?: string | null;
  applicant_email?: string | null;
  applicant_whatsapp?: string | null;
  applicant_adv?: 'SIM' | 'N_O' | null;
  applicant_doc?: string | null;
  applicant_document_type?: string | null;
  applicant_document?: string | null;
  applicant_cep?: string | null;
  applicant_street?: string | null;
  applicant_number?: string | null;
  applicant_complement?: string | null;
  applicant_neighborhood?: string | null;
  applicant_city?: string | null;
  applicant_state?: string | null;
  ar_selected?: boolean;
  token?: string | null;
  token_expiry?: string | null;
  terms_accepted?: boolean;
  has_judicial_process?: string | null;
  judicial_process_info?: string | null;
  audience_time_preference?: string | null;
  source?: string | null;
  chamber_id?: string | null;
  chamber?: {
    id: string;
    name: string;
    description?: string | null;
  } | null;
}

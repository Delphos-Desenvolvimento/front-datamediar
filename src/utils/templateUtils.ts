import { Lead, LeadData } from '@/types/lead';

// Interface para os dados que podem ser usados nos templates
export interface TemplateData {
  // Dados do requerente (claimant)
  claimant_name?: string;
  claimant_document?: string;
  claimant_document_type?: string;
  claimant_email?: string;
  claimant_whatsapp?: string;
  claimant_cep?: string;
  claimant_street?: string;
  claimant_number?: string;
  claimant_complement?: string;
  claimant_neighborhood?: string;
  claimant_city?: string;
  claimant_state?: string;

  // Dados do solicitante (applicant)
  applicant_name?: string;
  applicant_document?: string;
  applicant_document_type?: string;
  applicant_email?: string;
  applicant_whatsapp?: string;
  applicant_cep?: string;
  applicant_street?: string;
  applicant_number?: string;
  applicant_complement?: string;
  applicant_neighborhood?: string;
  applicant_city?: string;
  applicant_state?: string;
  applicant_adv?: string;

  // Dados do requerido (respondent)
  respondent_name?: string;
  respondent_document?: string;
  respondent_document_type?: string;
  respondent_email?: string;
  respondent_whatsapp?: string;
  respondent_cep?: string;
  respondent_street?: string;
  respondent_number?: string;
  respondent_complement?: string;
  respondent_neighborhood?: string;
  respondent_city?: string;
  respondent_state?: string;

  // Dados do processo
  process_number?: string;
  conflict_type?: string;
  resolution_type?: string;
  cause_value?: number;
  description?: string;
  has_judicial_process?: string;
  judicial_process_info?: string;
  audience_time_preference?: string;

  // Dados do sistema
  created_at?: string;
  chamber_name?: string;

  // Dados formatados
  claimant_full_address?: string;
  applicant_full_address?: string;
  respondent_full_address?: string;
  formatted_cause_value?: string;
  formatted_date?: string;
}

// Função para formatar endereço completo
export const formatFullAddress = (
  lead: Lead,
  personType: 'claimant' | 'applicant' | 'respondent' = 'claimant',
): string => {
  const street = lead[`${personType}_street` as keyof Lead] as string;
  const number = lead[`${personType}_number` as keyof Lead] as string;
  const complement = lead[`${personType}_complement` as keyof Lead] as string;
  const neighborhood = lead[`${personType}_neighborhood` as keyof Lead] as string;
  const city = lead[`${personType}_city` as keyof Lead] as string;
  const state = lead[`${personType}_state` as keyof Lead] as string;
  const cep = lead[`${personType}_cep` as keyof Lead] as string;

  const parts = [];
  if (street) parts.push(street);
  if (number) parts.push(number);
  if (complement) parts.push(complement);
  if (neighborhood) parts.push(neighborhood);
  if (city) parts.push(city);
  if (state) parts.push(state);
  if (cep) parts.push(`CEP: ${cep}`);

  return parts.join(', ');
};

// Função para formatar valor da causa
export const formatCauseValue = (value?: number): string => {
  if (!value) return 'Não informado';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

// Função para formatar data
export const formatDate = (dateString?: string): string => {
  if (!dateString) return 'Não informado';
  return new Date(dateString).toLocaleDateString('pt-BR');
};

// Função para determinar o tipo de documento baseado no número
const determineDocumentType = (document: string | null | undefined): string => {
  console.log('🔍 determineDocumentType - Input:', document, 'tipo:', typeof document);

  if (!document) {
    console.log('❌ determineDocumentType - Documento vazio, retornando "Não informado"');
    return 'Não informado';
  }

  const cleanDocument = document.replace(/\D/g, ''); // Remove caracteres não numéricos
  console.log(
    '🔍 determineDocumentType - Documento limpo:',
    cleanDocument,
    'comprimento:',
    cleanDocument.length,
  );

  if (cleanDocument.length === 11) {
    console.log('✅ determineDocumentType - Identificado como CPF');
    return 'CPF';
  }
  if (cleanDocument.length === 14) {
    console.log('✅ determineDocumentType - Identificado como CNPJ');
    return 'CNPJ';
  }

  console.log('⚠️ determineDocumentType - Comprimento não reconhecido, retornando "Documento"');
  return 'Documento';
};

// Função principal para substituir placeholders
export const replaceTemplatePlaceholders = (template: string, lead: Lead): string => {
  console.log('🔍 replaceTemplatePlaceholders - Iniciando substituição de placeholders');
  console.log('🔍 replaceTemplatePlaceholders - Template original length:', template.length);
  console.log('🔍 replaceTemplatePlaceholders - Template preview:', template.substring(0, 200));
  console.log('🔍 replaceTemplatePlaceholders - Lead data type:', typeof lead);
  console.log('🔍 replaceTemplatePlaceholders - Lead data keys:', Object.keys(lead));
  console.log('🔍 replaceTemplatePlaceholders - Lead data:', {
    claimant_name: lead.claimant_name,
    claimant_document: lead.claimant_document,
    claimant_document_type: lead.claimant_document_type,
    respondent_name: lead.respondent_name,
    respondent_document: lead.respondent_document,
    respondent_document_type: lead.respondent_document_type,
    respondent_email: lead.respondent_email,
    respondent_whatsapp: lead.respondent_whatsapp,
    cause_value: lead.cause_value,
    conflict_type: lead.conflict_type,
    description: lead.description,
  });

  console.log('🔍 replaceTemplatePlaceholders - Dados específicos do respondent:', {
    'lead.respondent_name': lead.respondent_name,
    'lead.respondent_document': lead.respondent_document,
    'lead.respondent_email': lead.respondent_email,
    'lead.respondent_whatsapp': lead.respondent_whatsapp,
  });

  // Verificar se o template contém placeholders
  const placeholderRegex = /\{\{([^}]+)\}\}/g;
  const foundPlaceholders: string[] = [];
  let match;
  while ((match = placeholderRegex.exec(template)) !== null) {
    foundPlaceholders.push(match[1]);
  }
  console.log(
    '🔍 replaceTemplatePlaceholders - Placeholders encontrados no template:',
    foundPlaceholders,
  );

  // Limpar placeholders malformados (com tags HTML dentro)
  let cleanedTemplate = template;
  const malformedPlaceholderRegex = /<\/[^>]*>\s*\{\{([^}]+)\}\}\s*<[^>]*>/g;
  const malformedMatches = [];
  let malformedMatch;
  while ((malformedMatch = malformedPlaceholderRegex.exec(template)) !== null) {
    malformedMatches.push(malformedMatch[0]);
    console.log('🔧 Placeholder malformado encontrado:', malformedMatch[0]);
  }

  if (malformedMatches.length > 0) {
    console.log('🔧 Corrigindo placeholders malformados...');
    malformedMatches.forEach(malformed => {
      // Extrair o nome do placeholder
      const placeholderName = malformed.match(/\{\{([^}]+)\}\}/)?.[1];
      if (placeholderName) {
        const correctedPlaceholder = `{{${placeholderName}}}`;
        cleanedTemplate = cleanedTemplate.replace(malformed, correctedPlaceholder);
        console.log(`🔧 Corrigido: "${malformed}" → "${correctedPlaceholder}"`);
      }
    });
    console.log('🔧 Template corrigido, usando versão limpa');
  }

  // Determinar tipo de documento se não estiver definido
  const claimantDocumentType =
    lead.claimant_document_type || determineDocumentType(lead.claimant_document);
  const respondentDocumentType =
    lead.respondent_document_type || determineDocumentType(lead.respondent_document);

  console.log('🔍 replaceTemplatePlaceholders - Tipos de documento determinados:');
  console.log('- Claimant document type:', claimantDocumentType);
  console.log('- Respondent document type:', respondentDocumentType);

  // Determinar tipo de documento do solicitante se não estiver definido
  const applicantDocumentType =
    lead.applicant_document_type || determineDocumentType(lead.applicant_document);

  console.log(
    '🔍 replaceTemplatePlaceholders - Tipo de documento do solicitante determinado:',
    applicantDocumentType,
  );

  // Preparar dados do template
  const templateData: TemplateData = {
    // Dados do requerente
    claimant_name: lead.claimant_name,
    claimant_document: lead.claimant_document,
    claimant_document_type: claimantDocumentType,
    claimant_email: lead.claimant_email,
    claimant_whatsapp: lead.claimant_whatsapp,
    claimant_cep: lead.claimant_cep,
    claimant_street: lead.claimant_street,
    claimant_number: lead.claimant_number,
    claimant_complement: lead.claimant_complement,
    claimant_neighborhood: lead.claimant_neighborhood,
    claimant_city: lead.claimant_city,
    claimant_state: lead.claimant_state,

    // Dados do solicitante
    applicant_name: lead.applicant_name,
    applicant_document: lead.applicant_document,
    applicant_document_type: applicantDocumentType,
    applicant_email: lead.applicant_email,
    applicant_whatsapp: lead.applicant_whatsapp,
    applicant_cep: (lead as any).applicant_cep,
    applicant_street: (lead as any).applicant_street,
    applicant_number: (lead as any).applicant_number,
    applicant_complement: (lead as any).applicant_complement,
    applicant_neighborhood: (lead as any).applicant_neighborhood,
    applicant_city: (lead as any).applicant_city,
    applicant_state: (lead as any).applicant_state,
    applicant_adv: lead.applicant_adv,

    // Dados do requerido
    respondent_name: lead.respondent_name,
    respondent_document: lead.respondent_document,
    respondent_document_type: respondentDocumentType,
    respondent_email: lead.respondent_email,
    respondent_whatsapp: lead.respondent_whatsapp,

    // Dados do processo
    process_number: (lead as any).process_number,
    conflict_type: lead.conflict_type,
    resolution_type: lead.resolution_type,
    cause_value: lead.cause_value,
    description: lead.description,
    has_judicial_process: lead.has_judicial_process,
    judicial_process_info: lead.judicial_process_info,
    audience_time_preference: lead.audience_time_preference,

    // Dados do sistema
    created_at: lead.created_at,
    chamber_name: lead.chamber?.name,

    // Dados formatados
    claimant_full_address: formatFullAddress(lead, 'claimant'),
    applicant_full_address: formatFullAddress(lead, 'applicant'),
    respondent_full_address: formatFullAddress(lead, 'respondent'),
    formatted_cause_value: formatCauseValue(lead.cause_value),
    formatted_date: formatDate(lead.created_at),
  };

  console.log('🔍 replaceTemplatePlaceholders - Template data preparado:', {
    claimant_name: templateData.claimant_name,
    claimant_document: templateData.claimant_document,
    claimant_document_type: templateData.claimant_document_type,
    applicant_name: templateData.applicant_name,
    applicant_document: templateData.applicant_document,
    applicant_document_type: templateData.applicant_document_type,
    respondent_name: templateData.respondent_name,
    respondent_document: templateData.respondent_document,
    respondent_document_type: templateData.respondent_document_type,
    claimant_full_address: templateData.claimant_full_address,
    applicant_full_address: templateData.applicant_full_address,
    respondent_full_address: templateData.respondent_full_address,
    formatted_cause_value: templateData.formatted_cause_value,
    formatted_date: templateData.formatted_date,
  });

  // Substituir placeholders no template (usar versão corrigida se houver)
  let result = cleanedTemplate;

  // Substituir todos os placeholders disponíveis
  Object.entries(templateData).forEach(([key, value]) => {
    const placeholder = `{{${key}}}`;
    const safeValue = value || 'Não informado';

    // Log especial para respondent_name
    if (key === 'respondent_name') {
      console.log(`🔍 replaceTemplatePlaceholders - RESPONDENT_NAME DEBUG:`);
      console.log(`🔍 - Key: ${key}`);
      console.log(`🔍 - Value from lead: ${lead.respondent_name}`);
      console.log(`🔍 - Value from templateData: ${value}`);
      console.log(`🔍 - SafeValue (final): ${safeValue}`);
      console.log(`🔍 - Placeholder: ${placeholder}`);
      console.log(`🔍 - Template contains placeholder: ${result.includes(placeholder)}`);
    }

    console.log(`🔍 replaceTemplatePlaceholders - Substituindo ${placeholder} por "${safeValue}"`);

    // Verificar se o placeholder existe no template antes de substituir
    if (result.includes(placeholder)) {
      console.log(
        `✅ replaceTemplatePlaceholders - Placeholder ${placeholder} encontrado e será substituído`,
      );
      result = result.replace(new RegExp(placeholder, 'g'), safeValue);
    } else {
      console.log(
        `⚠️ replaceTemplatePlaceholders - Placeholder ${placeholder} não encontrado no template`,
      );
    }
  });

  // Verificar se ainda há placeholders não substituídos
  const remainingPlaceholders: string[] = [];
  const remainingRegex = /\{\{([^}]+)\}\}/g;
  let remainingMatch;
  while ((remainingMatch = remainingRegex.exec(result)) !== null) {
    remainingPlaceholders.push(remainingMatch[1]);
  }

  if (remainingPlaceholders.length > 0) {
    console.warn(
      '⚠️ replaceTemplatePlaceholders - Placeholders não substituídos:',
      remainingPlaceholders,
    );
  } else {
    console.log('✅ replaceTemplatePlaceholders - Todos os placeholders foram substituídos');
  }

  console.log('🔍 replaceTemplatePlaceholders - Resultado final length:', result.length);
  console.log('🔍 replaceTemplatePlaceholders - Resultado preview:', result.substring(0, 200));

  return result;
};

// Função para obter lista de placeholders disponíveis
export const getAvailablePlaceholders = (): {
  key: string;
  description: string;
  example: string;
}[] => {
  return [
    // Dados do requerente
    { key: 'claimant_name', description: 'Nome do requerente', example: 'João Silva' },
    { key: 'claimant_document', description: 'Documento do requerente', example: '123.456.789-00' },
    {
      key: 'claimant_document_type',
      description: 'Tipo de documento do requerente',
      example: 'CPF',
    },
    { key: 'claimant_email', description: 'Email do requerente', example: 'joao@email.com' },
    { key: 'claimant_whatsapp', description: 'WhatsApp do requerente', example: '(11) 99999-9999' },
    { key: 'claimant_cep', description: 'CEP do requerente', example: '01234-567' },
    { key: 'claimant_street', description: 'Rua do requerente', example: 'Rua das Flores' },
    { key: 'claimant_number', description: 'Número da residência do requerente', example: '123' },
    {
      key: 'claimant_complement',
      description: 'Complemento do endereço do requerente',
      example: 'Apto 45',
    },
    { key: 'claimant_neighborhood', description: 'Bairro do requerente', example: 'Centro' },
    { key: 'claimant_city', description: 'Cidade do requerente', example: 'São Paulo' },
    { key: 'claimant_state', description: 'Estado do requerente', example: 'SP' },
    {
      key: 'claimant_full_address',
      description: 'Endereço completo do requerente',
      example: 'Rua das Flores, 123, Centro, São Paulo, SP, CEP: 01234-567',
    },

    // Dados do solicitante
    { key: 'applicant_name', description: 'Nome do solicitante', example: 'João Silva' },
    {
      key: 'applicant_document',
      description: 'Documento do solicitante',
      example: '123.456.789-00',
    },
    {
      key: 'applicant_document_type',
      description: 'Tipo de documento do solicitante',
      example: 'CPF',
    },
    { key: 'applicant_email', description: 'Email do solicitante', example: 'joao@email.com' },
    {
      key: 'applicant_whatsapp',
      description: 'WhatsApp do solicitante',
      example: '(11) 99999-9999',
    },
    { key: 'applicant_cep', description: 'CEP do solicitante', example: '01234-567' },
    { key: 'applicant_street', description: 'Rua do solicitante', example: 'Rua das Flores' },
    { key: 'applicant_number', description: 'Número da residência do solicitante', example: '123' },
    {
      key: 'applicant_complement',
      description: 'Complemento do endereço do solicitante',
      example: 'Apto 45',
    },
    { key: 'applicant_neighborhood', description: 'Bairro do solicitante', example: 'Centro' },
    { key: 'applicant_city', description: 'Cidade do solicitante', example: 'São Paulo' },
    { key: 'applicant_state', description: 'Estado do solicitante', example: 'SP' },
    {
      key: 'applicant_full_address',
      description: 'Endereço completo do solicitante',
      example: 'Rua das Flores, 123, Centro, São Paulo, SP, CEP: 01234-567',
    },
    { key: 'applicant_adv', description: 'Se é advogado', example: 'SIM' },

    // Dados do requerido
    { key: 'respondent_name', description: 'Nome do requerido', example: 'Maria Santos' },
    {
      key: 'respondent_document',
      description: 'Documento do requerido',
      example: '987.654.321-00',
    },
    {
      key: 'respondent_document_type',
      description: 'Tipo de documento do requerido',
      example: 'CPF',
    },
    { key: 'respondent_email', description: 'Email do requerido', example: 'maria@email.com' },
    {
      key: 'respondent_whatsapp',
      description: 'WhatsApp do requerido',
      example: '(11) 88888-8888',
    },
    { key: 'respondent_cep', description: 'CEP do requerido', example: '98765-432' },
    { key: 'respondent_street', description: 'Rua do requerido', example: 'Avenida Principal' },
    { key: 'respondent_number', description: 'Número da residência do requerido', example: '456' },
    {
      key: 'respondent_complement',
      description: 'Complemento do endereço do requerido',
      example: 'Sala 10',
    },
    { key: 'respondent_neighborhood', description: 'Bairro do requerido', example: 'Vila Nova' },
    { key: 'respondent_city', description: 'Cidade do requerido', example: 'Rio de Janeiro' },
    { key: 'respondent_state', description: 'Estado do requerido', example: 'RJ' },
    {
      key: 'respondent_full_address',
      description: 'Endereço completo do requerido',
      example: 'Avenida Principal, 456, Vila Nova, Rio de Janeiro, RJ, CEP: 98765-432',
    },

    // Dados do processo
    { key: 'process_number', description: 'Número do processo', example: '2025.09.001.M' },
    { key: 'conflict_type', description: 'Tipo de conflito', example: 'CIVIL' },
    { key: 'resolution_type', description: 'Tipo de resolução', example: 'MEDIACAO' },
    { key: 'cause_value', description: 'Valor da causa (número)', example: '5000' },
    {
      key: 'formatted_cause_value',
      description: 'Valor da causa formatado',
      example: 'R$ 5.000,00',
    },
    {
      key: 'description',
      description: 'Descrição do caso',
      example: 'Disputa sobre contrato de prestação de serviços',
    },
    { key: 'has_judicial_process', description: 'Possui processo judicial', example: 'SIM' },
    {
      key: 'judicial_process_info',
      description: 'Informações do processo judicial',
      example: 'Processo nº 123/2024',
    },
    {
      key: 'audience_time_preference',
      description: 'Preferência de horário para audiência',
      example: 'Manhã',
    },

    // Dados do sistema
    { key: 'created_at', description: 'Data de criação (ISO)', example: '2024-01-15T10:30:00Z' },
    { key: 'formatted_date', description: 'Data formatada', example: '15/01/2024' },
    {
      key: 'chamber_name',
      description: 'Nome da câmara',
      example: 'Câmara de Mediação de São Paulo',
    },
  ];
};

// Função para validar se um template tem placeholders válidos
export const validateTemplatePlaceholders = (
  template: string,
): { valid: boolean; invalidPlaceholders: string[] } => {
  const availablePlaceholders = getAvailablePlaceholders().map(p => p.key);
  const placeholderRegex = /\{\{([^}]+)\}\}/g;
  const foundPlaceholders: string[] = [];
  let match;

  while ((match = placeholderRegex.exec(template)) !== null) {
    foundPlaceholders.push(match[1]);
  }

  const invalidPlaceholders = foundPlaceholders.filter(
    placeholder => !availablePlaceholders.includes(placeholder),
  );

  return {
    valid: invalidPlaceholders.length === 0,
    invalidPlaceholders,
  };
};

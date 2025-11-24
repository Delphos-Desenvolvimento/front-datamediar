interface LeadData {
  claimant_name: string;
  claimant_document: string;
  claimant_cep?: string;
  claimant_street?: string;
  claimant_number?: string;
  claimant_complement?: string;
  claimant_neighborhood?: string;
  claimant_city?: string;
  claimant_state?: string;
  respondent_name?: string;
  respondent_document?: string;
  cause_value?: number;
}

export const formatAddress = (lead: LeadData, isClaimant = true): string => {
  const prefix = isClaimant ? 'claimant_' : 'respondent_';
  const street = lead[`${prefix}street` as keyof LeadData] || '';
  const number = lead[`${prefix}number` as keyof LeadData] || 's/n';
  const complement = lead[`${prefix}complement` as keyof LeadData] ? 
    `, ${lead[`${prefix}complement` as keyof LeadData]}` : '';
  const neighborhood = lead[`${prefix}neighborhood` as keyof LeadData] || '';
  const city = lead[`${prefix}city` as keyof LeadData] || '';
  const state = lead[`${prefix}state` as keyof LeadData] || '';
  const cep = lead[`${prefix}cep` as keyof LeadData] ? 
    `, CEP: ${lead[`${prefix}cep` as keyof LeadData]}` : '';
  
  return `${street}, ${number}${complement} - ${neighborhood} - ${city}/${state}${cep}`.replace(/\s+/g, ' ').trim();
};

export const formatCurrency = (value?: number): string => {
  if (!value) return 'não informado';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

export const formatDocument = (document?: string, type?: string): string => {
  if (!document) return 'não informado';
  
  const doc = document.replace(/\D/g, '');
  
  if (type === 'CPF' || doc.length === 11) {
    return doc.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  } else if (type === 'CNPJ' || doc.length === 14) {
    return doc.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  }
  
  return document;
};

export const populateContractTemplate = (template: string, lead: LeadData): string => {
  const today = new Date();
  const formattedDate = today.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  const replacements: Record<string, string> = {
    '\[Nome completo do cliente\]': lead.claimant_name || 'não informado',
    '\[número\]': formatDocument(lead.claimant_document, 'CPF'),
    '\[endereço completo\]': formatAddress(lead, true) || 'não informado',
    '\[valor\]': lead.cause_value ? formatCurrency(lead.cause_value) : 'a combinar',
    '\[cidade/estado\]': lead.claimant_city && lead.claimant_state 
      ? `${lead.claimant_city}/${lead.claimant_state}` 
      : 'não informado',
    '\[Cidade\]': lead.claimant_city || 'Cidade',
    '\[Data\]': formattedDate,
    'CONTRATANTE:': `CONTRATANTE: ${lead.claimant_name || '[Nome do Contratante]'}`,
    'Nome: ______________________________': `Nome: ${lead.claimant_name || '[Nome do Contratante]'}`,
  };

  // Se houver dados do respondente, substitui nos locais apropriados
  if (lead.respondent_name) {
    replacements['Nome: ______________________________'] = `Nome: ${lead.respondent_name}`;
    replacements['\[Nome completo do prestador\]'] = lead.respondent_name;
    
    if (lead.respondent_document) {
      const docType = lead.respondent_document.length > 11 ? 'CNPJ' : 'CPF';
      replacements['CPF nº \[número\]'] = `${docType} nº ${formatDocument(lead.respondent_document, docType)}`;
    }
    
    const respondentAddress = formatAddress(lead, false);
    if (respondentAddress) {
      replacements['com endereço em \[endereço completo\]'] = `com endereço em ${respondentAddress}`;
    }
  }

  // Aplica todas as substituições
  let result = template;
  Object.entries(replacements).forEach(([key, value]) => {
    const regex = new RegExp(key, 'g');
    result = result.replace(regex, value);
  });

  return result;
};

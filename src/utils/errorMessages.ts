/**
 * Utilitário para mapear mensagens de erro técnicas em mensagens amigáveis para o usuário
 */

export interface ErrorMapping {
  [key: string]: string;
}

/**
 * Mapeamento de erros de validação do NestJS para mensagens amigáveis
 */
export const VALIDATION_ERROR_MAPPINGS: ErrorMapping = {
  // Erros de email
  'email must be an email': 'Por favor, insira um email válido (ex: nome@email.com)',
  'email should not be empty': 'O email é obrigatório',

  // Erros de nome
  'name should not be empty': 'O nome é obrigatório',
  'name must be longer than or equal to 3 characters': 'O nome deve ter pelo menos 3 caracteres',

  // Erros de senha
  'password must be longer than or equal to 6 characters':
    'A senha deve ter pelo menos 6 caracteres',
  'password should not be empty': 'A senha é obrigatória',

  // Erros de documento
  'document should not be empty': 'O documento é obrigatório',
  'document must be longer than or equal to 11 characters': 'CPF deve ter 11 dígitos',
  'document must be shorter than or equal to 14 characters': 'CNPJ deve ter 14 dígitos',

  // Erros de telefone
  'whatsapp should not be empty': 'O WhatsApp é obrigatório',
  'whatsapp must be longer than or equal to 10 characters':
    'O número deve ter pelo menos 10 dígitos',

  // Erros de descrição
  'description should not be empty': 'A descrição é obrigatória',
  'description must be longer than or equal to 20 characters':
    'A descrição deve ter pelo menos 20 caracteres',

  // Erros de tipo de conflito
  'conflict_type should not be empty': 'O tipo de conflito é obrigatório',
  'conflict_type must be longer than or equal to 3 characters':
    'Selecione um tipo de conflito válido',

  // Erros de endereço
  'street should not be empty': 'A rua é obrigatória',
  'number should not be empty': 'O número é obrigatório',
  'district should not be empty': 'O bairro é obrigatório',
  'city should not be empty': 'A cidade é obrigatória',
  'state should not be empty': 'O estado é obrigatório',
  'zip_code should not be empty': 'O CEP é obrigatório',
};

/**
 * Mapeia uma mensagem de erro técnica para uma mensagem amigável
 * @param errorMessage - Mensagem de erro técnica
 * @returns Mensagem amigável ou a mensagem original se não mapeada
 */
export function mapErrorMessage(errorMessage: string): string {
  // Buscar mapeamento exato primeiro
  if (VALIDATION_ERROR_MAPPINGS[errorMessage]) {
    return VALIDATION_ERROR_MAPPINGS[errorMessage];
  }

  // Buscar mapeamento parcial (para casos onde a mensagem pode variar)
  for (const [key, value] of Object.entries(VALIDATION_ERROR_MAPPINGS)) {
    if (errorMessage.includes(key)) {
      return value;
    }
  }

  // Retornar mensagem original se não encontrada
  return errorMessage;
}

/**
 * Mapeia um array de mensagens de erro
 * @param errorMessages - Array de mensagens de erro técnicas
 * @returns Array de mensagens amigáveis
 */
export function mapErrorMessages(errorMessages: string[]): string[] {
  return errorMessages.map(mapErrorMessage);
}

/**
 * Valida se um email tem formato válido
 * @param email - Email para validar
 * @returns true se válido, false caso contrário
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Retorna mensagem de erro específica para email inválido
 * @param fieldName - Nome do campo (ex: "requerido", "requerente")
 * @returns Mensagem de erro formatada
 */
export function getEmailErrorMessage(fieldName: string): string {
  return `Por favor, insira um email válido para o ${fieldName} (ex: nome@email.com)`;
}

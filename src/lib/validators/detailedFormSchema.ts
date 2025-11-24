import { z } from 'zod';

export const detailedFormSchema = z.object({
  conflict_type: z.string().min(3, 'Selecione o tipo de conflito'),
  description: z.string().min(20, 'A descrição deve ter pelo menos 20 caracteres'),
  cause_value: z.number().min(0, 'O valor deve ser maior ou igual a zero'),
  has_judicial_process: z.enum(['sim', 'nao']),
  judicial_process_info: z.string().optional(),
  audience_time_preference: z.enum(['manha', 'tarde', 'noite', 'flexivel']),
  terms_accepted: z.boolean().refine(val => val === true, {
    message: 'Você precisa concordar com os termos e condições',
  }),
  document_urls: z.array(z.string()).optional().default([]),
});

export type DetailedFormData = z.infer<typeof detailedFormSchema>;

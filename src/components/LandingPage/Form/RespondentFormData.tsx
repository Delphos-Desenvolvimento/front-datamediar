import { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
// Form components removed - using custom implementation
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { IMaskInput } from 'react-imask';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

const respondentFormSchema = z.object({
  respondent_type: z.enum(['pf', 'pj'], {
    required_error: 'Tipo de documento do Requerido é obrigatório',
  }),
  respondent_document: z
    .string()
    .trim()
    .or(z.literal(''))
    .optional()
    .refine(
      val => {
        if (!val || val === '') return true; // Documento é opcional
        const digits = val.replace(/\D/g, '');
        return digits.length === 11 || digits.length === 14;
      },
      {
        message: 'CPF deve ter 11 dígitos ou CNPJ 14 dígitos',
      },
    )
    .refine(val => !val || val === '' || /^[0-9]+$/.test(val), {
      message: 'O documento deve conter apenas dígitos',
    }),
  respondent_name: z
    .string({ required_error: 'Nome do Requerido é obrigatório' })
    .min(3, 'O nome deve ter pelo menos 3 caracteres'),
  respondent_email: z
    .string()
    .or(z.literal(''))
    .refine(val => !val || /.+@.+\..+/.test(val), {
      message: 'Email inválido',
    })
    .default(''),
  respondent_whatsapp: z
    .string({ required_error: 'WhatsApp do Requerido é obrigatório' })
    .min(10, 'O número deve ter pelo menos 10 dígitos')
    .max(11, 'O número deve ter no máximo 11 dígitos')
    .regex(/^[0-9]+$/, 'O número deve conter apenas dígitos'),
});

export type RespondentFormData = z.infer<typeof respondentFormSchema>;
export { respondentFormSchema };

interface RespondentFormDataProps {
  form: UseFormReturn<RespondentFormData>;
  formStep: 'initial' | 'respondent' | 'detailed';
}

export function RespondentFormData({ form, formStep }: RespondentFormDataProps) {
  useEffect(() => {
    if (formStep === 'respondent' && !form.getValues('respondent_type')) {
      form.setValue('respondent_type', 'pf');
    }
    if (formStep === 'respondent' && typeof form.getValues('respondent_document') === 'undefined') {
      form.setValue('respondent_document', '');
    }
  }, [formStep, form]);

  // LOGS DE DEPURAÇÃO

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-2 bg-[#C7A76C] px-4 py-2 rounded">
        <span className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#C7A76C] text-sm font-bold border border-[#C7A76C]">
          2/3
        </span>
        <h3 className="text-xl font-bold text-white uppercase">DADOS DO REQUERIDO</h3>
      </div>
      <div>
        <label>Nome Completo do Requerido</label>
        <Input
          placeholder="Digite o nome completo do requerido"
          value={form.watch('respondent_name') || ''}
          onChange={e => form.setValue('respondent_name', e.target.value)}
          disabled={formStep === 'detailed'}
        />
        {form.formState.errors.respondent_name && (
          <p className="text-red-500">{form.formState.errors.respondent_name.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label>WhatsApp do Requerido</label>
          <IMaskInput
            mask="(00) 00000-0000"
            value={form.watch('respondent_whatsapp') || ''}
            onAccept={value =>
              form.setValue('respondent_whatsapp', String(value).replace(/\D/g, ''))
            }
            unmask={false}
            type="tel"
            placeholder="(99) 99999-9999"
            maxLength={15}
            className={cn(
              'w-full border border-slate-600 rounded px-3 py-2',
              formStep === 'detailed' && 'opacity-50 pointer-events-none',
            )}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.respondent_whatsapp && (
            <p className="text-red-500">{form.formState.errors.respondent_whatsapp.message}</p>
          )}
        </div>
        <div>
          <label>E-mail do Requerido</label>
          <Input
            type="email"
            placeholder="Digite o e-mail do requerido"
            value={form.watch('respondent_email') || ''}
            onChange={e => form.setValue('respondent_email', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.respondent_email && (
            <p className="text-red-500">{form.formState.errors.respondent_email.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <label>Tipo de Documento do Requerido</label>
          <RadioGroup
            onValueChange={value => form.setValue('respondent_type', value)}
            value={form.watch('respondent_type')}
            className="flex space-x-4"
            disabled={formStep === 'detailed'}
          >
            <div className="flex items-center space-x-3 space-y-0">
              <RadioGroupItem value="pf" />
              <label className="font-normal">Pessoa Física (CPF)</label>
            </div>
            <div className="flex items-center space-x-3 space-y-0">
              <RadioGroupItem value="pj" />
              <label className="font-normal">Pessoa Jurídica (CNPJ)</label>
            </div>
          </RadioGroup>
          {form.formState.errors.respondent_type && (
            <p className="text-red-500">{form.formState.errors.respondent_type.message}</p>
          )}
        </div>
        <div>
          <label>{form.watch('respondent_type') === 'pf' ? 'CPF' : 'CNPJ'} do Requerido</label>
          <IMaskInput
            mask={form.watch('respondent_type') === 'pf' ? '000.000.000-00' : '00.000.000/0000-00'}
            value={form.watch('respondent_document') || ''}
            onAccept={value =>
              form.setValue('respondent_document', String(value).replace(/\D/g, ''))
            }
            unmask={false}
            type="text"
            placeholder={
              form.watch('respondent_type') === 'pf' ? '000.000.000-00' : '00.000.000/0000-00'
            }
            className={cn(
              'w-full border border-slate-600 rounded px-3 py-2',
              formStep === 'detailed' && 'opacity-50 pointer-events-none',
            )}
            disabled={formStep === 'detailed'}
            inputMode="numeric"
            pattern="[0-9]*"
          />
          {form.formState.errors.respondent_document && (
            <p className="text-red-500">{form.formState.errors.respondent_document.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}

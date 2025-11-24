import { UseFormReturn } from 'react-hook-form';
import { z } from 'zod';
// Form components removed - using custom implementation
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { IMaskInput } from 'react-imask';
import { cn } from '@/lib/utils';
import React, { useEffect, useState } from 'react';
import axios from 'axios';

export const initialFormSchema = z
  .object({
    chamber_id: z.string().min(1, 'Selecione uma câmara'),
    is_claimant: z
      .boolean({
        required_error: 'É necessário informar se você é o requerente ou representante',
      })
      .refine(value => value === true || value === false, {
        message: 'Selecione uma das opções',
      }),
    applicant_adv: z.enum(['SIM', 'NÃO']).optional(),
    applicant_doc: z.string().optional(),
    claimant_name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
    claimant_email: z.string().email('E-mail inválido'),
    claimant_whatsapp: z
      .string()
      .min(10, 'O número deve ter pelo menos 10 dígitos')
      .max(11, 'O número deve ter no máximo 11 dígitos')
      .regex(/^[0-9]+$/, 'O número deve conter apenas dígitos'),
    claimant_type: z.enum(['pf', 'pj']),
    claimant_document: z
      .string()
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

    // Campos do solicitante (aparem só se is_claimant for false)
    applicant_name: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres').optional(),
    applicant_email: z.string().email('E-mail inválido').optional(),
    applicant_whatsapp: z
      .string()
      .min(10, 'O número deve ter pelo menos 10 dígitos')
      .max(11, 'O número deve ter no máximo 11 dígitos')
      .regex(/^[0-9]+$/, 'O número deve conter apenas dígitos')
      .optional(),
    claimant_street: z.string().min(1, 'Rua é obrigatória'),
    claimant_number: z.string().min(1, 'Número é obrigatório'),
    claimant_complement: z.string().optional(),
    claimant_cep: z.string().min(1, 'CEP é obrigatório'),
    claimant_neighborhood: z.string().min(1, 'Bairro é obrigatório'),
    claimant_city: z.string().min(1, 'Cidade é obrigatória'),
    claimant_state: z.string().min(1, 'Estado é obrigatório'),
  })
  .superRefine((data, ctx) => {
    if (!data.is_claimant) {
      if (!data.applicant_name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['applicant_name'],
          message: 'Nome do solicitante é obrigatório',
        });
      }
      if (!data.applicant_email) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['applicant_email'],
          message: 'E-mail do solicitante é obrigatório',
        });
      }
      if (!data.applicant_whatsapp) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['applicant_whatsapp'],
          message: 'WhatsApp do solicitante é obrigatório',
        });
      }
    }
  });

type InitialFormData = z.infer<typeof initialFormSchema> & {
  claimant_street?: string;
  claimant_number?: string;
  claimant_complement?: string;
  claimant_cep?: string;
  claimant_neighborhood?: string;
  claimant_city?: string;
  claimant_state?: string;
};

interface Chamber {
  id: string;
  name: string;
  description?: string;
  email?: string;
  website?: string;
}

interface InitialFormDataProps {
  form: UseFormReturn<InitialFormData>;
  formStep: 'initial' | 'detailed';
}

export function InitialFormData({ form, formStep }: InitialFormDataProps) {
  const isClaimant = form.watch('is_claimant');
  const [chambers, setChambers] = useState<Chamber[]>([]);
  const [loadingChambers, setLoadingChambers] = useState(true);

  // Buscar câmaras ativas
  const fetchChambers = async () => {
    try {
      setLoadingChambers(true);
      const apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
      const response = await axios.get<Chamber[]>(`${apiBaseUrl}/chambers/public`);
      setChambers(response.data);

      // Se só há uma câmara, selecionar automaticamente
      if (response.data.length === 1) {
        form.setValue('chamber_id', response.data[0].id);
      }
    } catch (error) {
      console.error('Erro ao buscar câmaras:', error);
    } finally {
      setLoadingChambers(false);
    }
  };

  useEffect(() => {
    fetchChambers();
  }, []);

  const isFormValid = () => {
    const values = form.getValues();
    return (
      (values.is_claimant === true || values.is_claimant === false) &&
      values.claimant_name &&
      values.claimant_email &&
      values.claimant_whatsapp &&
      values.claimant_document
    );
  };

  return (
    <div className="space-y-6">
      {/* Seletor de Câmara */}
      <div className="space-y-3">
        <label className="text-lg font-semibold text-gray-900">Mediação e Arbitragem</label>
        {loadingChambers ? (
          <div className="text-center py-4">
            <p className="text-gray-500">Carregando câmaras...</p>
          </div>
        ) : chambers.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-red-500">Nenhuma câmara disponível no momento</p>
          </div>
        ) : (
          <RadioGroup
            onValueChange={value => {
              form.setValue('chamber_id', value);
            }}
            value={form.watch('chamber_id') || ''}
            className="space-y-3"
            disabled={formStep === 'detailed'}
          >
            {chambers.map(chamber => (
              <div key={chamber.id} className="flex items-center space-x-3">
                <RadioGroupItem value={chamber.id} id={chamber.id} />
                <label htmlFor={chamber.id} className="font-normal cursor-pointer">
                  <div className="font-semibold">{chamber.name}</div>
                </label>
              </div>
            ))}
          </RadioGroup>
        )}
        {form.formState.errors.chamber_id && (
          <p className="text-red-500">{form.formState.errors.chamber_id.message}</p>
        )}
        <p className="text-sm text-gray-500">
          Selecione a câmara responsável por processar seu conflito. Se houver apenas uma câmara
          disponível, ela será selecionada automaticamente.
        </p>
      </div>

      <div className="flex items-center gap-2 mb-2 px-4 py-2 rounded border border-gray-200">
        <h3 className="text-xl font-bold uppercase text-gray-900">SOLICITANTE</h3>
      </div>

      <div className="space-y-3">
        <label className="text-lg font-semibold text-gray-900">
          Quem está registrando este procedimento?
        </label>
        <RadioGroup
          onValueChange={value => {
            form.setValue('is_claimant', value === 'true');
          }}
          value={
            form.watch('is_claimant') === undefined || form.watch('is_claimant') === null
              ? ''
              : String(form.watch('is_claimant'))
          }
          className="flex space-x-4"
          disabled={formStep === 'detailed'}
        >
          <div className="flex items-center space-x-3 space-y-0">
            <RadioGroupItem value="false" />
            <label className="font-normal">
              Sou eu mesmo, estou registrando o procedimento para mim.
            </label>
          </div>
          <div className="flex items-center space-x-3 space-y-0">
            <RadioGroupItem value="true" />
            <label className="font-normal">
              Estou registrando em nome de outra pessoa ou empresa.
              <br />
              <span className="text-xs italic text-gray-600">
                (Sou advogado(a), representante legal ou fui autorizado para isso.)
              </span>
            </label>
          </div>
        </RadioGroup>
        <p className="text-sm text-gray-500">
          Selecione a opção que melhor descreve sua relação com o procedimento. Em caso de NÃO,
          preencha os dados da parte solicitante..
        </p>
        {form.formState.errors.is_claimant && (
          <p className="text-red-500">{form.formState.errors.is_claimant.message}</p>
        )}
      </div>

      {isClaimant && (
        <div className="space-y-6 border-t pt-6">
          <h3 className="text-lg font-semibold">Dados do Solicitante</h3>

          <div>
            <label>Nome Completo do Solicitante</label>
            <Input
              placeholder="Digite o nome completo do solicitante"
              value={form.watch('applicant_name') || ''}
              onChange={e => form.setValue('applicant_name', e.target.value)}
              disabled={formStep === 'detailed'}
            />
            <p className="text-sm text-gray-500">
              Nome completo do solicitante como está no documento.
              <br />
              🔹 Ex: João da Silva Souza
            </p>
            {form.formState.errors.applicant_name && (
              <p className="text-red-500">{form.formState.errors.applicant_name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label>E-mail do Solicitante</label>
              <Input
                type="email"
                placeholder="Digite o e-mail do solicitante"
                value={form.watch('applicant_email') || ''}
                onChange={e => form.setValue('applicant_email', e.target.value)}
                disabled={formStep === 'detailed'}
              />
              <p className="text-sm text-gray-500">
                E-mail do solicitante para envio de informações.
                <br />
                🔹 Ex: joaosouza@email.com
              </p>
              {form.formState.errors.applicant_email && (
                <p className="text-red-500">{form.formState.errors.applicant_email.message}</p>
              )}
            </div>
            <div>
              <label>WhatsApp do Solicitante</label>
              <IMaskInput
                mask="(00) 00000-0000"
                value={form.watch('applicant_whatsapp') || ''}
                onAccept={value =>
                  form.setValue('applicant_whatsapp', String(value).replace(/\D/g, ''))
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
              <p className="text-sm text-gray-500">
                WhatsApp do solicitante para contato.
                <br />
                🔹 Ex: (11) 91234 5678
              </p>
              {form.formState.errors.applicant_whatsapp && (
                <p className="text-red-500">{form.formState.errors.applicant_whatsapp.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-6 border-t pt-6">
            <div className="space-y-3">
              <label className="text-lg font-semibold">É Advogado?</label>
              <RadioGroup
                onValueChange={value => form.setValue('applicant_adv', value)}
                value={form.watch('applicant_adv') || ''}
                className="flex space-x-4"
                disabled={formStep === 'detailed'}
              >
                <div className="flex items-center space-x-3 space-y-0">
                  <RadioGroupItem value="SIM" />
                  <label className="font-normal text-lg">Sim</label>
                </div>
                <div className="flex items-center space-x-3 space-y-0">
                  <RadioGroupItem value="NÃO" />
                  <label className="font-normal text-lg">Não</label>
                </div>
              </RadioGroup>
              {form.formState.errors.applicant_adv && (
                <p className="text-red-500">{form.formState.errors.applicant_adv.message}</p>
              )}
            </div>

            {form.watch('applicant_adv') === 'SIM' && (
              <div>
                <label>Número da OAB</label>
                <Input
                  placeholder="Digite o número da OAB"
                  value={form.watch('applicant_doc') || ''}
                  onChange={e => form.setValue('applicant_doc', e.target.value)}
                  disabled={formStep === 'detailed'}
                />
                <p className="text-sm text-gray-500">Digite o número da sua inscrição na OAB</p>
                {form.formState.errors.applicant_doc && (
                  <p className="text-red-500">{form.formState.errors.applicant_doc.message}</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mb-2 bg-[#C7A76C] px-4 py-2 rounded">
        <span className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#C7A76C] text-sm font-bold border border-[#C7A76C]">
          1/3
        </span>
        <h3 className="text-xl font-bold text-white uppercase">DADOS DO REQUERENTE</h3>
      </div>
      <div>
        <label>Nome Completo do Requerente</label>
        <Input
          placeholder="Digite o nome completo do requerente"
          value={form.watch('claimant_name') || ''}
          onChange={e => form.setValue('claimant_name', e.target.value)}
          disabled={formStep === 'detailed'}
        />
        <p className="text-sm text-gray-500">
          Nome completo do requerente como está no documento.
          <br />
          🔹 Ex: João da Silva Souza
        </p>
        {form.formState.errors.claimant_name && (
          <p className="text-red-500">{form.formState.errors.claimant_name.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label>WhatsApp do Requerente</label>
          <IMaskInput
            mask="(00) 00000-0000"
            value={form.watch('claimant_whatsapp') || ''}
            onAccept={value => form.setValue('claimant_whatsapp', String(value).replace(/\D/g, ''))}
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
          <p className="text-sm text-gray-500">
            WhatsApp do requerente para contato.
            <br />
            🔹 Ex: (11) 91234 5678
          </p>
          {form.formState.errors.claimant_whatsapp && (
            <p className="text-red-500">{form.formState.errors.claimant_whatsapp.message}</p>
          )}
        </div>
        <div>
          <label>E-mail do Requerente</label>
          <Input
            type="email"
            placeholder="Digite o e-mail do requerente"
            value={form.watch('claimant_email') || ''}
            onChange={e => form.setValue('claimant_email', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          <p className="text-sm text-gray-500">
            E-mail do requerente para envio de informações.
            <br />
            🔹 Ex: joaosouza@email.com
          </p>
          {form.formState.errors.claimant_email && (
            <p className="text-red-500">{form.formState.errors.claimant_email.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <label>Tipo de Documento do Requerente</label>
          <RadioGroup
            onValueChange={value => form.setValue('claimant_type', value)}
            value={form.watch('claimant_type') || ''}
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
          {form.formState.errors.claimant_type && (
            <p className="text-red-500">{form.formState.errors.claimant_type.message}</p>
          )}
        </div>
        <div>
          <label>{form.watch('claimant_type') === 'pf' ? 'CPF' : 'CNPJ'} do Requerente</label>
          <IMaskInput
            mask={form.watch('claimant_type') === 'pf' ? '000.000.000-00' : '00.000.000/0000-00'}
            value={form.watch('claimant_document') || ''}
            onAccept={value => form.setValue('claimant_document', String(value).replace(/\D/g, ''))}
            unmask={false}
            type="text"
            placeholder={
              form.watch('claimant_type') === 'pf' ? '000.000.000-00' : '00.000.000/0000-00'
            }
            inputMode="numeric"
            pattern="[0-9]*"
            className={cn(
              'w-full border border-slate-600 rounded px-3 py-2',
              formStep === 'detailed' && 'opacity-50 pointer-events-none',
            )}
            disabled={formStep === 'detailed'}
          />
          <p className="text-sm text-gray-500">
            {form.watch('claimant_type') === 'pf'
              ? 'CPF do requerente.'
              : 'CNPJ da empresa requerente.'}
          </p>
          {form.formState.errors.claimant_document && (
            <p className="text-red-500">{form.formState.errors.claimant_document.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label>Rua</label>
          <Input
            placeholder="Rua do requerente"
            value={form.watch('claimant_street') || ''}
            onChange={e => form.setValue('claimant_street', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.claimant_street && (
            <p className="text-red-500">{form.formState.errors.claimant_street.message}</p>
          )}
        </div>
        <div>
          <label>Número</label>
          <Input
            placeholder="Número"
            value={form.watch('claimant_number') || ''}
            onChange={e => form.setValue('claimant_number', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.claimant_number && (
            <p className="text-red-500">{form.formState.errors.claimant_number.message}</p>
          )}
        </div>
        <div>
          <label>Complemento</label>
          <Input
            placeholder="Complemento (opcional)"
            value={form.watch('claimant_complement') || ''}
            onChange={e => form.setValue('claimant_complement', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.claimant_complement && (
            <p className="text-red-500">{form.formState.errors.claimant_complement.message}</p>
          )}
        </div>
        <div>
          <label>CEP</label>
          <Input
            placeholder="CEP"
            value={form.watch('claimant_cep') || ''}
            onChange={e => form.setValue('claimant_cep', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.claimant_cep && (
            <p className="text-red-500">{form.formState.errors.claimant_cep.message}</p>
          )}
        </div>
        <div>
          <label>Bairro</label>
          <Input
            placeholder="Bairro"
            value={form.watch('claimant_neighborhood') || ''}
            onChange={e => form.setValue('claimant_neighborhood', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.claimant_neighborhood && (
            <p className="text-red-500">{form.formState.errors.claimant_neighborhood.message}</p>
          )}
        </div>
        <div>
          <label>Cidade</label>
          <Input
            placeholder="Cidade"
            value={form.watch('claimant_city') || ''}
            onChange={e => form.setValue('claimant_city', e.target.value)}
            disabled={formStep === 'detailed'}
          />
          {form.formState.errors.claimant_city && (
            <p className="text-red-500">{form.formState.errors.claimant_city.message}</p>
          )}
        </div>
        <div>
          <label>Estado</label>
          <select
            value={form.watch('claimant_state') || ''}
            onChange={e => form.setValue('claimant_state', e.target.value)}
            className="w-full border border-slate-600 rounded px-3 py-2"
            disabled={formStep === 'detailed'}
          >
            <option value="">Selecione o estado</option>
            <option value="AC">AC</option>
            <option value="AL">AL</option>
            <option value="AP">AP</option>
            <option value="AM">AM</option>
            <option value="BA">BA</option>
            <option value="CE">CE</option>
            <option value="DF">DF</option>
            <option value="ES">ES</option>
            <option value="GO">GO</option>
            <option value="MA">MA</option>
            <option value="MT">MT</option>
            <option value="MS">MS</option>
            <option value="MG">MG</option>
            <option value="PA">PA</option>
            <option value="PB">PB</option>
            <option value="PR">PR</option>
            <option value="PE">PE</option>
            <option value="PI">PI</option>
            <option value="RJ">RJ</option>
            <option value="RN">RN</option>
            <option value="RS">RS</option>
            <option value="RO">RO</option>
            <option value="RR">RR</option>
            <option value="SC">SC</option>
            <option value="SP">SP</option>
            <option value="SE">SE</option>
            <option value="TO">TO</option>
          </select>
          {form.formState.errors.claimant_state && (
            <p className="text-red-500">{form.formState.errors.claimant_state.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}

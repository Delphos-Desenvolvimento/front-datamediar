import { UseFormReturn } from 'react-hook-form';
// Form components removed - using custom implementation
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Upload, X, Loader2 } from 'lucide-react';
import { NumericFormat } from 'react-number-format';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import TermsModal from './TermsModal';
import React, { useState } from 'react';
import type { DetailedFormData } from '@/lib/validators/detailedFormSchema';
import { processDocuments, ProcessedDocument } from '@/utils/document';
import { useNotifications } from '@/hooks/useNotifications';

interface DetailedFormDataProps {
  form: UseFormReturn<DetailedFormData>;
  files: File[];
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (index: number) => void;
  onSubmit: () => void;
  triedSubmit: boolean;
}

export function DetailedFormData({
  form,
  files,
  onFileChange,
  onRemoveFile,
  onSubmit,
  triedSubmit,
}: DetailedFormDataProps) {
  const [showTerms, setShowTerms] = useState(false);
  const [processingDocuments, setProcessingDocuments] = useState(false);
  const [processedDocuments, setProcessedDocuments] = useState<ProcessedDocument[]>([]);
  const { success, error } = useNotifications();

  const handleAccept = () => {
    form.setValue('terms_accepted', true, { shouldValidate: true });
    setShowTerms(false);
  };

  const handleReject = () => {
    form.setValue('terms_accepted', false, { shouldValidate: true });
    setShowTerms(false);
  };

  const handleCloseModal = () => {
    setShowTerms(false);
    // Não altera o estado do checkbox ao fechar
  };

  // Processar documentos quando arquivos são selecionados
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);

    if (selectedFiles.length === 0) return;

    setProcessingDocuments(true);

    try {
      const processed = await processDocuments(selectedFiles);

      setProcessedDocuments(prev => [...prev, ...processed]);

      // Atualizar o campo document_urls no form com os Base64
      const currentUrls = form.getValues('document_urls') || [];
      const newUrls = processed.map(doc => doc.base64);
      form.setValue('document_urls', [...currentUrls, ...newUrls]);

      success(`${processed.length} documento(s) processado(s) com sucesso!`);
    } catch (err) {
      console.error('❌ Erro ao processar documentos:', err);
      error('Erro ao processar documentos. Verifique o tipo e tamanho dos arquivos.');
    } finally {
      setProcessingDocuments(false);
    }
  };

  // Remover documento processado
  const handleRemoveProcessedDocument = (index: number) => {
    const updatedDocuments = processedDocuments.filter((_, i) => i !== index);
    setProcessedDocuments(updatedDocuments);

    // Atualizar o campo document_urls no form
    const newUrls = updatedDocuments.map(doc => doc.base64);
    form.setValue('document_urls', newUrls);
  };

  const isFormValid = () => {
    const values = form.getValues();
    return (
      values.conflict_type &&
      values.description &&
      values.description.length >= 20 &&
      typeof values.cause_value === 'number' &&
      !isNaN(values.cause_value) &&
      values.cause_value >= 0 &&
      values.terms_accepted === true
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-2 bg-[#C7A76C] px-4 py-2 rounded">
        <span className="flex items-center justify-center w-9 h-9 rounded-full bg-white text-[#C7A76C] text-sm font-bold border border-[#C7A76C]">
          3/3
        </span>
        <h3 className="text-xl font-bold text-white uppercase">DETALHES DO CONFLITO</h3>
      </div>
      <div className="flex flex-row gap-2 items-start">
        <div>
          <div>
            <label>TIPO DE CONFLITO</label>
            <RadioGroup
              onValueChange={value => form.setValue('conflict_type', value)}
              value={form.watch('conflict_type') || ''}
              className="flex flex-col space-y-1"
            >
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="FAMILY" />
                <label className="font-normal">Família</label>
              </div>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="DEBT" />
                <label className="font-normal">Dívida</label>
              </div>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="CONDOMINIUM" />
                <label className="font-normal">Condomínio</label>
              </div>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="CONSUMER" />
                <label className="font-normal">Consumidor</label>
              </div>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="LABOR" />
                <label className="font-normal">Trabalhista</label>
              </div>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="BUSINESS" />
                <label className="font-normal">Empresarial</label>
              </div>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="CONTRACTUAL" />
                <label className="font-normal">Contratual</label>
              </div>
              <div className="flex items-center space-x-3 space-y-0">
                <RadioGroupItem value="OTHER" />
                <label className="font-normal">Outro</label>
              </div>
            </RadioGroup>
            {(triedSubmit || form.formState.touchedFields['conflict_type']) &&
              form.formState.errors.conflict_type && (
                <p className="text-red-500">{form.formState.errors.conflict_type.message}</p>
              )}
          </div>
        </div>
        <div className="flex-1">
          <div>
            <label>DESCRIÇÃO DO CONFLITO</label>
            <Textarea
              placeholder="Descreva o conflito em detalhes"
              className="min-h-[100px]"
              value={form.watch('description') || ''}
              onChange={e => form.setValue('description', e.target.value)}
            />
            <p className="text-sm text-gray-500">
              Descreva o que aconteceu com o máximo de detalhes possível: quando começou, qual foi o
              problema, o que já foi tentado e como está a situação agora.
            </p>
            {(triedSubmit || form.formState.touchedFields['description']) &&
              form.formState.errors.description && (
                <p className="text-red-500">{form.formState.errors.description.message}</p>
              )}
          </div>
        </div>
      </div>

      <div>
        <label>VALOR TOTAL DA CAUSA</label>
        <p className="text-sm text-gray-500">Informe o valor total do conflito</p>
        <NumericFormat
          value={
            form.watch('cause_value') === 0 ||
            form.watch('cause_value') === undefined ||
            form.watch('cause_value') === null
              ? ''
              : form.watch('cause_value')
          }
          onValueChange={values => {
            form.setValue('cause_value', values.floatValue ?? '');
          }}
          thousandSeparator="."
          decimalSeparator=","
          decimalScale={2}
          fixedDecimalScale
          prefix={form.watch('cause_value') && Number(form.watch('cause_value')) > 0 ? 'R$ ' : ''}
          allowNegative={false}
          allowLeadingZeros
          inputMode="numeric"
          onFocus={e => {
            const val = e.target.value;
            e.target.setSelectionRange(val.length, val.length);
          }}
          onBlur={e => {
            // opcional: pode adicionar log aqui
          }}
          className="w-full border border-slate-600 rounded px-3 py-2"
        />
        {(triedSubmit || form.formState.touchedFields['cause_value']) &&
          form.formState.errors.cause_value && (
            <p className="text-red-500">{form.formState.errors.cause_value.message}</p>
          )}
      </div>

      {/* --- CAMPOS DO FINALSTEPFORMDATA --- */}
      <div className="space-y-2">
        <label>
          EXISTE PROCESSO JUDICIAL DESTA DEMANDA? <span className="text-red-500">*</span>
        </label>
        <RadioGroup
          onValueChange={value => form.setValue('has_judicial_process', value)}
          value={form.watch('has_judicial_process') || ''}
          className="flex flex-row gap-6"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="sim" />
            <label className="font-normal">Sim</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="nao" />
            <label className="font-normal">Não</label>
          </div>
        </RadioGroup>
        {(triedSubmit || form.formState.touchedFields['has_judicial_process']) &&
          form.formState.errors.has_judicial_process && (
            <p className="text-red-500">{form.formState.errors.has_judicial_process.message}</p>
          )}
      </div>

      {form.watch('has_judicial_process') === 'sim' && (
        <div>
          <label>Se existe processo judicial, digite o número e a comarca:</label>
          <Input
            placeholder="Ex: 1234567-89.2022.8.26.0001 – São Paulo/SP"
            value={form.watch('judicial_process_info') || ''}
            onChange={e => form.setValue('judicial_process_info', e.target.value)}
          />
          <p className="text-sm text-gray-500">
            Informe o número do processo e o local (cidade/estado) onde ele está tramitando.
            <br />
            🔹 Ex: 1234567-89.2022.8.26.0001 – São Paulo/SP
          </p>
          {(triedSubmit || form.formState.touchedFields['judicial_process_info']) &&
            form.formState.errors.judicial_process_info && (
              <p className="text-red-500">{form.formState.errors.judicial_process_info.message}</p>
            )}
        </div>
      )}

      <div className="space-y-2">
        <label>
          VOCÊ PREFERE QUE A AUDIÊNCIA COM A OUTRA PARTE SEJA:{' '}
          <span className="text-red-500">*</span>
        </label>
        <p className="text-sm text-gray-500">
          Escolha o turno que for mais fácil para você participar online.
        </p>
        <RadioGroup
          onValueChange={value => form.setValue('audience_time_preference', value)}
          value={form.watch('audience_time_preference') || ''}
          className="flex flex-row gap-6"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="manha" />
            <label className="font-normal">Manhã</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="tarde" />
            <label className="font-normal">Tarde</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="noite" />
            <label className="font-normal">Noite</label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="flexivel" />
            <label className="font-normal">Tenho flexibilidade de horário (qualquer turno)</label>
          </div>
        </RadioGroup>
        {(triedSubmit || form.formState.touchedFields['audience_time_preference']) &&
          form.formState.errors.audience_time_preference && (
            <p className="text-red-500">{form.formState.errors.audience_time_preference.message}</p>
          )}
      </div>

      <div className="flex items-center space-x-2">
        <div className="flex flex-row items-start space-x-3 space-y-0">
          <Checkbox
            checked={form.watch('terms_accepted')}
            onCheckedChange={checked => {
              if (checked) {
                setShowTerms(true); // Só abre o modal se tentar marcar
              } else {
                form.setValue('terms_accepted', false, { shouldValidate: true });
              }
            }}
          />
          <div className="space-y-1 leading-none">
            <label className="cursor-pointer" onClick={() => setShowTerms(true)}>
              Li e concordo com os{' '}
              <span className="text-blue-600 underline">termos e condições</span>
            </label>
            {(triedSubmit || form.formState.touchedFields['terms_accepted']) &&
              form.formState.errors.terms_accepted && (
                <p className="text-red-500">{form.formState.errors.terms_accepted.message}</p>
              )}
          </div>
        </div>
        <TermsModal
          open={showTerms}
          onClose={handleCloseModal}
          onAccept={handleAccept}
          onReject={handleReject}
        />
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Documentos (opcional)
          </label>
          <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md">
            <div className="space-y-1 text-center">
              {processingDocuments ? (
                <Loader2 className="mx-auto h-12 w-12 text-gray-400 animate-spin" />
              ) : (
                <Upload className="mx-auto h-12 w-12 text-gray-400" />
              )}
              <div className="flex text-sm text-gray-600">
                <label
                  htmlFor="file-upload"
                  className="relative cursor-pointer bg-white rounded-md font-medium text-brand-primary hover:text-brand-primary-dark focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-brand-primary"
                >
                  <span>Upload de arquivos</span>
                  <input
                    id="file-upload"
                    name="file-upload"
                    type="file"
                    className="sr-only"
                    multiple
                    onChange={handleFileChange}
                    disabled={processingDocuments}
                  />
                </label>
                <p className="pl-1">ou arraste e solte</p>
              </div>
              <p className="text-xs text-gray-500">PDF, DOC, DOCX até 10MB</p>
              {processingDocuments && (
                <p className="text-xs text-blue-600">Processando documentos...</p>
              )}
            </div>
          </div>
        </div>

        {processedDocuments.length > 0 && (
          <div className="mt-4">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Documentos processados:</h4>
            <ul className="space-y-2">
              {processedDocuments.map((doc, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between bg-green-50 p-2 rounded border border-green-200"
                >
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">{doc.name}</span>
                    <span className="text-xs text-green-600">
                      ({(doc.size / 1024 / 1024).toFixed(2)}MB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveProcessedDocument(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

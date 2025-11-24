import React, { useRef, useEffect, useState, useCallback, forwardRef } from 'react';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { contractTemplate } from './ContractTemplate';
import ConfirmationModal from './ConfirmationModal';

// Adiciona o tipo para o Quill
type QuillType = typeof Quill;

// Suprime avisos específicos do Quill
const originalWarn = console.warn;
const deprecatedMessages = [
  "The given range isn't in document",
  'DOMNodeInserted',
  'Mutation event',
  'MutationObserver',
];

// Sobrescreve o console.warn para suprimir mensagens específicas
const suppressWarnings = () => {
  console.warn = function (message, ...args) {
    if (typeof message === 'string' && !deprecatedMessages.some(msg => message.includes(msg))) {
      originalWarn.apply(console, [message, ...args]);
    }
  };
};

import { LeadData } from '@/types/lead';

interface QuillEditorProps {
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  placeholder?: string;
  theme?: string;
  modules?: {
    toolbar?: {
      container?: (string | Record<string, unknown>)[];
      handlers?: Record<string, () => void>;
    };
    [key: string]: unknown;
  };
  className?: string;
  preserveWhitespace?: boolean;
  bounds?: string;
  leadData?: LeadData | null;
}

/*
 * O template do contrato foi movido para o arquivo ContractTemplate.tsx
 * para melhor organização e manutenção do código.
 * Para editar o template, consulte: src/components/Common/ContractTemplate.tsx
 */

const QuillEditor = forwardRef<ReactQuill, QuillEditorProps>(
  (
    {
      value,
      onChange,
      readOnly = false,
      placeholder,
      theme = 'snow',
      modules: propModules,
      className = '',
      preserveWhitespace = true,
      bounds = '#toolbar-template',
      leadData = null,
    },
    ref,
  ) => {
    const [editorValue, setEditorValue] = useState(value);
    const [isMounted, setIsMounted] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const quillRef = useRef<ReactQuill>(null);
    const combinedRef = ref || quillRef;
    const pendingTemplateInsertion = useRef<(() => void) | null>(null);

    // Atualiza o estado interno quando o valor externo muda
    useEffect(() => {
      if (value !== editorValue) {
        setEditorValue(value);
      }
      // Não incluímos editorValue nas dependências para evitar loop infinito
      // pois estamos atualizando o estado baseado em value
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [value]);

    // Sinaliza que o componente foi montado
    useEffect(() => {
      // Suprime os avisos de depreciação
      suppressWarnings();

      // Usamos um timeout para garantir que o Quill esteja completamente montado
      const timer = setTimeout(() => {
        setIsMounted(true);
      }, 100);

      return () => {
        clearTimeout(timer);
        setIsMounted(false);
        // Restaura o console.warn original
        console.warn = originalWarn;
      };
    }, []);

    // Função para lidar com mudanças no editor
    const handleChange = useCallback(
      (content: string) => {
        // Atualiza o estado local apenas se o conteúdo for diferente
        if (content !== editorValue) {
          setEditorValue(content);
        }
        // Chama a função onChange passada via props
        if (typeof onChange === 'function') {
          onChange(content);
        }
      },
      [editorValue, onChange],
    );

    // Função para formatar os dados no template
    const formatTemplateWithLeadData = useCallback(
      (template: string, data: LeadData | null): string => {
        if (!data) return template;

        const today = new Date();
        const formattedDate = today.toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });

        // Função auxiliar para formatar o endereço
        const formatAddress = (prefix: string) => {
          const street = data[`${prefix}_street` as keyof LeadData] || '';
          const number = data[`${prefix}_number` as keyof LeadData] || '';
          const complement = data[`${prefix}_complement` as keyof LeadData]
            ? `, ${data[`${prefix}_complement` as keyof LeadData]}`
            : '';
          const neighborhood = data[`${prefix}_neighborhood` as keyof LeadData] || '';
          const city = data[`${prefix}_city` as keyof LeadData] || '';
          const state = data[`${prefix}_state` as keyof LeadData] || '';
          const cep = data[`${prefix}_cep` as keyof LeadData]
            ? `, CEP: ${data[`${prefix}_cep` as keyof LeadData]}`
            : '';

          return `${street}, ${number}${complement} - ${neighborhood} - ${city}/${state}${cep}`
            .replace(/\s+/g, ' ')
            .trim();
        };

        // Função para formatar o valor monetário
        const formatCurrency = (value?: number): string => {
          if (!value) return 'a combinar';
          return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL',
          }).format(value);
        };

        const replacements: Record<string, string> = {
          '[Nome completo do cliente]': data.claimant_name || 'não informado',
          '[número]': data.claimant_document || 'não informado',
          '[endereço completo]': formatAddress('claimant') || 'não informado',
          '[valor]': formatCurrency(data.cause_value),
          '[cidade/estado]':
            data.claimant_city && data.claimant_state
              ? `${data.claimant_city}/${data.claimant_state}`
              : 'não informado',
          '[Cidade]': data.claimant_city || 'Cidade',
          '[Data]': formattedDate,
          'CONTRATANTE:': `CONTRATANTE: ${data.claimant_name || '[Nome do Contratante]'}`,
        };

        // Se houver dados do respondente, substitui nos locais apropriados
        if (data.respondent_name) {
          replacements['Nome: ______________________________'] = `Nome: ${data.respondent_name}`;
          replacements['[Nome completo do prestador]'] = data.respondent_name;

          if (data.respondent_document) {
            const docType = data.respondent_document.length > 11 ? 'CNPJ' : 'CPF';
            replacements['CPF nº [número]'] = `${docType} nº ${data.respondent_document}`;
          }
        }

        // Aplica todas as substituições
        let result = template;
        Object.entries(replacements).forEach(([key, value]) => {
          // Escapa caracteres especiais para uso em expressões regulares
          const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(escapedKey, 'g');
          result = result.replace(regex, value);
        });

        return result;
      },
      [],
    );

    // Função para inserir o template
    const handleInsertTemplate = useCallback(() => {
      // Define a função que será chamada após a confirmação
      pendingTemplateInsertion.current = () => {
        if (!quillRef.current) {
          console.error('Erro: Referência do Quill não encontrada');
          return;
        }

        const editor = quillRef.current.getEditor();

        requestAnimationFrame(() => {
          try {
            if (quillRef.current) {
              const editor = quillRef.current.getEditor();
              const range = editor.getSelection(true);
              const index = range?.index ?? 0;

              // Obtém o container de rolagem do editor
              const scrollContainer = document.querySelector('.ql-container.ql-snow');
              const scrollTop = scrollContainer?.scrollTop || 0;

              // Formata o template com os dados do lead
              const formattedTemplate = formatTemplateWithLeadData(contractTemplate, leadData);

              // Insere o conteúdo formatado
              editor.clipboard.dangerouslyPasteHTML(index, formattedTemplate);

              // Restaura a posição de rolagem usando requestAnimationFrame
              if (scrollContainer) {
                requestAnimationFrame(() => {
                  scrollContainer.scrollTop = scrollTop;
                });
              }

              // Move o cursor para o final do conteúdo inserido
              const length = editor.getLength();
              editor.setSelection(length, 0);
            }
          } catch (error) {
            console.error('Erro ao inserir template:', error);
          }
        });
      };

      // Mostra o modal de confirmação
      setShowConfirmModal(true);
    }, [formatTemplateWithLeadData, leadData]);

    // Função para confirmar a inserção do template
    const confirmTemplateInsertion = useCallback(() => {
      if (pendingTemplateInsertion.current) {
        pendingTemplateInsertion.current();
        pendingTemplateInsertion.current = null;
      }
      setShowConfirmModal(false);
    }, []);

    // Função para cancelar a inserção do template
    const cancelTemplateInsertion = useCallback(() => {
      pendingTemplateInsertion.current = null;
      setShowConfirmModal(false);
    }, []);

    // Configuração da barra de ferramentas do Quill
    const modules = useRef({
      ...propModules,
      toolbar: {
        ...propModules?.toolbar,
        container: [
          [{ header: [1, 2, 3, 4, 5, 6, false] }],
          ['bold', 'italic', 'underline', 'strike'],
          [{ list: 'ordered' }, { list: 'bullet' }],
          [{ align: [] }],
          ['link', 'image'],
          ['clean'],
          ['template'], // Botão de template sempre visível
        ],
        handlers: {
          ...propModules?.toolbar?.handlers,
          template: handleInsertTemplate,
        },
      },
    }).current;

    return (
      <div className="flex flex-col h-full">
        {/* Estilo para o botão de template */}
        <style>{`
        .ql-template::after {
          content: "Template";
          font-weight: bold;
        }
        button.ql-template {
          width: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        button.ql-template::after {
          margin-left: 5px;
        }
      `}</style>
        {isMounted ? (
          <ReactQuill
            id="toolbar-template"
            ref={combinedRef}
            theme={theme}
            value={editorValue}
            onChange={handleChange}
            readOnly={readOnly}
            placeholder={placeholder}
            modules={modules}
            className={`bg-white rounded border border-gray-300 [&>.ql-container]:h-[350px] [&>.ql-container]:overflow-y-auto ${className}`}
            preserveWhitespace={preserveWhitespace}
            bounds={bounds}
          />
        ) : (
          <div className="bg-white rounded border border-gray-300 h-[350px] overflow-y-auto p-4">
            Carregando editor...
          </div>
        )}

        {/* Modal de confirmação */}
        <ConfirmationModal
          isOpen={showConfirmModal}
          onClose={cancelTemplateInsertion}
          onConfirm={confirmTemplateInsertion}
          title="Confirmar Inserção de Template"
          message={
            <div>
              <p className="mb-2">O template será inserido na posição atual do cursor.</p>
              <p className="font-medium">Deseja continuar?</p>
            </div>
          }
          confirmText="Sim, Inserir Template"
          cancelText="Cancelar"
        />
      </div>
    );
  },
);

QuillEditor.displayName = 'QuillEditor';

export default QuillEditor;

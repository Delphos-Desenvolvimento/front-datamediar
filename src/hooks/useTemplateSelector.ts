import { useState, useEffect } from 'react';
import { EmailTemplate } from '@/types/email';

interface TemplateSelectorProps {
  category: string;
  conflictType?: string;
  chamberId?: string;
  fallbackChamberId?: string; // Novo parâmetro para fallback
}

export function useTemplateSelector({
  category,
  conflictType,
  chamberId,
  fallbackChamberId,
}: TemplateSelectorProps) {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Determinar qual chamberId usar
  const effectiveChamberId = chamberId || fallbackChamberId;

  // Carregar templates baseado nos critérios
  useEffect(() => {
    const loadTemplates = async () => {
      // Se não há chamberId, não carregar templates
      if (!effectiveChamberId) {
        setTemplates([]);
        setSelectedTemplate(null);
        setError('ID da câmara não fornecido');
        return;
      }

      // Se a categoria for 'custom' sem contexto específico, não carregar templates
      if (category === 'custom' && !conflictType) {
        setTemplates([]);
        setSelectedTemplate(null);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          category,
          ...(conflictType && { conflict_type: conflictType }),
        });

        // Obter o token de autenticação
        const token = localStorage.getItem('auth-token');

        const response = await fetch(
          `/api/email/chambers/${effectiveChamberId}/templates?${params}`,
          {
            headers: {
              Authorization: token ? `Bearer ${token}` : '',
              'Content-Type': 'application/json',
            },
          },
        );

        if (!response.ok) {
          throw new Error(`Erro ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();

        // Garantir que data seja sempre um array
        const templatesArray = Array.isArray(data) ? data : [];
        setTemplates(templatesArray);

        // Auto-selecionar template padrão se disponível
        const defaultTemplate = templatesArray.find((t: EmailTemplate) => t.is_default);
        if (defaultTemplate) {
          setSelectedTemplate(defaultTemplate);
        } else {
          // Se não há template padrão, selecionar o primeiro disponível
          setSelectedTemplate(templatesArray.length > 0 ? templatesArray[0] : null);
        }
      } catch (error) {
        console.error('Erro ao carregar templates:', error);
        setError(error instanceof Error ? error.message : 'Erro desconhecido');
        setTemplates([]);
        setSelectedTemplate(null);
      } finally {
        setLoading(false);
      }
    };

    loadTemplates();
  }, [category, conflictType, effectiveChamberId]);

  return {
    templates,
    selectedTemplate,
    setSelectedTemplate,
    loading,
    error,
  };
}

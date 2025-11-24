import React from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import { EmailTemplate } from '@/types/email';

interface TemplateSelectorProps {
  templates: EmailTemplate[];
  selectedTemplate: EmailTemplate | null;
  onTemplateSelect: (template: EmailTemplate) => void;
  loading?: boolean;
  error?: string | null;
  title?: string;
}

export function TemplateSelector({
  templates,
  selectedTemplate,
  onTemplateSelect,
  loading = false,
  error = null,
  title = 'Selecionar Template',
}: TemplateSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {title}
          {selectedTemplate && (
            <Badge variant="outline">
              {selectedTemplate.category}
              {selectedTemplate.subcategory && ` > ${selectedTemplate.subcategory}`}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="text-center py-4">Carregando templates...</div>
        ) : error ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Erro ao carregar templates: {error}</AlertDescription>
          </Alert>
        ) : templates.length === 0 ? (
          <div className="text-center py-4 text-gray-500">
            Nenhum template encontrado para os critérios selecionados
          </div>
        ) : (
          <Select
            value={selectedTemplate?.id || ''}
            onValueChange={templateId => {
              const template = templates.find(t => t.id === templateId);
              if (template) onTemplateSelect(template);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Escolha um template" />
            </SelectTrigger>
            <SelectContent>
              {templates.map(template => (
                <SelectItem key={template.id} value={template.id}>
                  <div className="flex flex-col">
                    <span className="font-medium">{template.name}</span>
                    <span className="text-sm text-gray-500">{template.subject}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </CardContent>
    </Card>
  );
}

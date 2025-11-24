import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Loader2,
  History,
  Search,
  Filter,
  Eye,
  AlertCircle,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { EmailHistory as EmailHistoryType } from '@/types/email';
import { useNotifications } from '@/hooks/useNotifications';

interface EmailHistoryProps {
  history: EmailHistoryType[];
  loading: boolean;
  error: string | null;
  loadHistory: (filters?: any) => Promise<void>;
  getEmailDetails: (id: string) => Promise<EmailHistoryType>;
}

export function EmailHistory({
  history,
  loading,
  error,
  loadHistory,
  getEmailDetails,
}: EmailHistoryProps) {
  const { success, error: showError, warning, info } = useNotifications();

  const [selectedEmail, setSelectedEmail] = useState<EmailHistoryType | null>(null);
  const [filters, setFilters] = useState({
    status: '',
    template_id: '',
    date_from: '',
    date_to: '',
    recipient: '',
    sent_by: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  // Removido o useEffect que causava o loop
  // O histórico já é carregado pelo useEmailContext quando o componente é montado

  const handleFilterChange = (field: string, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleApplyFilters = async () => {
    try {
      info('Aplicando filtros...');
      await loadHistory(filters);
      success('Filtros aplicados com sucesso!');
    } catch (err) {
      console.error('Erro ao aplicar filtros:', err);
      showError('Erro ao aplicar filtros');
    }
  };

  const handleClearFilters = async () => {
    setFilters({
      status: '',
      template_id: '',
      date_from: '',
      date_to: '',
      recipient: '',
      sent_by: '',
    });
    try {
      info('Limpando filtros...');
      await loadHistory();
      success('Filtros limpos com sucesso!');
    } catch (err) {
      console.error('Erro ao limpar filtros:', err);
      showError('Erro ao limpar filtros');
    }
  };

  const handleViewDetails = async (emailId: string) => {
    try {
      info('Carregando detalhes do email...');
      const emailDetails = await getEmailDetails(emailId);
      setSelectedEmail(emailDetails);
      success('Detalhes carregados com sucesso!');
    } catch (err) {
      console.error('Erro ao carregar detalhes:', err);
      showError('Erro ao carregar detalhes do email');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
        return <Loader2 className="h-4 w-4 text-yellow-500 animate-spin" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <Badge variant="default">Enviado</Badge>;
      case 'failed':
        return <Badge variant="destructive">Falhou</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pendente</Badge>;
      default:
        return <Badge variant="outline">Desconhecido</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR');
  };

  return (
    <div className="w-full space-y-6">
      {/* Filtros */}
      <Card className="w-full">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <History className="h-5 w-5" />
                <span>Histórico de Emails</span>
              </CardTitle>
              <CardDescription>Visualize todos os emails enviados pelo sistema</CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2"
            >
              <Filter className="h-4 w-4" />
              <span>Filtros</span>
            </Button>
          </div>
        </CardHeader>

        {showFilters && (
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Status */}
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={filters.status}
                  onValueChange={value => handleFilterChange('status', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todos os status" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="">Todos</SelectItem>
                    <SelectItem value="sent">Enviado</SelectItem>
                    <SelectItem value="failed">Falhou</SelectItem>
                    <SelectItem value="pending">Pendente</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Data de início */}
              <div className="space-y-2">
                <Label>Data de Início</Label>
                <Input
                  type="date"
                  value={filters.date_from}
                  onChange={e => handleFilterChange('date_from', e.target.value)}
                />
              </div>

              {/* Data de fim */}
              <div className="space-y-2">
                <Label>Data de Fim</Label>
                <Input
                  type="date"
                  value={filters.date_to}
                  onChange={e => handleFilterChange('date_to', e.target.value)}
                />
              </div>

              {/* Destinatário */}
              <div className="space-y-2">
                <Label>Destinatário</Label>
                <Input
                  placeholder="Filtrar por email"
                  value={filters.recipient}
                  onChange={e => handleFilterChange('recipient', e.target.value)}
                />
              </div>

              {/* Enviado por */}
              <div className="space-y-2">
                <Label>Enviado por</Label>
                <Input
                  placeholder="Filtrar por usuário"
                  value={filters.sent_by}
                  onChange={e => handleFilterChange('sent_by', e.target.value)}
                />
              </div>

              {/* Botões */}
              <div className="flex items-end space-x-2">
                <Button onClick={handleApplyFilters} className="flex items-center space-x-2">
                  <Search className="h-4 w-4" />
                  <span>Aplicar</span>
                </Button>
                <Button variant="outline" onClick={handleClearFilters}>
                  Limpar
                </Button>
              </div>
            </div>
          </CardContent>
        )}
      </Card>

      {/* Lista de Histórico */}
      <Card className="w-full">
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Carregando histórico...</span>
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <History className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>Nenhum email encontrado no histórico</p>
            </div>
          ) : (
            <div className="divide-y">
              {history.map(email => (
                <div key={email.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        {getStatusIcon(email.status)}
                        <h3 className="font-medium">{email.subject}</h3>
                        {getStatusBadge(email.status)}
                        {email.template_name && (
                          <Badge variant="outline">{email.template_name}</Badge>
                        )}
                      </div>

                      <div className="text-sm text-gray-600 space-y-1">
                        <p>
                          <strong>Para:</strong>{' '}
                          {Array.isArray(email.recipients)
                            ? email.recipients.map(r => r.email).join(', ')
                            : typeof email.recipients === 'string'
                              ? email.recipients
                              : 'N/A'}
                        </p>
                        <p>
                          <strong>Enviado por:</strong> {email.sent_by_name} ({email.sent_by_email})
                        </p>
                        <p>
                          <strong>Data:</strong> {formatDate(email.sent_at)}
                        </p>
                      </div>

                      {email.error_message && (
                        <p className="text-sm text-red-600 mt-2">
                          <strong>Erro:</strong> {email.error_message}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewDetails(email.id)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Detalhes */}
      {selectedEmail && (
        <Card>
          <CardHeader>
            <CardTitle>Detalhes do Email</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <strong>Assunto:</strong> {selectedEmail.subject}
              </div>

              <div>
                <strong>Destinatários:</strong>
                <div className="mt-1">
                  {Array.isArray(selectedEmail.recipients) ? (
                    selectedEmail.recipients.map((recipient, index) => (
                      <div key={index} className="text-sm">
                        {recipient.name
                          ? `${recipient.name} (${recipient.email})`
                          : recipient.email}
                      </div>
                    ))
                  ) : typeof selectedEmail.recipients === 'string' ? (
                    <div className="text-sm">{selectedEmail.recipients}</div>
                  ) : (
                    <div className="text-sm text-gray-500">N/A</div>
                  )}
                </div>
              </div>

              <div>
                <strong>Enviado por:</strong> {selectedEmail.sent_by_name} (
                {selectedEmail.sent_by_email})
              </div>

              <div>
                <strong>Data:</strong> {formatDate(selectedEmail.sent_at)}
              </div>

              <div>
                <strong>Status:</strong> {getStatusBadge(selectedEmail.status)}
              </div>

              {selectedEmail.template_name && (
                <div>
                  <strong>Template:</strong> {selectedEmail.template_name}
                </div>
              )}

              <Separator />

              <div>
                <strong>Conteúdo:</strong>
                <div className="mt-2 p-3 bg-gray-50 rounded">{selectedEmail.body}</div>
              </div>

              {selectedEmail.html_content && (
                <div>
                  <strong>Conteúdo HTML:</strong>
                  <div
                    className="mt-2 p-3 bg-gray-50 rounded"
                    dangerouslySetInnerHTML={{ __html: selectedEmail.html_content }}
                  />
                </div>
              )}

              {selectedEmail.error_message && (
                <div>
                  <strong>Erro:</strong>
                  <div className="mt-2 p-3 bg-red-50 text-red-700 rounded">
                    {selectedEmail.error_message}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setSelectedEmail(null)}>
                  Fechar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Alert de erro */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}

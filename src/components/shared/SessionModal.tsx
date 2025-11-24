import React, { useState, useEffect } from 'react';
import {
  Session,
  CreateSessionData,
  UpdateSessionData,
  SESSION_TYPE_LABELS,
  SESSION_STATUS_LABELS,
} from '../../types/session';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '../ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Switch } from '../ui/switch';
import { Calendar, Clock, MapPin, Video, FileText, AlertCircle } from 'lucide-react';

interface SessionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session?: Session | null;
  conflictId: string;
  onSubmit: (data: CreateSessionData | UpdateSessionData) => Promise<void>;
  loading?: boolean;
}

export const SessionModal: React.FC<SessionModalProps> = ({
  open,
  onOpenChange,
  session,
  conflictId,
  onSubmit,
  loading = false,
}) => {
  const isEditing = !!session;
  const [isVirtual, setIsVirtual] = useState(false);
  const [formData, setFormData] = useState<CreateSessionData>({
    conflict_id: conflictId,
    session_type: 'PRE_MEDIATION',
    session_status: 'SCHEDULED',
    scheduled_at: '',
    location: '',
    description: '',
    agenda: '',
  });

  // Preencher dados quando editar
  useEffect(() => {
    if (session) {
      setFormData({
        conflict_id: session.conflict_id,
        session_type: session.session_type,
        session_status: session.session_status,
        scheduled_at: session.scheduled_at.slice(0, 16), // Formato para input datetime-local
        started_at: session.started_at?.slice(0, 16),
        ended_at: session.ended_at?.slice(0, 16),
        location: session.location || '',
        meeting_url: session.meeting_url || '',
        meeting_id: session.meeting_id || '',
        meeting_password: session.meeting_password || '',
        description: session.description || '',
        agenda: session.agenda || '',
        summary: session.summary || '',
        minutes: session.minutes || '',
        notes: session.notes || '',
      });
      setIsVirtual(!!(session.meeting_url || session.meeting_id));
    } else {
      // Reset para nova sessão
      setFormData({
        conflict_id: conflictId,
        session_type: 'PRE_MEDIATION',
        session_status: 'SCHEDULED',
        scheduled_at: '',
        location: '',
        description: '',
        agenda: '',
      });
      setIsVirtual(false);
    }
  }, [session, conflictId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Converter data para formato ISO
    const submitData = {
      ...formData,
      scheduled_at: new Date(formData.scheduled_at).toISOString(),
      started_at: formData.started_at ? new Date(formData.started_at).toISOString() : undefined,
      ended_at: formData.ended_at ? new Date(formData.ended_at).toISOString() : undefined,
    };

    await onSubmit(submitData);
    onOpenChange(false);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto scrollbar-gradient">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {isEditing ? 'Editar Sessão' : 'Nova Sessão'}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Edite os detalhes da sessão de mediação.'
              : 'Crie uma nova sessão de mediação para este conflito.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Tabs defaultValue="basic" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="basic">Básico</TabsTrigger>
              <TabsTrigger value="location">Local</TabsTrigger>
              <TabsTrigger value="content">Conteúdo</TabsTrigger>
              <TabsTrigger value="advanced">Avançado</TabsTrigger>
            </TabsList>

            {/* Aba Básico */}
            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="session_type">Tipo de Sessão</Label>
                  <Select
                    value={formData.session_type}
                    onValueChange={value => handleInputChange('session_type', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SESSION_TYPE_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session_status">Status</Label>
                  <Select
                    value={formData.session_status}
                    onValueChange={value => handleInputChange('session_status', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SESSION_STATUS_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="scheduled_at">Data e Hora</Label>
                  <Input
                    id="scheduled_at"
                    type="datetime-local"
                    value={formData.scheduled_at}
                    onChange={e => handleInputChange('scheduled_at', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Local</Label>
                  <Input
                    id="location"
                    placeholder="Ex: Sala de Mediação 1"
                    value={formData.location}
                    onChange={e => handleInputChange('location', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descrição</Label>
                <Textarea
                  id="description"
                  placeholder="Breve descrição da sessão..."
                  value={formData.description}
                  onChange={e => handleInputChange('description', e.target.value)}
                  rows={3}
                />
              </div>
            </TabsContent>

            {/* Aba Local */}
            <TabsContent value="location" className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch id="is-virtual" checked={isVirtual} onCheckedChange={setIsVirtual} />
                  <Label htmlFor="is-virtual">Sessão Virtual</Label>
                </div>

                {isVirtual && (
                  <div className="space-y-4 p-4 bg-blue-50 rounded-lg">
                    <div className="space-y-2">
                      <Label htmlFor="meeting_url">URL da Reunião</Label>
                      <Input
                        id="meeting_url"
                        placeholder="https://zoom.us/j/123456789"
                        value={formData.meeting_url}
                        onChange={e => handleInputChange('meeting_url', e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="meeting_id">ID da Reunião</Label>
                        <Input
                          id="meeting_id"
                          placeholder="123456789"
                          value={formData.meeting_id}
                          onChange={e => handleInputChange('meeting_id', e.target.value)}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="meeting_password">Senha</Label>
                        <Input
                          id="meeting_password"
                          placeholder="123456"
                          value={formData.meeting_password}
                          onChange={e => handleInputChange('meeting_password', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Aba Conteúdo */}
            <TabsContent value="content" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="agenda">Pauta da Sessão</Label>
                <Textarea
                  id="agenda"
                  placeholder="1. Abertura da sessão&#10;2. Apresentação das partes&#10;3. Mediação&#10;4. Encerramento"
                  value={formData.agenda}
                  onChange={e => handleInputChange('agenda', e.target.value)}
                  rows={6}
                />
              </div>

              {isEditing && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="summary">Resumo da Sessão</Label>
                    <Textarea
                      id="summary"
                      placeholder="Resumo do que foi discutido e acordado..."
                      value={formData.summary}
                      onChange={e => handleInputChange('summary', e.target.value)}
                      rows={4}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minutes">Ata da Sessão</Label>
                    <Textarea
                      id="minutes"
                      placeholder="Ata detalhada da sessão..."
                      value={formData.minutes}
                      onChange={e => handleInputChange('minutes', e.target.value)}
                      rows={6}
                    />
                  </div>
                </>
              )}
            </TabsContent>

            {/* Aba Avançado */}
            <TabsContent value="advanced" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="started_at">Data/Hora de Início</Label>
                  <Input
                    id="started_at"
                    type="datetime-local"
                    value={formData.started_at || ''}
                    onChange={e => handleInputChange('started_at', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ended_at">Data/Hora de Fim</Label>
                  <Input
                    id="ended_at"
                    type="datetime-local"
                    value={formData.ended_at || ''}
                    onChange={e => handleInputChange('ended_at', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Observações</Label>
                <Textarea
                  id="notes"
                  placeholder="Observações adicionais..."
                  value={formData.notes}
                  onChange={e => handleInputChange('notes', e.target.value)}
                  rows={4}
                />
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Salvando...' : isEditing ? 'Atualizar' : 'Criar'} Sessão
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

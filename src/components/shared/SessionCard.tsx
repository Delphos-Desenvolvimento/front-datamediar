import React from 'react';
import {
  Session,
  SESSION_STATUS_COLORS,
  SESSION_STATUS_LABELS,
  SESSION_TYPE_LABELS,
} from '../../types/session';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Calendar, Clock, MapPin, Video, FileText, Edit, Play, CheckCircle, X, AlertCircle } from 'lucide-react';
import { formatDate, formatTime } from '../../utils/date';


interface SessionCardProps {
  session: Session;
  onEdit?: (session: Session) => void;
  onStart?: (sessionId: string) => void;
  onComplete?: (sessionId: string) => void;
  onCancel?: (sessionId: string) => void;
  onDelete?: (sessionId: string) => void;
  showActions?: boolean;
}

export const SessionCard: React.FC<SessionCardProps> = ({
  session,
  onEdit,
  onStart,
  onComplete,
  onCancel,
  onDelete,
  showActions = true,
}) => {
  const isVirtual = session.meeting_url || session.meeting_id;
  const canStart = session.session_status === 'CONFIRMED';
  const canComplete = session.session_status === 'IN_PROGRESS';
  const canCancel = ['SCHEDULED', 'CONFIRMED'].includes(session.session_status);

  return (
    <Card className="w-full hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            {SESSION_TYPE_LABELS[session.session_type]}
          </CardTitle>
          <Badge className={SESSION_STATUS_COLORS[session.session_status]}>
            {SESSION_STATUS_LABELS[session.session_status]}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Data e Hora */}
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="h-4 w-4" />
          <span>{formatDate(session.scheduled_at)}</span>
          <Clock className="h-4 w-4 ml-2" />
          <span>{formatTime(session.scheduled_at)}</span>
        </div>

        {/* Local */}
        {session.location && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <MapPin className="h-4 w-4" />
            <span>{session.location}</span>
            {isVirtual && <Video className="h-4 w-4 text-blue-600" />}
          </div>
        )}

        {/* Informações da reunião virtual */}
        {isVirtual && (
          <div className="bg-blue-50 p-3 rounded-lg space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Video className="h-4 w-4 text-blue-600" />
              <span className="font-medium text-blue-800">Reunião Virtual</span>
            </div>
            {session.meeting_url && (
              <div className="text-sm">
                <span className="font-medium">URL: </span>
                <a
                  href={session.meeting_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {session.meeting_url}
                </a>
              </div>
            )}
            {session.meeting_id && (
              <div className="text-sm">
                <span className="font-medium">ID: </span>
                <span className="font-mono">{session.meeting_id}</span>
              </div>
            )}
            {session.meeting_password && (
              <div className="text-sm">
                <span className="font-medium">Senha: </span>
                <span className="font-mono">{session.meeting_password}</span>
              </div>
            )}
          </div>
        )}

        {/* Descrição */}
        {session.description && (
          <div className="text-sm">
            <span className="font-medium">Descrição: </span>
            <p className="text-gray-600 mt-1">{session.description}</p>
          </div>
        )}

        {/* Pauta */}
        {session.agenda && (
          <div className="text-sm">
            <span className="font-medium">Pauta: </span>
            <div className="text-gray-600 mt-1 whitespace-pre-line">{session.agenda}</div>
          </div>
        )}

        {/* Resumo (se concluída) */}
        {session.summary && session.session_status === 'COMPLETED' && (
          <div className="text-sm">
            <span className="font-medium">Resumo: </span>
            <p className="text-gray-600 mt-1">{session.summary}</p>
          </div>
        )}

        {/* Horários de início e fim */}
        {session.started_at && (
          <div className="text-sm text-gray-600">
            <span className="font-medium">Iniciada: </span>
            {formatDate(session.started_at)} às {formatTime(session.started_at)}
          </div>
        )}

        {session.ended_at && (
          <div className="text-sm text-gray-600">
            <span className="font-medium">Finalizada: </span>
            {formatDate(session.ended_at)} às {formatTime(session.ended_at)}
          </div>
        )}

        {/* Observações */}
        {session.notes && (
          <div className="text-sm">
            <span className="font-medium">Observações: </span>
            <p className="text-gray-600 mt-1">{session.notes}</p>
          </div>
        )}

        {/* Ações */}
        {showActions && (
          <div className="flex flex-wrap gap-2 pt-2 border-t">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(session)}
                className="flex items-center gap-1"
              >
                <Edit className="h-3 w-3" />
                Editar
              </Button>
            )}

            {canStart && onStart && (
              <Button
                variant="default"
                size="sm"
                onClick={() => onStart(session.id)}
                className="flex items-center gap-1 bg-green-600 hover:bg-green-700"
              >
                <Play className="h-3 w-3" />
                Iniciar
              </Button>
            )}

            {canComplete && onComplete && (
              <Button
                variant="default"
                size="sm"
                onClick={() => onComplete(session.id)}
                className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700"
              >
                <CheckCircle className="h-3 w-3" />
                Finalizar
              </Button>
            )}

            {canCancel && onCancel && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCancel(session.id)}
                className="flex items-center gap-1 text-orange-600 border-orange-600 hover:bg-orange-50"
              >
                <AlertCircle className="h-3 w-3" />
                Cancelar
              </Button>
            )}

            {onDelete && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDelete(session.id)}
                className="flex items-center gap-1 text-red-600 border-red-600 hover:bg-red-50"
              >
                <X className="h-3 w-3" />
                Excluir
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

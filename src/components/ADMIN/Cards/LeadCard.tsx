import { Calendar, FileText, Mail, Phone, User, BadgeCheck, Clock, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'react-hot-toast';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import axios from 'axios';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

const conflictTypeMap: Record<string, string> = {
  FAMILY: 'Família',
  DEBT: 'Dívida',
  CONDOMINIUM: 'Condomínio',
  CONSUMER: 'Consumidor',
  LABOR: 'Trabalhista',
  BUSINESS: 'Empresarial',
  CONTRACTUAL: 'Contratual',
  OTHER: 'Outro',
};

const resolutionTypeMap: Record<string, string> = {
  MEDIATION: 'Mediação',
  ARBITRATION: 'Arbitragem',
};

const statusMap: Record<string, string> = {
  PENDING: 'Pendente',
  RESOLVED: 'Resolvido',
  CANCELLED: 'Cancelado',
  IN_PROGRESS: 'Em andamento',
  DEFAULT: 'Outro',
};

interface LeadCardProps {
  claimant_name: string;
  created_at: string;
  status: string;
  conflict_type: string;
  resolution_type: string;
  description: string;
  respondent_name?: string;
  claimant_whatsapp: string;
  claimant_email: string;
  document_urls: string[];
  onView?: () => void;
  id: string;
}

const statusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  RESOLVED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  DEFAULT: 'bg-gray-100 text-gray-800',
};

export function StatCard({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  unit?: string;
}) {
  return (
    <div className="bg-white rounded-2xl shadow p-6 flex flex-col gap-2 min-w-[260px]">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-brand-gold">{icon}</span>
        <span className="font-semibold text-gray-700">{label}</span>
      </div>
      <div className="flex items-end gap-2">
        <span className="text-4xl font-extrabold text-gray-900">{value}</span>
        {unit && <span className="text-base text-gray-400 mb-1">{unit}</span>}
      </div>
    </div>
  );
}

export function LeadCard({
  claimant_name,
  created_at,
  status,
  conflict_type,
  resolution_type,
  description,
  respondent_name,
  claimant_whatsapp,
  claimant_email,
  document_urls,
  onView,
  id,
}: LeadCardProps) {
  // Função para exportar apenas este lead
  const exportThisLeadToExcel = () => {
    const data = [
      {
        Nome: claimant_name,
        Email: claimant_email,
        WhatsApp: claimant_whatsapp,
        Status: status,
        TipoConflito: conflict_type,
        TipoResolucao: resolution_type,
        Descricao: description,
        DataCriacao: created_at,
        OutraParte: respondent_name || '',
        Documentos: (document_urls || []).join(', '),
      },
    ];
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Lead');
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    saveAs(blob, `lead_${claimant_name.replace(/\s/g, '_')}.xlsx`);
  };

  const statusClass = statusColors[status] || statusColors.DEFAULT;
  const formattedDate = new Date(created_at).toLocaleDateString('pt-BR');
  const whatsappLink = `https://wa.me/${claimant_whatsapp.replace(/\D/g, '')}`;
  const [showDocsMenu, setShowDocsMenu] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const handleDocumentsClick = () => {
    if (document_urls.length === 1) {
      const url = document_urls[0];
      // Verificar se é base64
      if (url.startsWith('data:')) {
        // Para base64, criar link temporário para abrir em nova aba
        const link = document.createElement('a');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        // Para arquivos físicos, construir URL
        const apiBaseUrl = import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api';
        const baseUrl = apiBaseUrl.endsWith('/api') ? apiBaseUrl.slice(0, -4) : apiBaseUrl;
        const fileName = url.includes('/')
          ? url.split('/').pop()
          : url.split('\\').pop() || 'documento';
        const fullUrl = `${baseUrl}/uploads/documents/${fileName}`;
        window.open(fullUrl, '_blank');
      }
    } else if (document_urls.length > 1) {
      setShowDocsMenu(true);
    }
  };

  const handleRemove = async () => {
    setShowConfirmModal(false);
    setRemoving(true);
    try {
      const apiBaseUrl = import.meta.env.VITE_API_URL;
      await axios.delete(`${apiBaseUrl}/leads/${id}`);
      setRemoved(true);
      toast.success('Lead removido com sucesso!');
    } catch (err) {
      toast.error('Erro ao remover lead. Por favor, tente novamente.');
    } finally {
      setRemoving(false);
    }
  };

  if (removed) return null;

  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-100 flex flex-col gap-3 relative">
      {/* Modal de confirmação de remoção */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm flex flex-col items-center">
            <Trash2 className="w-10 h-10 text-red-500 mb-4" />
            <h2 className="text-xl font-bold mb-2 text-gray-800">Remover Lead</h2>
            <p className="text-gray-600 mb-6 text-center">
              Tem certeza que deseja remover este lead? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-4 w-full justify-center">
              <button
                className="px-4 py-2 rounded bg-gray-200 text-gray-700 font-semibold hover:bg-gray-300"
                onClick={() => setShowConfirmModal(false)}
                disabled={removing}
              >
                Cancelar
              </button>
              <button
                className="px-4 py-2 rounded bg-red-500 text-white font-semibold hover:bg-red-600"
                onClick={handleRemove}
                disabled={removing}
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <User className="w-5 h-5 text-brand-gold" />
          <span className="font-semibold text-gray-800">{claimant_name}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Calendar className="w-4 h-4" />
          <span>{formattedDate}</span>
        </div>
        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${statusClass}`}>
          {statusMap[status] || status}
        </span>
      </div>
      {/* Conteúdo principal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-brand-gold" />
          <span className="text-sm text-gray-700">
            {conflictTypeMap[conflict_type] || conflict_type}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-brand-gold" />
          <span className="text-sm text-gray-700">
            {resolutionTypeMap[resolution_type] || resolution_type}
          </span>
        </div>
        <div className="col-span-2 text-gray-600 text-sm italic">
          {description.length > 100 ? description.substring(0, 100) + '...' : description}
        </div>
        {respondent_name && (
          <div className="col-span-2 flex items-center gap-2">
            <User className="w-4 h-4 text-brand-gold" />
            <span className="text-sm text-gray-700">Outra parte: {respondent_name}</span>
          </div>
        )}
      </div>
      {/* Rodapé / Ações */}
      <div className="flex flex-wrap items-center gap-4 mt-2 border-t pt-3">
        <a
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-green-600 hover:underline text-sm"
        >
          <Phone className="w-4 h-4" /> {claimant_whatsapp}
        </a>
        <a
          href={`mailto:${claimant_email}`}
          className="flex items-center gap-1 text-blue-600 hover:underline text-sm"
        >
          <Mail className="w-4 h-4" /> {claimant_email}
        </a>
        <button
          type="button"
          onClick={handleDocumentsClick}
          className="flex items-center gap-1 text-gray-500 text-sm hover:underline focus:outline-none"
        >
          <FileText className="w-4 h-4" /> {document_urls.length} documento(s)
        </button>
        {showDocsMenu && document_urls.length > 1 && (
          <div className="absolute bg-white shadow rounded p-2 z-50 mt-2 min-w-[200px]">
            <div className="font-bold mb-2">Documentos:</div>
            {document_urls.map((doc, idx) => {
              const handleDocumentClick = () => {
                // Verificar se é base64
                if (doc.startsWith('data:')) {
                  // Para base64, criar link temporário para abrir em nova aba
                  const link = document.createElement('a');
                  link.href = doc;
                  link.target = '_blank';
                  link.rel = 'noopener noreferrer';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                } else {
                  // Para arquivos físicos, construir URL
                  const apiBaseUrl =
                    import.meta.env.VITE_API_URL || 'https://datamediar.com.br/api';
                  const baseUrl = apiBaseUrl.endsWith('/api')
                    ? apiBaseUrl.slice(0, -4)
                    : apiBaseUrl;
                  const fileName = doc.includes('/')
                    ? doc.split('/').pop()
                    : doc.split('\\').pop() || `documento-${idx + 1}`;
                  const fullUrl = `${baseUrl}/uploads/documents/${fileName}`;
                  window.open(fullUrl, '_blank');
                }
              };

              return (
                <div
                  key={doc}
                  className="cursor-pointer hover:underline text-blue-600 mb-1"
                  onClick={handleDocumentClick}
                >
                  Documento {idx + 1}
                </div>
              );
            })}
            <button
              className="mt-2 text-xs text-gray-500 hover:underline"
              onClick={() => setShowDocsMenu(false)}
            >
              Fechar
            </button>
          </div>
        )}
        <button
          onClick={onView}
          className="ml-auto bg-brand-gold text-white px-4 py-1 rounded-lg font-semibold text-sm hover:bg-yellow-700 transition"
        >
          Visualizar
        </button>
        <button
          onClick={exportThisLeadToExcel}
          className="bg-green-600 text-white px-4 py-1 rounded-lg font-semibold text-sm hover:bg-green-700 transition"
          style={{ marginLeft: 8 }}
        >
          Exportar este Lead
        </button>
        {/* Ícone de remover após o botão Visualizar */}
        <button
          className="text-red-500 hover:text-red-700 focus:outline-none"
          onClick={() => setShowConfirmModal(true)}
          disabled={removing}
          title="Remover lead"
        >
          <Trash2 className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

export function ConflictTypePieChart({ leads }) {
  const conflictTypeMap = {
    FAMILY: 'Família',
    DEBT: 'Dívida',
    CONDOMINIUM: 'Condomínio',
    CONSUMER: 'Consumidor',
    LABOR: 'Trabalhista',
    BUSINESS: 'Empresarial',
    CONTRACTUAL: 'Contratual',
    OTHER: 'Outro',
  };
  const conflictTypeCount = leads.reduce(
    (acc, lead) => {
      const type = conflictTypeMap[lead.conflict_type] || 'Outro';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );
  const chartData = Object.entries(conflictTypeCount).map(([name, value]) => ({ name, value }));
  const COLORS = ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#6b7280', '#d1d5db'];

  return (
    <div className="bg-white rounded-xl shadow p-5 border border-gray-100">
      <h2 className="text-lg font-bold mb-4">Tipos de Conflito</h2>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={70}
            fill="#8884d8"
            label
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

// Botão global de exportação para Excel
export function ExportLeadsButton({ leads }) {
  const exportToExcel = () => {
    const data = leads.map(lead => ({
      Nome: lead.claimant_name,
      Email: lead.claimant_email,
      WhatsApp: lead.claimant_whatsapp,
      Status: lead.status,
      TipoConflito: lead.conflict_type,
      TipoResolucao: lead.resolution_type,
      Descricao: lead.description,
      DataCriacao: lead.created_at,
      OutraParte: lead.respondent_name || '',
      Documentos: (lead.document_urls || []).join(', '),
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Leads');
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/octet-stream' });
    saveAs(blob, 'leads.xlsx');
  };
  return (
    <button
      onClick={exportToExcel}
      className="mb-6 px-4 py-2 bg-brand-gold text-brand-black font-semibold rounded hover:bg-brand-gold/90 transition"
    >
      Exportar para Excel
    </button>
  );
}

export function LeadCardsList({ leads }) {
  return (
    <div>
      <ExportLeadsButton leads={leads} />
      <ConflictTypePieChart leads={leads} />
      <div className="grid gap-6 mt-6">
        {leads.map(lead => (
          <LeadCard key={lead.id} {...lead} />
        ))}
      </div>
    </div>
  );
}

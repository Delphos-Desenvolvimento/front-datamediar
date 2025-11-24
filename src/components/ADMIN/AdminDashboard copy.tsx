import { useState, useEffect } from 'react';
import {
  Users,
  FileText,
  Gavel,
  DollarSign,
  Paperclip,
  Clock,
  TrendingUp,
  PieChart,
  BarChart3,
  Star,
  Smile,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ConflictTypePieChart } from '@/components/ADMIN/Cards/LeadCard';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

// Dados mockados para exemplo visual
const mock = {
  totalCases: 1280,
  leadsMonth: 92,
  activeMediators: 14,
  estimatedRevenue: 14200,
  totalDocuments: 312,
  casesByStatus: [
    { label: 'Em andamento', value: 32 },
    { label: 'Finalizados', value: 1100 },
    { label: 'Cancelados', value: 48 },
    { label: 'Aguardando aceite', value: 100 },
  ],
  resolutionType: [
    { label: 'Mediação', value: 65 },
    { label: 'Arbitragem', value: 35 },
  ],
  avgResolutionTime: 27,
  avgAcceptTime: 3,
  leadConversion: 41,
  userSatisfaction: 4.7,
  conflictDistribution: [
    { label: 'Família', value: 40 },
    { label: 'Condomínio', value: 20 },
    { label: 'Consumidor', value: 15 },
    { label: 'Trabalhista', value: 10 },
    { label: 'Empresarial', value: 8 },
    { label: 'Outro', value: 7 },
  ],
  leadsTrend: [12, 18, 22, 30, 25, 40, 35, 50, 45, 60, 70, 92],
};

interface Lead {
  id: string;
  status: 'PENDING' | 'CONFIRMED' | 'DISCARDED';
  document_urls: string[];
  // Add other lead properties as needed
}

export default function AdminDashboard() {
  const [selectedMonth, setSelectedMonth] = useState('2024-06');
  const [leads, setLeads] = useState<Lead[]>([]);
  const navigate = useNavigate();
  const [showDocsMenu, setShowDocsMenu] = useState(false);

  useEffect(() => {
    async function fetchLeads() {
      try {
        const apiBaseUrl = import.meta.env.VITE_API_URL;
        const response = await axios.get(`${apiBaseUrl}/leads`);
        setLeads(Array.isArray(response.data) ? response.data : []);
      } catch (err) {
        setLeads([]);
      }
    }
    fetchLeads();
  }, []);

  const getLeadStatusCount = (status: string) => {
    return leads.filter(lead => lead.status === status).length;
  };

  const leadStatusDistribution = [
    {
      label: 'Pendentes',
      value: getLeadStatusCount('PENDING'),
      icon: <AlertCircle className="w-5 h-5 text-yellow-500" />,
    },
    {
      label: 'Confirmados',
      value: getLeadStatusCount('CONFIRMED'),
      icon: <CheckCircle2 className="w-5 h-5 text-green-500" />,
    },
    {
      label: 'Descartados',
      value: getLeadStatusCount('DISCARDED'),
      icon: <XCircle className="w-5 h-5 text-red-500" />,
    },
  ];

  // Pega todos os documentos dos leads
  const allDocuments = leads.flatMap(lead => lead.document_urls || []);

  const handleDocumentsClick = () => {
    if (allDocuments.length === 1) {
      window.open(allDocuments[0], '_blank');
    } else if (allDocuments.length > 1) {
      setShowDocsMenu(true);
    }
  };

  // Gerar dados do gráfico de tipos de conflito
  const conflictTypeMap = {
    FAMILY: 'Família',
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
    <div className="p-6 space-y-8">
      <button
        onClick={exportToExcel}
        className="mb-4 px-4 py-2 bg-brand-gold text-brand-black font-semibold rounded hover:bg-brand-gold/90 transition"
      >
        Exportar para Excel
      </button>
      {/* Cards principais compactos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<Gavel className="text-brand-gold" />}
          label="Total de Casos"
          value={mock.totalCases}
          className="min-w-[120px] p-3"
        />
        <button
          className="w-full text-left"
          onClick={() => navigate('/admin/leads', { state: { leads } })}
          style={{ background: 'none', border: 'none', padding: 0 }}
        >
          <div className="bg-white rounded-xl shadow flex flex-col gap-2 p-3 border border-gray-100 min-w-[120px]">
            <div className="flex items-center gap-4">
              <div className="bg-brand-gold/10 rounded-full p-2 flex items-center justify-center">
                <FileText className="text-brand-gold" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-gray-800">{leads.length}</div>
                <div className="text-base text-gray-500 font-semibold mt-1">Leads no mês</div>
                <div className="mt-2 space-y-1">
                  {leadStatusDistribution.map(status => (
                    <div
                      key={status.label}
                      className="flex items-center gap-2 text-sm text-gray-600"
                    >
                      {status.icon}
                      <span className="font-semibold">{status.label}:</span>
                      <span className="font-bold text-base text-gray-800">{status.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </button>
        <StatCard
          icon={<Users className="text-brand-gold" />}
          label="Mediadores Ativos"
          value={mock.activeMediators}
          className="min-w-[120px] p-3"
        />
        <StatCard
          icon={<DollarSign className="text-brand-gold" />}
          label="Faturamento Estimado"
          value={
            <div>
              <div className="text-2xl font-extrabold text-gray-800">
                {formatCurrency(mock.estimatedRevenue)}
              </div>
              <div className="text-base text-gray-500 font-semibold mt-1">Faturamento Estimado</div>
            </div>
          }
          className="min-w-[120px] p-3"
        />
        <div style={{ position: 'relative' }}>
          <button
            className="w-full text-left"
            onClick={handleDocumentsClick}
            style={{ background: 'none', border: 'none', padding: 0 }}
          >
            <StatCard
              icon={<Paperclip className="text-brand-gold" />}
              label="Documentos Anexados"
              value={allDocuments.length}
              className="min-w-[120px] p-3"
            />
          </button>
          {showDocsMenu && allDocuments.length > 1 && (
            <div className="absolute bg-white shadow rounded p-2 z-50 mt-2 min-w-[200px]">
              <div className="font-bold mb-2">Documentos:</div>
              {allDocuments.map((doc, idx) => (
                <div
                  key={doc}
                  className="cursor-pointer hover:underline text-blue-600 mb-1"
                  onClick={() => window.open(doc, '_blank')}
                >
                  Documento {idx + 1}
                </div>
              ))}
              <button
                className="mt-2 text-xs text-gray-500 hover:underline"
                onClick={() => setShowDocsMenu(false)}
              >
                Fechar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Gráfico lateral de tipos de conflito */}
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="flex-1">
          {/* Cards e gráficos secundários */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Coluna 1: Status dos Leads e Casos por status */}
            <div className="space-y-6">
              <Card>
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">Status dos Leads</span>
                </div>
                <div className="space-y-3">
                  {leadStatusDistribution.map(status => (
                    <div key={status.label} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {status.icon}
                        <span className="text-sm text-gray-600">{status.label}</span>
                      </div>
                      <span className="font-bold text-gray-800">{status.value}</span>
                    </div>
                  ))}
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">Casos por Status</span>
                </div>
                <div className="space-y-2">
                  {mock.casesByStatus.map(s => (
                    <div key={s.label} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">{s.label}</span>
                      <span className="font-bold text-gray-800">{s.value}</span>
                    </div>
                  ))}
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-2 mb-2">
                  <PieChart className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">Tipo de Resolução</span>
                </div>
                <div className="flex items-center gap-4">
                  {mock.resolutionType.map(t => (
                    <div key={t.label} className="flex flex-col items-center">
                      <span className="text-lg font-bold text-gray-800">{t.value}%</span>
                      <span className="text-xs text-gray-600">{t.label}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
            {/* Coluna 2: Gráficos e métricas */}
            <div className="space-y-6">
              <Card>
                <div className="flex items-center gap-2 mb-2">
                  <BarChart3 className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">
                    Distribuição por Tipo de Conflito
                  </span>
                </div>
                <MiniBarChart
                  data={mock.conflictDistribution.map(c => c.value)}
                  labels={mock.conflictDistribution.map(c => c.label)}
                />
              </Card>
            </div>
            {/* Coluna 3: Métricas detalhadas */}
            <div className="space-y-6">
              <Card>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">Tempo Médio de Resolução</span>
                </div>
                <div className="text-3xl font-bold text-gray-800">
                  {mock.avgResolutionTime}{' '}
                  <span className="text-base font-normal text-gray-500">dias</span>
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">Tempo Médio de Aceite</span>
                </div>
                <div className="text-3xl font-bold text-gray-800">
                  {mock.avgAcceptTime}{' '}
                  <span className="text-base font-normal text-gray-500">dias</span>
                </div>
              </Card>
              <Card>
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">Taxa de Conversão de Leads</span>
                </div>
                <div className="text-3xl font-bold text-gray-800">{mock.leadConversion}%</div>
              </Card>
              <Card>
                <div className="flex items-center gap-2 mb-2">
                  <Smile className="w-5 h-5 text-brand-gold" />
                  <span className="font-semibold text-gray-700">Satisfação do Usuário</span>
                </div>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(i => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${i <= Math.round(mock.userSatisfaction) ? 'text-yellow-400' : 'text-gray-300'}`}
                      fill={i <= Math.round(mock.userSatisfaction) ? '#facc15' : 'none'}
                    />
                  ))}
                  <span className="ml-2 text-lg font-bold text-gray-800">
                    {mock.userSatisfaction.toFixed(1)}
                  </span>
                </div>
              </Card>
            </div>
          </div>
        </div>
        <div className="w-full lg:w-1/3">
          <ConflictTypePieChart leads={leads} />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  className,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-xl shadow flex items-center gap-4 p-5 border border-gray-100 ${className || ''}`}
    >
      <div className="bg-brand-gold/10 rounded-full p-3 flex items-center justify-center">
        {icon}
      </div>
      <div>
        <div className="text-4xl font-extrabold text-gray-800">
          {typeof value === 'number' ? value : null}
        </div>
        {typeof value !== 'number' ? value : null}
        <div className="text-lg text-gray-500 font-semibold mt-1">{label}</div>
      </div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-white rounded-xl shadow p-5 border border-gray-100">{children}</div>;
}

function formatCurrency(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// MiniBarChart: gráfico de barras simples (mock visual, sem lib externa)
function MiniBarChart({ data, labels }: { data: number[]; labels?: string[] }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-16 w-full">
      {data.map((v, i) => (
        <div key={i} className="flex flex-col items-center w-full">
          <div
            className="bg-brand-gold rounded-t-md"
            style={{ height: `${(v / max) * 100}%`, minHeight: 4, width: 12 }}
            title={labels ? `${labels[i]}: ${v}` : String(v)}
          />
          {labels && (
            <span className="text-[10px] text-gray-400 mt-1 truncate w-10 text-center">
              {labels[i]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

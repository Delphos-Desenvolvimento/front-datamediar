import React, { useState } from 'react';
import api from '@/services/api';
import { QrCode, CreditCard, CheckCircle, Copy, Clock, X, Loader2 } from 'lucide-react';
import { AxiosError } from 'axios';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  arSelected: boolean;
}

type PixResponse = {
  IsSuccess: boolean;
  Item?: {
    id: string;
    status: string;
    valor: string;
    valor_original: string;
    tipo: string;
    gateway: string;
    devolvido: boolean;
    estornado: boolean;
    capturado: boolean;
    data: string;
    pix?: {
      data_validade: string;
      link_qr_code: string;
      chave: string;
    };
  };
};

type CreditResponse = {
  IsSuccess: boolean;
  Item?: any;
  message?: string;
};

function isAxiosError(error: unknown): error is AxiosError<{ message?: string }> {
  return typeof error === 'object' && error !== null && 'isAxiosError' in error;
}

export function PaymentModal({ open, onClose, onPaymentSuccess, arSelected }: PaymentModalProps) {
  const [method, setMethod] = useState<'pix' | 'credit' | null>(null);
  const [loading, setLoading] = useState(false);
  const [pixResponse, setPixResponse] = useState<PixResponse | null>(null);
  const [creditResponse, setCreditResponse] = useState<CreditResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [card, setCard] = useState({
    numero: '',
    nome: '',
    mes: '',
    ano: '',
    cvv: '',
    qnt_parcelas: 1,
  });

  if (!open) return null;

  const total = 99.9 + (arSelected ? 19.9 : 0);

  const handlePixPayment = async () => {
    setLoading(true);
    setError(null);
    setPixResponse(null);
    setCreditResponse(null);
    setCopied(false);
    try {
      const response = await api.post<PixResponse>('/gbank/pix', {
        descricao: arSelected ? 'Taxa de Ingresso + AR (Aviso de Recebimento)' : 'Taxa de Ingresso',
        valor: total,
      });
      setPixResponse(response.data);
    } catch (err: unknown) {
      setError(
        isAxiosError(err)
          ? err.response?.data?.message || 'Erro ao criar transação PIX'
          : 'Erro ao criar transação PIX',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreditPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPixResponse(null);
    setCreditResponse(null);
    try {
      const response = await api.post<CreditResponse>('/gbank/credito', {
        descricao: arSelected ? 'Taxa de Ingresso + AR (Aviso de Recebimento)' : 'Taxa de Ingresso',
        descricao_fatura: 'DataMediar',
        capturar: true,
        valor: total,
        qnt_parcelas: card.qnt_parcelas,
        cartao: {
          numero: card.numero.replace(/\D/g, ''),
          nome: card.nome,
          mes: card.mes,
          ano: card.ano,
          cvv: card.cvv,
        },
      });
      setCreditResponse(response.data);
    } catch (err: unknown) {
      setError(
        isAxiosError(err)
          ? err.response?.data?.message || 'Erro ao criar transação'
          : 'Erro ao criar transação',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDateTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };

  const handlePaymentSuccess = () => {
    onPaymentSuccess();
  };

  const handleClose = () => {
    onClose();
  };

  const renderCreditForm = () => (
    <form onSubmit={handleCreditPayment} className="space-y-4">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700">Número do cartão</label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={19}
          placeholder="0000 0000 0000 0000"
          className="input input-bordered w-full px-3 py-2 rounded border border-gray-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-200"
          value={card.numero}
          onChange={e =>
            setCard({
              ...card,
              numero: e.target.value
                .replace(/[^0-9 ]/g, '')
                .replace(/(\d{4})/g, '$1 ')
                .trim(),
            })
          }
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700">Nome do titular</label>
        <input
          type="text"
          placeholder="Como está no cartão"
          className="input input-bordered w-full px-3 py-2 rounded border border-gray-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-200 uppercase"
          value={card.nome}
          onChange={e => setCard({ ...card, nome: e.target.value.toUpperCase() })}
          required
        />
      </div>
      <div className="flex gap-2">
        <div className="flex-1 flex flex-col gap-2">
          <label className="text-sm font-medium text-gray-700">Mês</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={2}
            placeholder="MM"
            className="input input-bordered w-full px-3 py-2 rounded border border-gray-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-200"
            value={card.mes}
            onChange={e => setCard({ ...card, mes: e.target.value.replace(/\D/g, '').slice(0, 2) })}
            required
          />
        </div>
        <div className="flex-1 flex flex-col gap-2">
          <label className="text-sm font-medium text-gray-700">Ano</label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            placeholder="AAAA"
            className="input input-bordered w-full px-3 py-2 rounded border border-gray-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-200"
            value={card.ano}
            onChange={e => setCard({ ...card, ano: e.target.value.replace(/\D/g, '').slice(0, 4) })}
            required
          />
        </div>
        <div className="flex-1 flex flex-col gap-2">
          <label className="text-sm font-medium text-gray-700">CVV</label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            placeholder="CVV"
            className="input input-bordered w-full px-3 py-2 rounded border border-gray-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-200"
            value={card.cvv}
            onChange={e => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })}
            required
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium text-gray-700">Parcelas</label>
        <select
          className="input input-bordered w-full px-3 py-2 rounded border border-gray-300 focus:border-blue-600 focus:ring-1 focus:ring-blue-200"
          value={card.qnt_parcelas}
          onChange={e => setCard({ ...card, qnt_parcelas: Number(e.target.value) })}
        >
          {[...Array(12)].map((_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}x
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-center text-red-500 mb-2">{error}</p>}
      <button
        type="submit"
        className="w-full py-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold shadow transition disabled:opacity-50 flex items-center justify-center gap-2"
        disabled={loading}
      >
        {loading && <Loader2 className="animate-spin w-5 h-5" />} Pagar agora
      </button>
    </form>
  );

  const renderCreditResult = () => (
    <div className="space-y-4 text-center">
      {creditResponse?.IsSuccess ? (
        <>
          <CheckCircle className="w-12 h-12 mx-auto text-green-600" />
          <div className="text-lg font-semibold text-green-700">Pagamento aprovado!</div>
          <div className="text-gray-700">Sua transação foi realizada com sucesso.</div>
        </>
      ) : (
        <>
          <div className="text-lg font-semibold text-red-600">Pagamento não aprovado</div>
          <div className="text-gray-700">
            {creditResponse?.message || 'Tente novamente ou utilize outro cartão.'}
          </div>
        </>
      )}
      <div className="flex gap-2 mt-4">
        <button
          onClick={() => setCreditResponse(null)}
          className="flex-1 py-3 rounded-full border border-blue-600 text-blue-600 font-bold shadow transition hover:bg-blue-50"
        >
          Voltar
        </button>
        <button
          onClick={handlePaymentSuccess}
          className="flex-1 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold shadow transition"
        >
          Fechar
        </button>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8 max-w-md w-full mx-4 relative overflow-y-auto max-h-[90vh]">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="w-6 h-6" />
        </button>

        <h2 className="text-2xl font-bold text-center mb-6 text-gray-900">Pagamento</h2>

        {pixResponse && pixResponse.IsSuccess && pixResponse.Item?.pix ? (
          <div className="space-y-4 text-center">
            <p className="flex items-center justify-center gap-2 font-semibold text-lg text-blue-600">
              <QrCode className="w-6 h-6" /> PIX Gerado
            </p>
            <img
              src={pixResponse.Item.pix.link_qr_code}
              alt="QR Code PIX"
              className="mx-auto w-40 h-40 rounded border bg-white shadow"
            />
            <p className="text-gray-700 text-sm">Escaneie ou copie a chave abaixo:</p>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={pixResponse.Item.pix.chave}
                className="flex-1 px-2 py-1 text-sm border rounded bg-gray-50 text-gray-700 select-all"
              />
              <button
                onClick={() => handleCopy(pixResponse.Item.pix.chave)}
                className={`p-2 rounded transition ${copied ? 'bg-green-100' : 'hover:bg-gray-200'}`}
              >
                {copied ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <Copy className="w-5 h-5 text-gray-600" />
                )}
              </button>
            </div>
            <div className="flex justify-between text-sm text-gray-700">
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" /> Válido até:{' '}
                <strong>{formatDateTime(pixResponse.Item.pix.data_validade)}</strong>
              </span>
              <span className="text-blue-600 font-bold text-lg">R$ {pixResponse.Item.valor}</span>
            </div>
            <p className="text-yellow-700 text-xs">
              <strong>Status:</strong>{' '}
              {pixResponse.Item.status === 'pagamento_pendente'
                ? 'Aguardando pagamento'
                : pixResponse.Item.status}
            </p>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setPixResponse(null)}
                className="flex-1 py-3 rounded-full border border-blue-600 text-blue-600 font-bold shadow transition hover:bg-blue-50"
              >
                Voltar
              </button>
              <button
                onClick={handlePaymentSuccess}
                className="flex-1 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold shadow transition"
              >
                Fechar
              </button>
            </div>
          </div>
        ) : creditResponse?.IsSuccess ? (
          <div className="space-y-4 text-center">
            <CheckCircle className="w-12 h-12 mx-auto text-green-600" />
            <div className="text-lg font-semibold text-green-700">Pagamento aprovado!</div>
            <div className="text-gray-700">Sua transação foi realizada com sucesso.</div>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setCreditResponse(null)}
                className="flex-1 py-3 rounded-full border border-blue-600 text-blue-600 font-bold shadow transition hover:bg-blue-50"
              >
                Voltar
              </button>
              <button
                onClick={handlePaymentSuccess}
                className="flex-1 py-3 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold shadow transition"
              >
                Fechar
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-4 mb-6">
              {[
                { key: 'pix', icon: QrCode, label: 'Pix', color: 'green' },
                { key: 'credit', icon: CreditCard, label: 'Cartão de Crédito', color: 'cyan' },
              ].map(({ key, icon: Icon, label, color }) => (
                <button
                  key={key}
                  onClick={() => setMethod(key as 'pix' | 'credit')}
                  className={`w-full flex items-center justify-between px-6 py-4 rounded-xl border transition-all shadow-sm ${
                    method === key
                      ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-100'
                      : 'border-gray-200 bg-white hover:border-blue-300'
                  }`}
                  type="button"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-9 h-9 flex items-center justify-center rounded-full bg-${color}-100`}
                    >
                      <Icon className={`w-6 h-6 text-${color}-700`} />
                    </span>
                    <span className="text-lg font-medium text-gray-900">{label}</span>
                  </div>
                  <span
                    className={`w-5 h-5 border-2 rounded-full flex items-center justify-center ${
                      method === key ? 'border-blue-600' : 'border-gray-300'
                    }`}
                  >
                    {method === key && <span className="w-2.5 h-2.5 bg-blue-600 rounded-full" />}
                  </span>
                </button>
              ))}
            </div>
            <div className="text-center mb-6">
              <p className="text-gray-600 text-sm">
                Pagamento da taxa de ingresso{arSelected ? ' + AR (Aviso de Recebimento)' : ''} para
                iniciar o processo de mediação
              </p>
              <div className="mt-2 text-xl font-bold text-gray-900">
                R$ {total.toFixed(2).replace('.', ',')}
              </div>
            </div>
            {method === 'pix' && !pixResponse && (
              <button
                className="w-full py-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold shadow transition disabled:opacity-50"
                disabled={loading}
                onClick={handlePixPayment}
                type="button"
              >
                {loading ? <Loader2 className="animate-spin w-5 h-5 inline" /> : 'Pagar agora'}
              </button>
            )}
            {method === 'credit' && !creditResponse && renderCreditForm()}
          </>
        )}
      </div>
    </div>
  );
}

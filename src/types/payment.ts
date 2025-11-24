export interface PaymentItem {
  id: string;
  payment_order_id: string;
  description: string;
  value: number;
  created_at: string;
}

export interface PaymentTransaction {
  id: string;
  payment_order_id: string;
  method: 'PIX' | 'CREDIT_CARD';
  status: 'PENDING' | 'PAID' | 'CANCELED' | 'EXPIRED' | 'FAILED';
  gateway_id?: string;
  qr_code_url?: string;
  qr_code_base64?: string;
  card_last_digits?: string;
  installments?: number;
  paid_at?: string;
  created_at: string;
  updated_at: string;
}

export interface PaymentOrder {
  id: string;
  conflict_id?: string;
  lead_id?: string;
  total_value: number;
  status: 'PENDING' | 'PAID' | 'CANCELED' | 'EXPIRED' | 'FAILED';
  created_at: string;
  updated_at: string;
  items: PaymentItem[];
  transactions: PaymentTransaction[];
  conflict?: {
    id: string;
    description: string;
    submitted_by: {
      id: string;
      email: string;
      profile?: {
        name: string;
      };
    };
  };
}

export interface CreatePaymentOrderData {
  conflict_id: string;
  total_value: number;
  description: string;
  items?: Array<{
    description: string;
    value: number;
  }>;
}

export interface CreatePaymentTransactionData {
  payment_order_id: string;
  method: 'PIX' | 'CREDIT_CARD';
  installments?: number;
  card_data?: {
    numero: string;
    nome: string;
    mes: string;
    ano: string;
    cvv: string;
  };
}

export interface PixTransactionResponse {
  transaction: PaymentTransaction;
  qr_code_url?: string;
  qr_code_base64?: string;
  pix_key?: string;
}

export interface CreditCardTransactionResponse {
  transaction: PaymentTransaction;
  status: string;
  message?: string;
}

// Mapeamento de status para português
export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendente',
  PAID: 'Pago',
  CANCELED: 'Cancelado',
  EXPIRED: 'Expirado',
  FAILED: 'Falhou',
};

// Mapeamento de métodos para português
export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PIX: 'PIX',
  CREDIT_CARD: 'Cartão de Crédito',
};

// Cores para os status
export const PAYMENT_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PAID: 'bg-green-100 text-green-800',
  CANCELED: 'bg-red-100 text-red-800',
  EXPIRED: 'bg-gray-100 text-gray-800',
  FAILED: 'bg-red-100 text-red-800',
};

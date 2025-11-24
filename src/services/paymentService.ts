import api from './api';
import {
  PaymentOrder,
  CreatePaymentOrderData,
  CreatePaymentTransactionData,
  PixTransactionResponse,
  CreditCardTransactionResponse,
} from '@/types/payment';

export const paymentService = {
  // Criar pedido de pagamento
  async createPaymentOrder(data: CreatePaymentOrderData): Promise<PaymentOrder> {
    const response = await api.post('/payment/order', data);
    return response.data;
  },

  // Buscar pagamentos de um conflito
  async getPaymentOrdersByConflict(conflict_id: string): Promise<PaymentOrder[]> {
    const response = await api.get(`/payment/conflict/${conflict_id}`);
    return response.data;
  },

  // Criar transação PIX
  async createPixTransaction(payment_order_id: string): Promise<PixTransactionResponse> {
    const response = await api.post(`/payment/pix/${payment_order_id}`);
    return response.data;
  },

  // Criar transação de cartão de crédito
  async createCreditCardTransaction(data: CreatePaymentTransactionData): Promise<CreditCardTransactionResponse> {
    const response = await api.post('/payment/credit-card', data);
    return response.data;
  },

  // Buscar pedido de pagamento por ID
  async getPaymentOrderById(id: string): Promise<PaymentOrder> {
    const response = await api.get(`/payment/order/${id}`);
    return response.data;
  },
};

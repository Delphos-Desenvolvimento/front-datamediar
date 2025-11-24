import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, CreditCard, QrCode, Copy, Download, Plus, Trash2 } from 'lucide-react';
import { paymentService } from '@/services/paymentService';
import { PaymentOrder, PaymentTransaction, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_COLORS, PAYMENT_METHOD_LABELS } from '@/types/payment';
import { formatCurrency } from '@/utils/formatCurrency';
import { formatDate } from '@/utils/date';
import toast from 'react-hot-toast';

interface PaymentModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conflictId: string;
  conflictDescription: string;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  open,
  onOpenChange,
  conflictId,
  conflictDescription,
}) => {
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [processingPix, setProcessingPix] = useState<string | null>(null);
  const [processingCard, setProcessingCard] = useState<string | null>(null);
  
  // Estados para criar novo pedido
  const [newOrderData, setNewOrderData] = useState({
    description: '',
    total_value: '',
  });

  // Estados para pagamento com cartão
  const [cardData, setCardData] = useState({
    numero: '',
    nome: '',
    mes: '',
    ano: '',
    cvv: '',
  });
  const [installments, setInstallments] = useState('1');

  // Estados para PIX
  const [pixData, setPixData] = useState<{
    qr_code_url?: string;
    qr_code_base64?: string;
    pix_key?: string;
    payment_order_id?: string;
  }>({});

  useEffect(() => {
    if (open) {
      fetchPaymentOrders();
    }
  }, [open, conflictId]);

  const fetchPaymentOrders = async () => {
    try {
      setLoading(true);
      const orders = await paymentService.getPaymentOrdersByConflict(conflictId);
      setPaymentOrders(orders);
    } catch (error) {
      console.error('Erro ao buscar pagamentos:', error);
      toast.error('Erro ao carregar pagamentos');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateOrder = async () => {
    if (!newOrderData.description || !newOrderData.total_value) {
      toast.error('Preencha todos os campos');
      return;
    }

    try {
      setCreatingOrder(true);
      await paymentService.createPaymentOrder({
        conflict_id: conflictId,
        description: newOrderData.description,
        total_value: parseFloat(newOrderData.total_value),
      });
      
      toast.success('Pedido de pagamento criado com sucesso');
      setNewOrderData({ description: '', total_value: '' });
      fetchPaymentOrders();
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      toast.error('Erro ao criar pedido de pagamento');
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleCreatePix = async (paymentOrderId: string) => {
    try {
      setProcessingPix(paymentOrderId);
      const result = await paymentService.createPixTransaction(paymentOrderId);
      setPixData({
        qr_code_url: result.qr_code_url,
        qr_code_base64: result.qr_code_base64,
        pix_key: result.pix_key,
        payment_order_id: paymentOrderId,
      });
      toast.success('QR Code PIX gerado com sucesso');
      fetchPaymentOrders();
    } catch (error) {
      console.error('Erro ao gerar PIX:', error);
      toast.error('Erro ao gerar QR Code PIX');
    } finally {
      setProcessingPix(null);
    }
  };

  const handleCreateCreditCard = async (paymentOrderId: string) => {
    if (!cardData.numero || !cardData.nome || !cardData.mes || !cardData.ano || !cardData.cvv) {
      toast.error('Preencha todos os dados do cartão');
      return;
    }

    try {
      setProcessingCard(paymentOrderId);
      await paymentService.createCreditCardTransaction({
        payment_order_id: paymentOrderId,
        method: 'CREDIT_CARD',
        installments: parseInt(installments),
        card_data: cardData,
      });
      
      toast.success('Pagamento processado com sucesso');
      setCardData({ numero: '', nome: '', mes: '', ano: '', cvv: '' });
      setInstallments('1');
      fetchPaymentOrders();
    } catch (error) {
      console.error('Erro ao processar cartão:', error);
      toast.error('Erro ao processar pagamento com cartão');
    } finally {
      setProcessingCard(null);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copiado para a área de transferência');
  };

  const downloadQRCode = () => {
    if (pixData.qr_code_url) {
      const link = document.createElement('a');
      link.href = pixData.qr_code_url;
      link.download = 'qrcode-pix.png';
      link.click();
    }
  };

  const getLatestTransaction = (order: PaymentOrder): PaymentTransaction | null => {
    return order.transactions.length > 0 ? order.transactions[0] : null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-gray-900">
            Gerenciar Pagamentos
          </DialogTitle>
          <DialogDescription className="text-gray-600">
            Gerencie os pagamentos do conflito: {conflictDescription}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="orders" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="orders">Pedidos</TabsTrigger>
            <TabsTrigger value="pix">PIX</TabsTrigger>
            <TabsTrigger value="card">Cartão</TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="space-y-4">
            {/* Criar novo pedido */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Novo Pedido de Pagamento
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="description">Descrição</Label>
                    <Input
                      id="description"
                      value={newOrderData.description}
                      onChange={(e) => setNewOrderData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Ex: Taxa de mediação"
                    />
                  </div>
                  <div>
                    <Label htmlFor="value">Valor (R$)</Label>
                    <Input
                      id="value"
                      type="number"
                      step="0.01"
                      value={newOrderData.total_value}
                      onChange={(e) => setNewOrderData(prev => ({ ...prev, total_value: e.target.value }))}
                      placeholder="0,00"
                    />
                  </div>
                </div>
                <Button 
                  onClick={handleCreateOrder} 
                  disabled={creatingOrder}
                  className="w-full"
                >
                  {creatingOrder && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Criar Pedido
                </Button>
              </CardContent>
            </Card>

            {/* Lista de pedidos */}
            <Card>
              <CardHeader>
                <CardTitle>Pedidos de Pagamento</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : paymentOrders.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    Nenhum pedido de pagamento encontrado
                  </div>
                ) : (
                  <div className="space-y-4">
                    {paymentOrders.map((order) => {
                      const latestTransaction = getLatestTransaction(order);
                      return (
                        <div key={order.id} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <div>
                              <h4 className="font-semibold">{order.items[0]?.description || 'Pagamento'}</h4>
                              <p className="text-sm text-gray-600">
                                Criado em {formatDate(order.created_at)}
                              </p>
                            </div>
                            <div className="text-right">
                              <div className="text-lg font-bold text-green-600">
                                {formatCurrency(order.total_value)}
                              </div>
                              <Badge className={PAYMENT_STATUS_COLORS[order.status]}>
                                {PAYMENT_STATUS_LABELS[order.status]}
                              </Badge>
                            </div>
                          </div>
                          
                          {latestTransaction && (
                            <div className="mt-2 p-2 bg-gray-50 rounded">
                              <div className="flex items-center justify-between text-sm">
                                <span>
                                  {PAYMENT_METHOD_LABELS[latestTransaction.method]} - 
                                  {PAYMENT_STATUS_LABELS[latestTransaction.status]}
                                </span>
                                <span className="text-gray-500">
                                  {formatDate(latestTransaction.created_at)}
                                </span>
                              </div>
                            </div>
                          )}

                          {order.status === 'PENDING' && (
                            <div className="mt-3 flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCreatePix(order.id)}
                                disabled={processingPix === order.id}
                              >
                                {processingPix === order.id && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                                Gerar PIX
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCreateCreditCard(order.id)}
                                disabled={processingCard === order.id}
                              >
                                {processingCard === order.id && <Loader2 className="mr-2 h-3 w-3 animate-spin" />}
                                Pagar com Cartão
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pix" className="space-y-4">
            {pixData.qr_code_url ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <QrCode className="h-5 w-5" />
                    QR Code PIX
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-center">
                    <img 
                      src={pixData.qr_code_url} 
                      alt="QR Code PIX" 
                      className="border rounded-lg"
                      style={{ maxWidth: '200px' }}
                    />
                  </div>
                  
                  {pixData.pix_key && (
                    <div>
                      <Label>Chave PIX</Label>
                      <div className="flex items-center gap-2">
                        <Input value={pixData.pix_key} readOnly />
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => copyToClipboard(pixData.pix_key!)}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={downloadQRCode}
                      className="flex-1"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Baixar QR Code
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => copyToClipboard(pixData.qr_code_url!)}
                      className="flex-1"
                    >
                      <Copy className="mr-2 h-4 w-4" />
                      Copiar URL
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="text-center py-8 text-gray-500">
                Gere um QR Code PIX na aba "Pedidos" para visualizá-lo aqui
              </div>
            )}
          </TabsContent>

          <TabsContent value="card" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5" />
                  Pagamento com Cartão de Crédito
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="card-number">Número do Cartão</Label>
                    <Input
                      id="card-number"
                      value={cardData.numero}
                      onChange={(e) => setCardData(prev => ({ ...prev, numero: e.target.value }))}
                      placeholder="0000 0000 0000 0000"
                      maxLength={16}
                    />
                  </div>
                  <div>
                    <Label htmlFor="card-name">Nome no Cartão</Label>
                    <Input
                      id="card-name"
                      value={cardData.nome}
                      onChange={(e) => setCardData(prev => ({ ...prev, nome: e.target.value }))}
                      placeholder="Nome como está no cartão"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="card-month">Mês</Label>
                    <Input
                      id="card-month"
                      value={cardData.mes}
                      onChange={(e) => setCardData(prev => ({ ...prev, mes: e.target.value }))}
                      placeholder="MM"
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <Label htmlFor="card-year">Ano</Label>
                    <Input
                      id="card-year"
                      value={cardData.ano}
                      onChange={(e) => setCardData(prev => ({ ...prev, ano: e.target.value }))}
                      placeholder="AA"
                      maxLength={2}
                    />
                  </div>
                  <div>
                    <Label htmlFor="card-cvv">CVV</Label>
                    <Input
                      id="card-cvv"
                      value={cardData.cvv}
                      onChange={(e) => setCardData(prev => ({ ...prev, cvv: e.target.value }))}
                      placeholder="123"
                      maxLength={4}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="installments">Parcelas</Label>
                  <Select value={installments} onValueChange={setInstallments}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((num) => (
                        <SelectItem key={num} value={num.toString()}>
                          {num}x
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="text-center text-sm text-gray-600">
                  Selecione um pedido pendente na aba "Pedidos" para processar o pagamento
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

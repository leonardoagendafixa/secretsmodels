export interface CreateCheckoutInput {
  orderNsu: string;
  amountCents: number;
  description: string;
  redirectUrl: string;
  webhookUrl: string;
  customerEmail?: string;
}

export interface CreateCheckoutResult {
  checkoutUrl: string;
}

export interface VerifyPaymentInput {
  orderNsu: string;
  transactionNsu?: string;
  slug?: string;
}

export interface VerifyPaymentResult {
  paid: boolean;
  amountCents: number;
  paymentMethod: 'pix' | 'card';
}

export interface PaymentProvider {
  createCheckout(input: CreateCheckoutInput): Promise<CreateCheckoutResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult>;
}

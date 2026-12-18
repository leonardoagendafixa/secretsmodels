import type {
  CreateCheckoutInput,
  CreateCheckoutResult,
  PaymentProvider,
  VerifyPaymentInput,
  VerifyPaymentResult,
} from './provider';

const INFINITEPAY_API_BASE = 'https://api.infinitepay.io/invoices/public/checkout';

export class InfinitePayProvider implements PaymentProvider {
  private handle: string;

  constructor() {
    const handle = process.env.INFINITEPAY_HANDLE;
    if (!handle) {
      throw new Error('INFINITEPAY_HANDLE não configurado.');
    }
    this.handle = handle;
  }

  async createCheckout(input: CreateCheckoutInput): Promise<CreateCheckoutResult> {
    const response = await fetch(`${INFINITEPAY_API_BASE}/links`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        handle: this.handle,
        order_nsu: input.orderNsu,
        items: [
          {
            quantity: 1,
            price: input.amountCents,
            description: input.description,
          },
        ],
        redirect_url: input.redirectUrl,
        webhook_url: input.webhookUrl,
        ...(input.customerEmail ? { customer: { email: input.customerEmail } } : {}),
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Erro InfinitePay createCheckout: ${response.status} ${text}`);
    }

    const data = (await response.json()) as { url?: string };
    if (!data.url) {
      throw new Error('InfinitePay não retornou URL de checkout.');
    }

    return { checkoutUrl: data.url };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    const response = await fetch(`${INFINITEPAY_API_BASE}/payment_check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        handle: this.handle,
        order_nsu: input.orderNsu,
        ...(input.transactionNsu ? { transaction_nsu: input.transactionNsu } : {}),
        ...(input.slug ? { slug: input.slug } : {}),
      }),
    });

    if (!response.ok) {
      return { paid: false, amountCents: 0, paymentMethod: 'pix' };
    }

    const data = (await response.json()) as {
      paid?: boolean;
      amount?: number;
      capture_method?: string;
    };

    const paymentMethod: 'pix' | 'card' =
      data.capture_method === 'pix' ? 'pix' : 'card';

    return {
      paid: Boolean(data.paid),
      amountCents: Number(data.amount ?? 0),
      paymentMethod,
    };
  }
}

export function getPaymentProvider(): PaymentProvider {
  return new InfinitePayProvider();
}

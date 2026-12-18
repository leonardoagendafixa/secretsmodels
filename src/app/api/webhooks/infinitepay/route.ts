import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPaymentProvider } from '@/lib/payments/infinitepay';
import { confirmOrderIdempotent } from '@/lib/payments/confirm-order';

/**
 * Webhook InfinitePay.
 * NUNCA confia no corpo recebido: consulta payment_check no servidor,
 * compara order_nsu e valor com a order local e confirma de forma idempotente.
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      order_nsu?: string;
      transaction_nsu?: string;
      slug?: string;
    };

    const orderNsu = body.order_nsu;
    if (!orderNsu) {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const admin = createAdminClient();
    const { data: order } = await admin
      .from('orders')
      .select('order_nsu, valor_centavos, status')
      .eq('order_nsu', orderNsu)
      .single();

    if (!order || order.status === 'paid') {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const provider = getPaymentProvider();
    const check = await provider.verifyPayment({
      orderNsu,
      transactionNsu: body.transaction_nsu,
      slug: body.slug,
    });

    if (check.paid && check.amountCents === order.valor_centavos) {
      await confirmOrderIdempotent(orderNsu, check.paymentMethod);
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch {
    return NextResponse.json({ received: true }, { status: 200 });
  }
}

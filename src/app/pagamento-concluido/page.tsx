import { Suspense } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPaymentProvider } from '@/lib/payments/infinitepay';
import { confirmOrderIdempotent } from '@/lib/payments/confirm-order';
import { CheckCircle2, Clock } from 'lucide-react';

async function PagamentoConcluidoContent({
  searchParams,
}: {
  searchParams: Promise<{
    order_nsu?: string;
    transaction_nsu?: string;
    slug?: string;
  }>;
}) {
  const { order_nsu, transaction_nsu, slug } = await searchParams;

  let confirmed = false;

  if (order_nsu) {
    const admin = createAdminClient();
    const { data: order } = await admin
      .from('orders')
      .select('order_nsu, valor_centavos, status')
      .eq('order_nsu', order_nsu)
      .single();

    if (order) {
      if (order.status === 'paid') {
        confirmed = true;
      } else {
        const provider = getPaymentProvider();
        const check = await provider.verifyPayment({
          orderNsu: order_nsu,
          transactionNsu: transaction_nsu,
          slug,
        });
        if (check.paid && check.amountCents === order.valor_centavos) {
          const res = await confirmOrderIdempotent(order_nsu, check.paymentMethod);
          confirmed = res.confirmed;
        }
      }
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
        {confirmed ? (
          <>
            <CheckCircle2 className="h-14 w-14 text-emerald-500" />
            <h1 className="mt-4 text-2xl font-bold text-white">Acesso liberado!</h1>
            <p className="mt-2 text-sm text-zinc-400">
              Seu pagamento foi confirmado com sucesso. Você já pode aproveitar o
              conteúdo exclusivo.
            </p>
            <Link
              href="/feed"
              className="mt-6 rounded-xl bg-rose-600 px-6 py-3 text-sm font-semibold text-white hover:bg-rose-500 transition"
            >
              Ir para o Feed
            </Link>
          </>
        ) : (
          <>
            <Clock className="h-14 w-14 text-amber-400" />
            <h1 className="mt-4 text-2xl font-bold text-white">
              Aguardando confirmação
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Ainda estamos validando seu pagamento junto ao provedor. Assim que
              confirmado, seu acesso será liberado automaticamente.
            </p>
            <Link
              href="/assinaturas"
              className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900 px-6 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 transition"
            >
              Ver Minhas Assinaturas
            </Link>
          </>
        )}
      </main>
  );
}

export default function PagamentoConcluidoPage({
  searchParams,
}: {
  searchParams: Promise<{
    order_nsu?: string;
    transaction_nsu?: string;
    slug?: string;
  }>;
}) {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-zinc-400">
            Validando pagamento...
          </div>
        }
      >
        <PagamentoConcluidoContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { RefreshCw } from 'lucide-react';

async function AssinaturasContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('id, creator_id, plano, expires_at, status, creator_profiles(nome, slug)')
    .eq('fan_id', user.id)
    .order('expires_at', { ascending: false });

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-bold text-white">Minhas Assinaturas</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Não há cobrança automática recorrente. Renove manualmente quando desejar.
        </p>

        {!subs || subs.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-8 text-center">
            <p className="text-sm text-zinc-400">Você ainda não possui assinaturas.</p>
            <Link
              href="/explorar"
              className="mt-4 inline-block rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Explorar criadores
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {subs.map((sub) => {
              const creator = sub.creator_profiles as unknown as {
                nome: string;
                slug: string;
              } | null;
              const isActive =
                sub.status === 'active' && new Date(sub.expires_at) > new Date();

              return (
                <div
                  key={sub.id}
                  className="flex flex-col gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <Link
                      href={`/${creator?.slug ?? ''}`}
                      className="text-base font-bold text-white hover:text-rose-400"
                    >
                      {creator?.nome ?? 'Criador(a)'}
                    </Link>
                    <p className="mt-1 text-xs text-zinc-400">
                      Status:{' '}
                      <span className={isActive ? 'text-emerald-400' : 'text-zinc-500'}>
                        {isActive ? 'Ativa' : 'Expirada'}
                      </span>{' '}
                      • Vence em{' '}
                      {new Date(sub.expires_at).toLocaleDateString('pt-BR')}
                    </p>
                  </div>

                  <form action="/api/checkout" method="POST">
                    <input type="hidden" name="tipo" value="subscription" />
                    <input type="hidden" name="creatorId" value={sub.creator_id} />
                    <input type="hidden" name="plano" value={sub.plano} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 transition"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Renovar
                    </button>
                  </form>
                </div>
              );
            })}
          </div>
        )}
      </main>
  );
}

export default function AssinaturasPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-zinc-400">
            Carregando assinaturas...
          </div>
        }
      >
        <AssinaturasContent />
      </Suspense>
    </div>
  );
}

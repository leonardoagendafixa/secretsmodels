import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { Navbar } from '@/components/Navbar';
import { LiveRoomClient } from '@/components/LiveRoomClient';
import { formatBRL } from '@/lib/format';
import { Lock, Radio } from 'lucide-react';

export const instant = false;

export default async function LivePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();

  const { data: live } = await admin
    .from('lives')
    .select('*, creator_profiles(id, nome, slug, preco_mensal_centavos)')
    .eq('id', id)
    .single();

  if (!live) {
    notFound();
  }

  const creator = live.creator_profiles as unknown as {
    id: string;
    nome: string;
    slug: string;
    preco_mensal_centavos: number;
  };

  if (live.status !== 'live') {
    return (
      <div className="min-h-screen bg-zinc-950">
        <Navbar />
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <Radio className="mx-auto h-10 w-10 text-zinc-600" />
          <h1 className="mt-4 text-2xl font-bold text-white">Transmissão encerrada</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Esta live de {creator.nome} já foi finalizada.
          </p>
          <Link
            href={`/${creator.slug}`}
            className="mt-6 inline-block rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Voltar para o perfil
          </Link>
        </main>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isHost = Boolean(user && user.id === live.creator_id);
  let canWatch = isHost || live.visibilidade === 'free';

  if (!canWatch && user) {
    if (live.visibilidade === 'subscribers') {
      const { data: sub } = await admin
        .from('subscriptions')
        .select('id')
        .eq('fan_id', user.id)
        .eq('creator_id', live.creator_id)
        .eq('status', 'active')
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();
      if (sub) canWatch = true;
    } else if (live.visibilidade === 'ppv') {
      const { data: purchase } = await admin
        .from('purchases')
        .select('id')
        .eq('fan_id', user.id)
        .eq('live_id', live.id)
        .maybeSingle();
      if (purchase) canWatch = true;
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        {canWatch ? (
          <LiveRoomClient
            liveId={live.id}
            creatorId={live.creator_id}
            titulo={live.titulo}
            isHost={isHost}
          />
        ) : (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 text-center">
            <Lock className="mx-auto h-10 w-10 text-rose-500" />
            <h1 className="mt-4 text-xl font-bold text-white">{live.titulo}</h1>
            <p className="mt-2 text-sm text-zinc-400">
              {live.visibilidade === 'ppv'
                ? `Live privada de ${creator.nome}. Adquira o ingresso para assistir agora.`
                : `Live exclusiva para assinantes de ${creator.nome}.`}
            </p>

            {live.visibilidade === 'ppv' ? (
              <form action="/api/checkout" method="POST" className="mt-6">
                <input type="hidden" name="tipo" value="live" />
                <input type="hidden" name="creatorId" value={live.creator_id} />
                <input type="hidden" name="referenceId" value={live.id} />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-500 transition"
                >
                  Entrar na Live Privada ({formatBRL(live.preco_centavos)})
                </button>
              </form>
            ) : (
              <form action="/api/checkout" method="POST" className="mt-6">
                <input type="hidden" name="tipo" value="subscription" />
                <input type="hidden" name="creatorId" value={live.creator_id} />
                <input type="hidden" name="plano" value="1_month" />
                <button
                  type="submit"
                  className="w-full rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-500 transition"
                >
                  Assinar por {formatBRL(creator.preco_mensal_centavos)}/mês
                </button>
              </form>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

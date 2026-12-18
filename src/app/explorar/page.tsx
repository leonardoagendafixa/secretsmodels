import { Suspense } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { formatBRL } from '@/lib/format';
import { Search, Sparkles } from 'lucide-react';

async function ExplorarContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; max?: string }>;
}) {
  const { q, max } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from('creator_profiles')
    .select('id, slug, nome, bio, avatar_path, capa_path, preco_mensal_centavos')
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  if (q && q.trim()) {
    query = query.or(`nome.ilike.%${q.trim()}%,slug.ilike.%${q.trim()}%`);
  }

  if (max && !Number.isNaN(Number(max))) {
    query = query.lte('preco_mensal_centavos', Number(max) * 100);
  }

  const { data: creators } = await query;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Explorar Criadores</h1>
            <p className="text-sm text-zinc-400">
              Descubra perfis exclusivos e assine para liberar todo o conteúdo
            </p>
          </div>

          <form className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                name="q"
                defaultValue={q ?? ''}
                placeholder="Buscar criador(a)..."
                className="rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-4 text-sm text-zinc-100 placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
              />
            </div>
            <select
              name="max"
              defaultValue={max ?? ''}
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:border-rose-500 focus:outline-none"
            >
              <option value="">Qualquer preço</option>
              <option value="30">Até R$ 30/mês</option>
              <option value="50">Até R$ 50/mês</option>
              <option value="100">Até R$ 100/mês</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500 transition"
            >
              Filtrar
            </button>
          </form>
        </div>

        {!creators || creators.length === 0 ? (
          <div className="mt-16 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 p-12 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-zinc-600" />
            <p className="mt-3 text-sm text-zinc-400">
              Nenhum criador encontrado com os filtros atuais.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {creators.map((creator) => (
              <Link
                key={creator.id}
                href={`/${creator.slug}`}
                className="group overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/40 transition hover:border-rose-500/50"
              >
                <div className="h-32 bg-gradient-to-br from-rose-950/60 via-zinc-900 to-zinc-950" />
                <div className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-white group-hover:text-rose-400 transition">
                        {creator.nome}
                      </h2>
                      <p className="text-xs text-zinc-500">@{creator.slug}</p>
                    </div>
                    <span className="rounded-full bg-rose-600/15 px-3 py-1 text-xs font-semibold text-rose-300">
                      {formatBRL(creator.preco_mensal_centavos)}/mês
                    </span>
                  </div>
                  {creator.bio && (
                    <p className="mt-3 line-clamp-2 text-xs text-zinc-400">
                      {creator.bio}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
  );
}

export default function ExplorarPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; max?: string }>;
}) {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-zinc-400">
            Carregando criadores...
          </div>
        }
      >
        <ExplorarContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

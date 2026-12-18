import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { formatBRL } from '@/lib/format';
import { PostVisibilityControls } from '@/components/PostVisibilityControls';
import { TrendingUp, Wallet, Clock, Users, ShieldCheck } from 'lucide-react';

async function PainelCriadoraContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: creator } = await supabase
    .from('creator_profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!creator) redirect('/');

  const { data: ledger } = await supabase
    .from('ledger_entries')
    .select('*')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  const entries = ledger ?? [];
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const dayOfMonth = Math.max(1, now.getDate());

  const vendasHoje = entries
    .filter((e) => e.tipo === 'venda' && new Date(e.created_at) >= startOfDay)
    .reduce((acc, e) => acc + e.liquido_centavos, 0);

  const vendasMes = entries
    .filter((e) => e.tipo === 'venda' && new Date(e.created_at) >= startOfMonth)
    .reduce((acc, e) => acc + e.liquido_centavos, 0);

  const totalHistorico = entries
    .filter((e) => e.tipo === 'venda')
    .reduce((acc, e) => acc + e.liquido_centavos, 0);

  const projecaoMes = Math.round((vendasMes / dayOfMonth) * 30);

  const saldoDisponivel = entries
    .filter((e) => e.status === 'available')
    .reduce((acc, e) => acc + e.liquido_centavos, 0);

  const saldoPendente = entries
    .filter((e) => e.status === 'pending')
    .reduce((acc, e) => acc + e.liquido_centavos, 0);

  const { count: assinantesAtivos } = await supabase
    .from('subscriptions')
    .select('id', { count: 'exact', head: true })
    .eq('creator_id', user.id)
    .eq('status', 'active')
    .gt('expires_at', now.toISOString());

  const { data: myPosts } = await supabase
    .from('posts')
    .select('id, texto, visibilidade, preco_centavos, created_at')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30);

  const { data: activeLive } = await supabase
    .from('lives')
    .select('id, titulo, visibilidade, preco_centavos')
    .eq('creator_id', user.id)
    .eq('status', 'live')
    .maybeSingle();

  const kycLabels: Record<string, string> = {
    not_submitted: 'Não enviado',
    pending: 'Em análise',
    approved: 'Aprovado',
    rejected: 'Recusado',
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Meu Painel</h1>
            <p className="text-sm text-zinc-400">
              Olá, {creator.nome} • Verificação (KYC):{' '}
              <span className="font-semibold text-rose-400">
                {kycLabels[creator.kyc_status] ?? creator.kyc_status}
              </span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/${creator.slug}`}
              className="rounded-xl border border-rose-500/40 bg-rose-600/15 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-600/25 transition"
            >
              Ver meu perfil público (/{creator.slug})
            </Link>
            {creator.codigo_afiliado && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-300">
                Código de afiliado:{' '}
                <strong className="text-rose-400">{creator.codigo_afiliado}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Publicar Conteúdo (Imagem/Vídeo + Bloqueio) — em destaque no topo */}
        <section className="rounded-2xl border border-rose-500/40 bg-zinc-900/60 p-6 shadow-lg shadow-rose-950/20">
          <h2 className="text-lg font-bold text-white">Publicar Conteúdo (Fotos / Vídeos)</h2>
          <p className="mt-1 text-xs text-zinc-400">
            Poste um texto rápido (ex: bom dia) ou anexe foto/vídeo para assinantes, gratuito ou PPV.
          </p>
          <form
            action="/api/creator"
            method="POST"
            encType="multipart/form-data"
            className="mt-4 space-y-4"
          >
            <input type="hidden" name="action" value="create_post" />
            <textarea
              name="texto"
              rows={3}
              placeholder="Escreva algo para seus fãs ou a legenda da sua publicação..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-sm text-white focus:border-rose-500 focus:outline-none"
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Arquivo (Imagem ou Vídeo)</label>
                <input
                  type="file"
                  name="media"
                  accept="image/*,video/*"
                  className="w-full text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </div>
              <PostVisibilityControls />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition shadow-lg shadow-rose-600/20"
            >
              Publicar Post
            </button>
          </form>
        </section>

        {/* Transmissão ao Vivo (Live) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="text-base font-bold text-white">Transmissão ao Vivo (Live)</h2>
          {activeLive ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-600/10 p-4">
              <div>
                <p className="text-sm font-bold text-white">
                  🔴 AO VIVO: {activeLive.titulo}
                </p>
                <p className="text-xs text-zinc-400">
                  Modo: {activeLive.visibilidade === 'free' ? 'Pública' : activeLive.visibilidade === 'subscribers' ? 'Assinantes' : `Privada (${formatBRL(activeLive.preco_centavos)})`}
                </p>
              </div>
              <div className="flex gap-2">
                <Link
                  href={`/live/${activeLive.id}`}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Abrir Sala da Live
                </Link>
                <form action="/api/lives" method="POST">
                  <input type="hidden" name="action" value="end" />
                  <input type="hidden" name="liveId" value={activeLive.id} />
                  <button
                    type="submit"
                    className="rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                  >
                    Encerrar Live
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <form action="/api/lives" method="POST" className="mt-4 space-y-4">
              <input type="hidden" name="action" value="start" />
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Título da Live</label>
                  <input
                    type="text"
                    name="titulo"
                    required
                    placeholder="Ex: Bate-papo ao vivo"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <PostVisibilityControls />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition"
              >
                Iniciar Live Agora
              </button>
            </form>
          )}
        </section>

        {/* Métricas */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Vendas Hoje</span>
              <TrendingUp className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{formatBRL(vendasHoje)}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Vendas no Mês</span>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{formatBRL(vendasMes)}</p>
            <p className="mt-1 text-xs text-zinc-500">
              Projeção: {formatBRL(projecaoMes)}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Saldo Disponível</span>
              <Wallet className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-400">
              {formatBRL(saldoDisponivel)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Retido (Cartão): {formatBRL(saldoPendente)}
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Assinantes Ativos</span>
              <Users className="h-4 w-4 text-rose-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{assinantesAtivos ?? 0}</p>
            <p className="mt-1 text-xs text-zinc-500">
              Histórico: {formatBRL(totalHistorico)}
            </p>
          </div>
        </div>

        {/* Enviar KYC (se ainda não aprovado) */}
        {creator.kyc_status !== 'approved' && (
          <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-6">
            <h2 className="text-base font-bold text-white">Enviar Verificação de Identidade (KYC)</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Preencha seus dados para liberar publicações e saques via Pix.
            </p>
            <form
              action="/api/creator"
              method="POST"
              encType="multipart/form-data"
              className="mt-4 grid gap-3 sm:grid-cols-3 items-end"
            >
              <input type="hidden" name="action" value="submit_kyc" />
              <input
                type="text"
                name="fullName"
                required
                placeholder="Nome completo"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                name="cpf"
                required
                placeholder="CPF (somente números)"
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="date"
                name="birthDate"
                required
                className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Documento com foto</label>
                <input
                  type="file"
                  name="docFront"
                  accept="image/*"
                  required
                  className="w-full text-xs text-zinc-300 file:mr-2 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-2.5 file:py-1 file:text-xs file:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Selfie segurando documento</label>
                <input
                  type="file"
                  name="selfie"
                  accept="image/*"
                  required
                  className="w-full text-xs text-zinc-300 file:mr-2 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-2.5 file:py-1 file:text-xs file:text-white"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
              >
                Enviar KYC
              </button>
            </form>
          </section>
        )}

        {/* Editar Perfil (Nome, Bio, Avatar e Capa/Banner) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="text-base font-bold text-white">Editar Perfil, Avatar e Banner (Capa)</h2>
          <form
            action="/api/creator"
            method="POST"
            encType="multipart/form-data"
            className="mt-4 space-y-4"
          >
            <input type="hidden" name="action" value="update_profile" />
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Nome de exibição</label>
                <input
                  type="text"
                  name="nome"
                  defaultValue={creator.nome}
                  required
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">@ do Perfil (link público)</label>
                <input
                  type="text"
                  name="slug"
                  defaultValue={creator.slug}
                  required
                  placeholder="seunome"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Bio</label>
                <input
                  type="text"
                  name="bio"
                  defaultValue={creator.bio ?? ''}
                  placeholder="Fale sobre você..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Foto de Perfil (Avatar)</label>
                <input
                  type="file"
                  name="avatar"
                  accept="image/*"
                  className="w-full text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Banner do Topo (Capa)</label>
                <input
                  type="file"
                  name="capa"
                  accept="image/*"
                  className="w-full text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1.5 file:text-xs file:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="rounded-xl bg-zinc-800 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
            >
              Salvar Perfil
            </button>
          </form>
        </section>

        {/* Meus Posts (Ver, Editar Preço/Visibilidade, Excluir) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="text-base font-bold text-white">Meus Posts ({myPosts?.length ?? 0})</h2>
          {!myPosts || myPosts.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Você ainda não publicou nenhum post.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {myPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-zinc-200">
                      {post.texto || '(Post sem legenda)'}
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {new Date(post.created_at).toLocaleDateString('pt-BR')} •{' '}
                      <span className="uppercase text-rose-400">{post.visibilidade}</span>
                      {post.visibilidade === 'ppv' ? ` (${formatBRL(post.preco_centavos)})` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <form action="/api/creator" method="POST" className="flex items-center gap-2">
                      <input type="hidden" name="action" value="update_post" />
                      <input type="hidden" name="postId" value={post.id} />
                      <PostVisibilityControls
                        compact
                        defaultVisibility={post.visibilidade as 'free' | 'subscribers' | 'ppv'}
                        defaultPrice={(post.preco_centavos / 100).toFixed(2)}
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-zinc-800 px-3 py-1 text-xs font-semibold text-white hover:bg-zinc-700"
                      >
                        Salvar
                      </button>
                    </form>
                    <form action="/api/creator" method="POST">
                      <input type="hidden" name="action" value="delete_post" />
                      <input type="hidden" name="postId" value={post.id} />
                      <button
                        type="submit"
                        className="rounded-lg bg-rose-600/20 px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-600/30"
                      >
                        Excluir
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Preços, Promoções & Packs */}
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="text-base font-bold text-white">Preços e Promoções</h2>
            <form action="/api/creator" method="POST" className="mt-4 space-y-3">
              <input type="hidden" name="action" value="update_pricing" />
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Assinatura Mensal (R$ 19,90 a R$ 200,00)</label>
                <input
                  type="number"
                  name="precoMensal"
                  step="0.01"
                  min="19.90"
                  max="200"
                  defaultValue={(creator.preco_mensal_centavos / 100).toFixed(2)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Desconto 3 meses (%)</label>
                  <input
                    type="number"
                    name="desconto3"
                    min="0"
                    max="50"
                    defaultValue={creator.desconto_3_meses_percent}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Desconto 6 meses (%)</label>
                  <input
                    type="number"
                    name="desconto6"
                    min="0"
                    max="60"
                    defaultValue={creator.desconto_6_meses_percent}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-zinc-800 px-5 py-2 text-xs font-semibold text-white hover:bg-zinc-700"
              >
                Salvar Preços
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="text-base font-bold text-white">Criar Pack Avulso</h2>
            <form action="/api/creator" method="POST" className="mt-4 space-y-3">
              <input type="hidden" name="action" value="create_pack" />
              <input
                type="text"
                name="titulo"
                required
                placeholder="Título do Pack"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                name="descricao"
                placeholder="Descrição curta"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="number"
                name="precoPack"
                step="0.01"
                min="1"
                required
                placeholder="Preço (R$)"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Criar Pack
              </button>
            </form>
          </section>
        </div>

        {/* Solicitar Saque */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-rose-500" />
            <h2 className="text-base font-bold text-white">Solicitar Saque via Pix</h2>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Mínimo R$ 30,00 • Até 5 saques/dia (1º gratuito, R$ 3,50 a partir do 2º) •
            Chave Pix deve ser do mesmo CPF do KYC.
          </p>
          <form
            action="/api/withdrawals"
            method="POST"
            className="mt-4 flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="number"
              name="valor"
              step="0.01"
              min="30"
              required
              placeholder="Valor (R$)"
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 focus:border-rose-500 focus:outline-none"
            />
            <input
              type="text"
              name="chavePix"
              required
              placeholder="Chave Pix (mesmo CPF do KYC)"
              className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 focus:border-rose-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition"
            >
              Solicitar Saque
            </button>
          </form>
        </section>

        {/* Extrato */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Clock className="h-4 w-4 text-rose-500" />
            Extrato Financeiro
          </h2>
          {entries.length === 0 ? (
            <p className="mt-4 text-sm text-zinc-500">Nenhum lançamento ainda.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 text-zinc-400">
                  <tr>
                    <th className="py-2">Data</th>
                    <th className="py-2">Tipo</th>
                    <th className="py-2">Motivo</th>
                    <th className="py-2">Líquido</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                  {entries.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2.5">
                        {new Date(entry.created_at).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-2.5 uppercase">{entry.tipo}</td>
                      <td className="py-2.5">{entry.motivo}</td>
                      <td className="py-2.5 font-semibold">
                        {formatBRL(entry.liquido_centavos)}
                      </td>
                      <td className="py-2.5 uppercase text-zinc-400">{entry.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
  );
}

export default function PainelCriadoraPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-zinc-400">
            Carregando painel...
          </div>
        }
      >
        <PainelCriadoraContent />
      </Suspense>
    </div>
  );
}

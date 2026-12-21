import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { Navbar } from '@/components/Navbar';
import { formatBRL, calculatePlanPriceCents } from '@/lib/format';
import { ProtectedMedia } from '@/components/ProtectedMedia';
import { Lock, Package, CheckCircle2, Flag, Image as ImageIcon, Video, Heart } from 'lucide-react';

export const instant = false;

async function CreatorProfileContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ aba?: string }>;
}) {
  const { slug } = await params;
  const { aba } = await searchParams;
  const activeTab = aba === 'midias' ? 'midias' : 'postagens';
  const supabase = await createClient();

  const { data: creator } = await supabase
    .from('creator_profiles')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'active')
    .single();

  if (!creator) {
    notFound();
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isSubscribed = false;
  if (user) {
    if (user.id === creator.id) {
      isSubscribed = true;
    } else {
      const { data: sub } = await supabase
        .from('subscriptions')
        .select('id')
        .eq('fan_id', user.id)
        .eq('creator_id', creator.id)
        .eq('status', 'active')
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();
      isSubscribed = Boolean(sub);
    }
  }

  const admin = createAdminClient();
  const { data: posts } = await admin
    .from('posts')
    .select('id, texto, visibilidade, preco_centavos, created_at, post_media(id, storage_path, tipo)')
    .eq('creator_id', creator.id)
    .eq('moderation_status', 'approved')
    .order('created_at', { ascending: false })
    .limit(20);

  const { data: packs } = await supabase
    .from('packs')
    .select('id, titulo, descricao, preco_centavos')
    .eq('creator_id', creator.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  const preco1m = creator.preco_mensal_centavos;
  const preco3m = calculatePlanPriceCents(preco1m, 3, creator.desconto_3_meses_percent);
  const preco6m = calculatePlanPriceCents(preco1m, 6, creator.desconto_6_meses_percent);
  const isSimulated = Boolean(creator.codigo_afiliado?.startsWith('SIM_'));

  const allPosts = (posts ?? []) as Array<{
    id: string;
    texto: string | null;
    visibilidade: string;
    preco_centavos: number;
    created_at: string;
    post_media?: Array<{ id: string; storage_path: string; tipo: 'image' | 'video' }>;
  }>;

  const totalFotos = allPosts.reduce(
    (acc, p) => acc + (p.post_media?.filter((m) => m.tipo === 'image').length ?? 0),
    0
  );
  const totalVideos = allPosts.reduce(
    (acc, p) => acc + (p.post_media?.filter((m) => m.tipo === 'video').length ?? 0),
    0
  );
  const totalBloqueados = allPosts.filter((p) => p.visibilidade !== 'free').length;
  const totalCurtidas = 0;
  const totalMidias = totalFotos + totalVideos;
  const visiblePosts =
    activeTab === 'midias'
      ? allPosts.filter((p) => (p.post_media?.length ?? 0) > 0)
      : allPosts;

  const { data: capaSigned } = creator.capa_path
    ? await admin.storage.from('previews').createSignedUrl(creator.capa_path, 3600)
    : { data: null };
  const { data: avatarSigned } = creator.avatar_path
    ? await admin.storage.from('previews').createSignedUrl(creator.avatar_path, 3600)
    : { data: null };

  const { data: activeLive } = await admin
    .from('lives')
    .select('id, titulo, visibilidade, preco_centavos')
    .eq('creator_id', creator.id)
    .eq('status', 'live')
    .maybeSingle();

  return (
    <main className="mx-auto max-w-4xl pb-16">
        {/* Capa */}
        <div className="relative h-44 sm:h-56 overflow-hidden bg-gradient-to-br from-rose-950/70 via-zinc-900 to-zinc-950 border-b border-zinc-800">
          {capaSigned?.signedUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={capaSigned.signedUrl}
              alt={`Banner de ${creator.nome}`}
              className="h-full w-full object-cover"
            />
          )}
        </div>

        {/* Cabeçalho do Perfil */}
        <div className="px-4 sm:px-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-4">
              <div className="relative z-10 flex h-24 w-24 overflow-hidden items-center justify-center rounded-2xl border-4 border-zinc-950 bg-zinc-800 text-2xl font-bold text-rose-400 shadow-xl">
                {avatarSigned?.signedUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarSigned.signedUrl}
                    alt={creator.nome}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  creator.nome.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-white">{creator.nome}</h1>
                  {creator.kyc_status === 'approved' && (
                    <CheckCircle2 className="h-5 w-5 text-rose-500" />
                  )}
                </div>
                <p className="text-sm text-zinc-400">@{creator.slug}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 text-xs text-zinc-300">
                <span className="inline-flex items-center gap-1" title="Fotos">
                  <ImageIcon className="h-3.5 w-3.5 text-zinc-400" />
                  {totalFotos}
                </span>
                <span className="inline-flex items-center gap-1" title="Vídeos">
                  <Video className="h-3.5 w-3.5 text-zinc-400" />
                  {totalVideos}
                </span>
                <span className="inline-flex items-center gap-1" title="Posts exclusivos">
                  <Lock className="h-3.5 w-3.5 text-zinc-400" />
                  {totalBloqueados}
                </span>
                <span className="inline-flex items-center gap-1" title="Curtidas">
                  <Heart className="h-3.5 w-3.5 text-zinc-400" />
                  {totalCurtidas}
                </span>
              </div>

              {user && user.id !== creator.id && (
                <Link
                  href={`/mensagens?creator=${creator.id}`}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition"
                >
                  Enviar mensagem
                </Link>
              )}
              <Link
                href={`/suporte?denuncia=profile:${creator.id}`}
                className="rounded-xl border border-zinc-800 p-2 text-zinc-500 hover:text-rose-400 transition"
                title="Denunciar perfil"
              >
                <Flag className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {creator.bio && (
            <p className="mt-4 text-sm text-zinc-300 leading-relaxed">{creator.bio}</p>
          )}

          {activeLive && (
            <Link
              href={`/live/${activeLive.id}`}
              className="mt-6 flex items-center justify-between rounded-2xl border border-rose-500/50 bg-gradient-to-r from-rose-600/25 to-pink-600/15 p-4 transition hover:from-rose-600/35"
            >
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white animate-pulse">
                  AO VIVO
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{activeLive.titulo}</p>
                  <p className="text-xs text-rose-200">
                    {activeLive.visibilidade === 'free'
                      ? 'Transmissão aberta para todos'
                      : activeLive.visibilidade === 'subscribers'
                      ? 'Exclusiva para assinantes'
                      : `Live privada • ${formatBRL(activeLive.preco_centavos)}`}
                  </p>
                </div>
              </div>
              <span className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white">
                Assistir →
              </span>
            </Link>
          )}

          {/* Planos de Assinatura */}
          {isSimulated ? (
            <section className="mt-8 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-center">
              <p className="text-sm font-semibold text-amber-300">
                Perfil simulado para demonstração — assinaturas e conteúdos desativados.
              </p>
            </section>
          ) : !isSubscribed && (
            <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                Assinar {creator.nome}
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <form action="/api/checkout" method="POST">
                  <input type="hidden" name="tipo" value="subscription" />
                  <input type="hidden" name="creatorId" value={creator.id} />
                  <input type="hidden" name="plano" value="1_month" />
                  <button
                    type="submit"
                    className="flex w-full flex-col items-start rounded-xl border border-rose-500/40 bg-rose-600/15 p-4 text-left hover:bg-rose-600/25 transition"
                  >
                    <span className="text-xs font-medium text-rose-300">Mensal</span>
                    <span className="mt-1 text-lg font-bold text-white">
                      {formatBRL(preco1m)}
                    </span>
                    <span className="mt-3 inline-flex w-full items-center justify-center rounded-lg bg-rose-600 py-1.5 text-xs font-semibold text-white">
                      Assinar agora →
                    </span>
                  </button>
                </form>

                <form action="/api/checkout" method="POST">
                  <input type="hidden" name="tipo" value="subscription" />
                  <input type="hidden" name="creatorId" value={creator.id} />
                  <input type="hidden" name="plano" value="3_months" />
                  <button
                    type="submit"
                    className="flex w-full flex-col items-start rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-left hover:border-rose-500/40 transition"
                  >
                    <span className="text-xs font-medium text-zinc-400">
                      3 Meses ({creator.desconto_3_meses_percent}% OFF)
                    </span>
                    <span className="mt-1 text-lg font-bold text-white">
                      {formatBRL(preco3m)}
                    </span>
                    <span className="mt-3 inline-flex w-full items-center justify-center rounded-lg border border-rose-500/40 bg-rose-600/15 py-1.5 text-xs font-semibold text-rose-300">
                      Assinar 3 meses →
                    </span>
                  </button>
                </form>

                <form action="/api/checkout" method="POST">
                  <input type="hidden" name="tipo" value="subscription" />
                  <input type="hidden" name="creatorId" value={creator.id} />
                  <input type="hidden" name="plano" value="6_months" />
                  <button
                    type="submit"
                    className="flex w-full flex-col items-start rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-left hover:border-rose-500/40 transition"
                  >
                    <span className="text-xs font-medium text-zinc-400">
                      6 Meses ({creator.desconto_6_meses_percent}% OFF)
                    </span>
                    <span className="mt-1 text-lg font-bold text-white">
                      {formatBRL(preco6m)}
                    </span>
                    <span className="mt-3 inline-flex w-full items-center justify-center rounded-lg border border-rose-500/40 bg-rose-600/15 py-1.5 text-xs font-semibold text-rose-300">
                      Assinar 6 meses →
                    </span>
                  </button>
                </form>
              </div>
            </section>
          )}

          {/* Packs Avulsos */}
          {packs && packs.length > 0 && (
            <section className="mt-8">
              <h2 className="flex items-center gap-2 text-base font-bold text-white">
                <Package className="h-4 w-4 text-rose-500" />
                Packs Exclusivos
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {packs.map((pack) => (
                  <div
                    key={pack.id}
                    className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4"
                  >
                    <div>
                      <h3 className="font-semibold text-white">{pack.titulo}</h3>
                      {pack.descricao && (
                        <p className="mt-1 text-xs text-zinc-400 line-clamp-2">
                          {pack.descricao}
                        </p>
                      )}
                    </div>
                    <form action="/api/checkout" method="POST">
                      <input type="hidden" name="tipo" value="pack" />
                      <input type="hidden" name="creatorId" value={creator.id} />
                      <input type="hidden" name="referenceId" value={pack.id} />
                      <button
                        type="submit"
                        className="shrink-0 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 transition"
                      >
                        {formatBRL(pack.preco_centavos)}
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Posts / Abas estilo Privacy */}
          <section className="mt-8">
            <div className="mb-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40">
              <Link
                href={`/${creator.slug}?aba=postagens`}
                className={`flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition ${
                  activeTab === 'postagens'
                    ? 'border-b-2 border-rose-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Package className="h-4 w-4" />
                {allPosts.length} {allPosts.length === 1 ? 'Postagem' : 'Postagens'}
              </Link>
              <Link
                href={`/${creator.slug}?aba=midias`}
                className={`flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition ${
                  activeTab === 'midias'
                    ? 'border-b-2 border-rose-500 text-white'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Video className="h-4 w-4" />
                {totalMidias} {totalMidias === 1 ? 'Mídia' : 'Mídias'}
              </Link>
            </div>

            {visiblePosts.length === 0 ? (
              <p className="mt-4 text-sm text-zinc-500">
                {activeTab === 'midias'
                  ? 'Nenhuma mídia publicada ainda.'
                  : 'Nenhuma publicação ainda.'}
              </p>
            ) : activeTab === 'midias' ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {visiblePosts.flatMap((post) => {
                  const locked = post.visibilidade !== 'free' && !isSubscribed;
                  return (post.post_media ?? []).map((m) => (
                    <div
                      key={m.id}
                      className="relative aspect-square overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60"
                    >
                      {!locked ? (
                        <ProtectedMedia
                          path={m.storage_path}
                          tipo={m.tipo}
                          postId={post.id}
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-rose-950/25 p-3 text-center">
                          <Lock className="h-6 w-6 text-zinc-400" />
                          <span className="mt-2 text-[11px] font-medium text-zinc-400">
                            {post.visibilidade === 'ppv'
                              ? formatBRL(post.preco_centavos)
                              : 'Assinantes'}
                          </span>
                        </div>
                      )}
                    </div>
                  ));
                })}
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {visiblePosts.map((post) => {
                  const locked =
                    post.visibilidade !== 'free' && !isSubscribed;
                  return (
                    <article
                      key={post.id}
                      className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
                    >
                      <div className="flex items-center justify-between text-xs text-zinc-500">
                        <span>
                          {new Date(post.created_at).toLocaleDateString('pt-BR')}
                        </span>
                        <span className="uppercase">
                          {post.visibilidade === 'free'
                            ? 'Gratuito'
                            : post.visibilidade === 'subscribers'
                            ? 'Assinantes'
                            : `PPV (${formatBRL(post.preco_centavos)})`}
                        </span>
                      </div>

                      {!locked && post.texto && (
                        <p className="mt-3 text-sm text-zinc-200 whitespace-pre-line">
                          {post.texto}
                        </p>
                      )}

                      {!locked &&
                        Array.isArray((post as unknown as { post_media?: Array<{ id: string; storage_path: string; tipo: 'image' | 'video' }> }).post_media) &&
                        (post as unknown as { post_media: Array<{ id: string; storage_path: string; tipo: 'image' | 'video' }> }).post_media.map((m) => (
                          <ProtectedMedia
                            key={m.id}
                            path={m.storage_path}
                            tipo={m.tipo}
                            postId={post.id}
                          />
                        ))}

                      {locked && (
                        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-zinc-800/80 bg-gradient-to-br from-zinc-900 via-zinc-950 to-rose-950/20 py-20 text-center">
                          <Lock className="h-9 w-9 text-zinc-400" strokeWidth={1.6} />
                          <div className="mt-3 flex items-center gap-4 text-xs text-zinc-400">
                            <span className="inline-flex items-center gap-1">
                              <ImageIcon className="h-3.5 w-3.5" />
                              {totalFotos}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Video className="h-3.5 w-3.5" />
                              {totalVideos}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3.5 w-3.5" />
                              {totalCurtidas}
                            </span>
                          </div>
                          <p className="mt-3 text-xs font-medium text-zinc-300">
                            {post.visibilidade === 'ppv'
                              ? `Conteúdo avulso (${formatBRL(post.preco_centavos)})`
                              : 'Conteúdo exclusivo para assinantes'}
                          </p>
                          <form action="/api/checkout" method="POST" className="mt-4">
                            <input
                              type="hidden"
                              name="tipo"
                              value={post.visibilidade === 'ppv' ? 'pack' : 'subscription'}
                            />
                            <input type="hidden" name="creatorId" value={creator.id} />
                            <input type="hidden" name="plano" value="1_month" />
                            <button
                              type="submit"
                              className="rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-500 transition shadow-lg shadow-rose-600/20"
                            >
                              {post.visibilidade === 'ppv'
                                ? `Desbloquear por ${formatBRL(post.preco_centavos)}`
                                : `Assinar por ${formatBRL(preco1m)}/mês`}
                            </button>
                          </form>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
  );
}

export default function CreatorProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ aba?: string }>;
}) {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-zinc-400">
            Carregando perfil...
          </div>
        }
      >
        <CreatorProfileContent params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

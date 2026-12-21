import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatBRL } from '@/lib/format';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Flame,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const instant = false;

const MARQUEE_ITEMS = [
  'CONTEÚDO EXCLUSIVO +18',
  'PIX INSTANTÂNEO',
  'CHAT PRIVADO VIP',
  'MÍDIA PROTEGIDA',
  'PACKS PERSONALIZADOS',
  'VERIFICAÇÃO KYC',
];

export default async function HomePage() {
  const admin = createAdminClient();
  const { data: creators } = await admin
    .from('creator_profiles')
    .select('id, slug, nome, bio, avatar_path, capa_path, preco_mensal_centavos, kyc_status')
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(12);

  const creatorsWithMedia = await Promise.all(
    (creators ?? []).map(async (c) => {
      const [{ data: capa }, { data: avatar }] = await Promise.all([
        c.capa_path
          ? admin.storage.from('previews').createSignedUrl(c.capa_path, 3600)
          : Promise.resolve({ data: null }),
        c.avatar_path
          ? admin.storage.from('previews').createSignedUrl(c.avatar_path, 3600)
          : Promise.resolve({ data: null }),
      ]);
      return {
        ...c,
        capaUrl: capa?.signedUrl ?? null,
        avatarUrl: avatar?.signedUrl ?? null,
      };
    })
  );

  const destaques = creatorsWithMedia.slice(0, 6);
  const novos = creatorsWithMedia.slice(6, 12);

  return (
    <div className="relative flex min-h-screen flex-col bg-[#060508] text-white">
      {/* Ambient luxury background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-rose-600/20 blur-[130px]" />
        <div className="absolute right-0 top-1/4 h-[28rem] w-[28rem] rounded-full bg-fuchsia-600/15 blur-[130px]" />
        <div className="absolute bottom-0 left-1/3 h-[24rem] w-[24rem] rounded-full bg-amber-500/10 blur-[130px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#060508]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
          <Link
            href="/"
            className="font-[family-name:var(--font-script)] text-3xl tracking-wide text-white"
          >
            Secrets <span className="text-rose-500">Models</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/explorar"
              className="hidden text-sm font-medium text-zinc-300 transition hover:text-white sm:inline-block"
            >
              Explorar
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-200 transition hover:bg-white/10 active:scale-[0.98]"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="relative overflow-hidden rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-rose-600/30 transition hover:bg-rose-500 active:scale-[0.98]"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-1">
        <section className="mx-auto max-w-7xl px-4 pb-8 pt-10 text-center sm:px-6 sm:pt-16 lg:px-10 2xl:max-w-[1520px]">
          <div className="animate-float-slow inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-rose-400" />
            Plataforma brasileira +18 para criadores e fãs
          </div>

          <h1 className="mt-6 text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl 2xl:text-7xl">
            Desejo exclusivo,{' '}
            <span className="bg-gradient-to-r from-rose-400 via-pink-500 to-amber-300 bg-clip-text text-transparent">
              conexão sem limites
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
            Assine seus criadores favoritos, desbloqueie ensaios e packs secretos,
            envie mimos e converse no chat privado com sigilo absoluto e pagamento
            instantâneo via Pix ou cartão.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/cadastro"
              className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 px-8 py-4 text-sm font-bold text-white shadow-2xl shadow-rose-600/35 transition hover:-translate-y-0.5 hover:from-rose-500 hover:to-pink-500 active:scale-[0.98] sm:w-auto"
            >
              <span className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer" />
              <span>Começar agora</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              href="/explorar"
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-8 py-4 text-sm font-semibold text-zinc-100 backdrop-blur-md transition hover:-translate-y-0.5 hover:border-rose-500/40 hover:bg-white/10 active:scale-[0.98] sm:w-auto"
            >
              <Flame className="h-4 w-4 text-rose-400" />
              Explorar criadores
            </Link>
          </div>
        </section>

        {/* Infinite Motion Marquee */}
        <div className="overflow-hidden border-y border-white/10 bg-zinc-950/80 py-3.5 backdrop-blur-md">
          <div className="flex w-max animate-marquee items-center gap-8">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="flex items-center gap-8 text-xs font-bold tracking-[0.2em] text-zinc-300"
              >
                <span>{item}</span>
                <Sparkles className="h-3.5 w-3.5 text-rose-500" />
              </div>
            ))}
          </div>
        </div>

        {/* Criadores em Destaque */}
        {destaques.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Criadores em Destaque
              </h2>
              <Link href="/explorar" className="text-xs font-semibold text-rose-400 hover:underline">
                Ver todos →
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destaques.map((c) => (
                <Link
                  key={c.id}
                  href={`/${c.slug}`}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/50 transition hover:border-rose-500/50"
                >
                  <div className="relative h-32 bg-gradient-to-br from-rose-950/60 via-zinc-900 to-zinc-950 overflow-hidden">
                    {c.capaUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.capaUrl} alt={c.nome} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    )}
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 overflow-hidden items-center justify-center rounded-xl border border-zinc-800 bg-zinc-800 text-xs font-bold text-rose-400">
                        {c.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.avatarUrl} alt={c.nome} className="h-full w-full object-cover" />
                        ) : (
                          c.nome.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-white group-hover:text-rose-400">{c.nome}</span>
                          {c.kyc_status === 'approved' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-rose-500" />}
                        </div>
                        <p className="text-xs text-zinc-500">@{c.slug}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-rose-600/15 px-3 py-1 text-xs font-semibold text-rose-300">
                      {formatBRL(c.preco_mensal_centavos)}/mês
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Creator CTA Banner */}
        <section className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
          <div className="relative overflow-hidden rounded-3xl border border-rose-500/30 bg-gradient-to-r from-rose-950/70 via-zinc-900/90 to-fuchsia-950/60 p-8 sm:p-12">
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1 text-xs font-semibold text-rose-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Para Criadores de Conteúdo
                </span>
                <h2 className="mt-3 text-2xl font-extrabold text-white sm:text-4xl">
                  Monetize seu conteúdo com total liberdade e sigilo
                </h2>
                <p className="mt-2 text-sm text-zinc-300 sm:text-base">
                  Receba por assinaturas, packs exclusivos e mimos com saque rápido via
                  Pix e proteção avançada contra vazamentos.
                </p>
              </div>
              <Link
                href="/cadastro?tipo=criador"
                className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-rose-600 px-8 py-4 text-sm font-bold text-white shadow-xl shadow-rose-600/30 transition hover:-translate-y-0.5 hover:bg-rose-500 active:scale-[0.98]"
              >
                Quero ser Criador(a)
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* Novos na Plataforma */}
        {novos.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                Novos na Plataforma
              </h2>
              <Link href="/explorar" className="text-xs font-semibold text-rose-400 hover:underline">
                Explorar →
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {novos.map((c) => (
                <Link
                  key={c.id}
                  href={`/${c.slug}`}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/50 transition hover:border-rose-500/50"
                >
                  <div className="relative h-32 bg-gradient-to-br from-rose-950/60 via-zinc-900 to-zinc-950 overflow-hidden">
                    {c.capaUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.capaUrl} alt={c.nome} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    )}
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 overflow-hidden items-center justify-center rounded-xl border border-zinc-800 bg-zinc-800 text-xs font-bold text-rose-400">
                        {c.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.avatarUrl} alt={c.nome} className="h-full w-full object-cover" />
                        ) : (
                          c.nome.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-white group-hover:text-rose-400">{c.nome}</span>
                          {c.kyc_status === 'approved' && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-rose-500" />}
                        </div>
                        <p className="text-xs text-zinc-500">@{c.slug}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-rose-600/15 px-3 py-1 text-xs font-semibold text-rose-300">
                      {formatBRL(c.preco_mensal_centavos)}/mês
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Diferenciais */}
        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
          <div className="grid gap-6 sm:grid-cols-3">
            <div className="group rounded-3xl border border-white/10 bg-zinc-900/50 p-7 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-rose-500/40 hover:shadow-2xl hover:shadow-rose-600/15">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 ring-1 ring-rose-500/20">
                <Lock className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-white">Mídia Protegida</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Buckets privados com URLs assinadas temporárias e marca d&apos;água
                opcional para blindar cada foto e vídeo exclusivo.
              </p>
            </div>

            <div className="group rounded-3xl border border-white/10 bg-zinc-900/50 p-7 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-rose-500/40 hover:shadow-2xl hover:shadow-rose-600/15">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 ring-1 ring-rose-500/20">
                <CreditCard className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-white">
                Pix e Cartão em BRL
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Assinaturas mensais, trimestrais e semestrais, packs, mimos e pedidos
                personalizados sem renovação surpresa.
              </p>
            </div>

            <div className="group rounded-3xl border border-white/10 bg-zinc-900/50 p-7 backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-rose-500/40 hover:shadow-2xl hover:shadow-rose-600/15">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-400 ring-1 ring-rose-500/20">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold text-white">
                Verificação +18 e KYC
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                Todos os criadores passam por verificação de identidade com documento e
                selfie antes de publicar na plataforma.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[#060508] py-8 text-center text-xs text-zinc-500 space-y-3 px-4">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-zinc-400">
          <Link href="/legal/termos" className="hover:text-white">Termos de Uso</Link>
          <Link href="/legal/privacidade" className="hover:text-white">Privacidade (LGPD)</Link>
          <Link href="/legal/conteudo" className="hover:text-white">Política de Conteúdo</Link>
          <Link href="/legal/seguranca" className="hover:text-white">Segurança</Link>
          <Link href="/legal/reclamacoes" className="hover:text-white">Reclamações</Link>
          <Link href="/legal/pld-aml" className="hover:text-white">PLD/AML</Link>
          <Link href="/legal/antitrafico" className="hover:text-white">Antitráfico</Link>
          <Link href="/legal/2257" className="hover:text-white">USC 2257</Link>
          <Link href="/legal/dmca" className="hover:text-white">DMCA</Link>
          <Link href="/legal/faq" className="hover:text-white">FAQ</Link>
          <Link href="/suporte" className="hover:text-white">Suporte</Link>
        </div>
        <p>© 2026 SecretsModels. Todos os direitos reservados. +18</p>
      </footer>
    </div>
  );
}

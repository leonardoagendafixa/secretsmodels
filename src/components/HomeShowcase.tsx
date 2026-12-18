'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Eye,
  Flame,
  Heart,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';

export interface ShowcaseModel {
  id: string;
  name: string;
  handle: string;
  category: 'Mais Visitados' | 'Em Alta' | 'VIP' | 'Novidades';
  tag: string;
  price: string;
  views: string;
  likes: string;
  image: string;
  accent: string;
}

const SPOTLIGHT_MODELS: ShowcaseModel[] = [
  {
    id: '1',
    name: 'Valentina Noir',
    handle: '@valentinanoir',
    category: 'Mais Visitados',
    tag: 'Top #1 da Semana',
    price: 'R$ 49,90/mês',
    views: '148.2k visitas',
    likes: '24.8k',
    image:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    accent: 'from-rose-500/30 via-fuchsia-500/20 to-transparent',
  },
  {
    id: '2',
    name: 'Isabella Velvet',
    handle: '@isavelvet',
    category: 'VIP',
    tag: 'Ensaios Exclusivos',
    price: 'R$ 59,90/mês',
    views: '112.6k visitas',
    likes: '19.4k',
    image:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=900&q=85',
    accent: 'from-amber-500/25 via-rose-500/20 to-transparent',
  },
  {
    id: '3',
    name: 'Luna Rouge',
    handle: '@lunarouge',
    category: 'Em Alta',
    tag: 'Packs & Chat VIP',
    price: 'R$ 39,90/mês',
    views: '96.4k visitas',
    likes: '16.1k',
    image:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85',
    accent: 'from-pink-500/30 via-purple-500/20 to-transparent',
  },
  {
    id: '4',
    name: 'Camila Seduction',
    handle: '@camilaseduction',
    category: 'Novidades',
    tag: 'Nova Criadora',
    price: 'R$ 44,90/mês',
    views: '74.9k visitas',
    likes: '12.3k',
    image:
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=900&q=85',
    accent: 'from-rose-600/30 via-amber-500/15 to-transparent',
  },
  {
    id: '5',
    name: 'Bianca Desire',
    handle: '@biancadesire',
    category: 'Mais Visitados',
    tag: 'Top #2 da Semana',
    price: 'R$ 54,90/mês',
    views: '132.1k visitas',
    likes: '21.5k',
    image:
      'https://images.unsplash.com/photo-1502823403499-6ccfcf4fb453?auto=format&fit=crop&w=900&q=85',
    accent: 'from-rose-500/30 via-pink-500/20 to-transparent',
  },
  {
    id: '6',
    name: 'Helena Lux',
    handle: '@helenalux',
    category: 'VIP',
    tag: 'Bastidores VIP',
    price: 'R$ 69,90/mês',
    views: '88.7k visitas',
    likes: '15.2k',
    image:
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=900&q=85',
    accent: 'from-amber-500/25 via-fuchsia-500/20 to-transparent',
  },
  {
    id: '7',
    name: 'Sofia Allure',
    handle: '@sofiaallure',
    category: 'Em Alta',
    tag: 'Em Alta Hoje',
    price: 'R$ 39,90/mês',
    views: '81.3k visitas',
    likes: '14.0k',
    image:
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?auto=format&fit=crop&w=900&q=85',
    accent: 'from-pink-500/30 via-rose-500/20 to-transparent',
  },
  {
    id: '8',
    name: 'Maya Kiss',
    handle: '@mayakiss',
    category: 'Novidades',
    tag: 'Recém-chegada',
    price: 'R$ 34,90/mês',
    views: '62.4k visitas',
    likes: '10.8k',
    image:
      'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=900&q=85',
    accent: 'from-fuchsia-500/30 via-rose-500/20 to-transparent',
  },
  {
    id: '9',
    name: 'Chloe Velvet',
    handle: '@chloevelvet',
    category: 'VIP',
    tag: 'Conteúdo Diário',
    price: 'R$ 59,90/mês',
    views: '93.5k visitas',
    likes: '17.6k',
    image:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=900&q=85',
    accent: 'from-rose-600/30 via-pink-500/20 to-transparent',
  },
  {
    id: '10',
    name: 'Alana Secret',
    handle: '@alanasecret',
    category: 'Mais Visitados',
    tag: 'Favorita dos Fãs',
    price: 'R$ 49,90/mês',
    views: '105.8k visitas',
    likes: '18.9k',
    image:
      'https://images.unsplash.com/photo-1513956589380-bad6acb9b9d4?auto=format&fit=crop&w=900&q=85',
    accent: 'from-pink-600/30 via-amber-500/15 to-transparent',
  },
];

export function HeroSpotlight() {
  return (
    <div className="relative w-full overflow-hidden py-4">
      <div className="mx-auto mb-4 flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
        <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1 text-xs font-semibold text-rose-300">
          <Flame className="h-3.5 w-3.5 text-rose-400" />
          Novos Usuários &amp; Criadores
        </div>
        <Link
          href="/explorar"
          className="text-xs font-medium text-zinc-400 transition hover:text-rose-400"
        >
          Ver todos →
        </Link>
      </div>
      {/* Edge fade masks */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#060508] to-transparent sm:w-28" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#060508] to-transparent sm:w-28" />

      {/* Continuous horizontal sliding track (10 models duplicated for seamless loop) */}
      <div className="flex w-max animate-marquee gap-5 hover:[animation-play-state:paused]">
        {[...SPOTLIGHT_MODELS, ...SPOTLIGHT_MODELS].map((model, idx) => (
          <Link
            key={`${model.id}-${idx}`}
            href="/explorar"
            className="group relative w-56 shrink-0 overflow-hidden rounded-3xl border border-white/15 bg-zinc-900/80 shadow-xl shadow-rose-950/30 transition duration-300 hover:-translate-y-1.5 hover:border-rose-500/60 hover:shadow-2xl hover:shadow-rose-600/25 sm:w-64"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden">
              <img
                src={model.image}
                alt={model.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060508] via-[#060508]/25 to-transparent" />

              {/* Top badge */}
              <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-black/60 px-2.5 py-1 text-[10px] font-semibold text-rose-200 backdrop-blur-md">
                  <Flame className="h-3 w-3 text-rose-400" />
                  Novo(a) por aqui
                </span>
              </div>

              {/* Bottom info */}
              <div className="absolute bottom-3 left-3 right-3 rounded-2xl border border-white/10 bg-black/60 p-3 backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <h3 className="truncate text-sm font-bold text-white">
                        {model.name}
                      </h3>
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    </div>
                    <p className="truncate text-[11px] text-zinc-400">{model.handle}</p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-rose-400">
                    {model.price}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-zinc-300">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3 w-3 text-rose-400" />
                    {model.views}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                    {model.likes}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

const CATEGORIES: Array<'Todos' | ShowcaseModel['category']> = [
  'Todos',
  'Mais Visitados',
  'Em Alta',
  'VIP',
  'Novidades',
];

export function TopModelsBanner() {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>('Todos');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = SPOTLIGHT_MODELS.filter((m) => {
    const matchesCategory =
      selectedCategory === 'Todos' || m.category === selectedCategory;
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      m.name.toLowerCase().includes(term) ||
      m.handle.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  });

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-10 2xl:max-w-[1520px]">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rose-400">
            <Star className="h-3.5 w-3.5 fill-rose-400" />
            Ranking em Tempo Real
          </div>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Modelos Mais Visitados
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Perfis em destaque com maior engajamento e conteúdos exclusivos liberados hoje.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {/* Quick search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar criadora ou @..."
              className="w-full rounded-full border border-white/10 bg-zinc-900/80 py-2 pl-9 pr-4 text-xs text-white placeholder:text-zinc-500 focus:border-rose-500/60 focus:outline-none sm:w-56"
            />
          </div>

          {/* Category filter pills */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-[0.98] ${
                  selectedCategory === cat
                    ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/25'
                    : 'border border-white/10 bg-zinc-900/70 text-zinc-300 hover:border-rose-500/40 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {filtered.map((model, idx) => (
          <Link
            key={model.id}
            href="/explorar"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/60 transition duration-300 hover:-translate-y-1.5 hover:border-rose-500/50 hover:shadow-2xl hover:shadow-rose-600/20"
          >
            <div className="relative aspect-[3/4] w-full overflow-hidden">
              <img
                src={model.image}
                alt={model.name}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />

              <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                <span className="text-rose-400">#{idx + 1}</span>
                <span>{model.category}</span>
              </div>

              <div className="absolute bottom-3 left-3 right-3">
                <div className="flex items-center gap-1">
                  <h3 className="text-base font-bold text-white">{model.name}</h3>
                  <ShieldCheck className="h-4 w-4 text-rose-400 shrink-0" />
                </div>
                <p className="text-xs text-zinc-400">{model.handle}</p>
                <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
                  <span className="font-semibold text-rose-400">{model.price}</span>
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <Eye className="h-3.5 w-3.5 text-rose-400" />
                    {model.views}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

const EXCLUSIVE_PACKS = [
  {
    id: 'p1',
    title: 'Ensaio Black Lace — 24 fotos + 3 vídeos',
    creator: 'Valentina Noir',
    price: 'R$ 39,90',
    image:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'p2',
    title: 'Bastidores VIP Hotel — 18 fotos sem corte',
    creator: 'Isabella Velvet',
    price: 'R$ 49,90',
    image:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=700&q=80',
  },
  {
    id: 'p3',
    title: 'Coleção Neon Night — 30 mídias HD',
    creator: 'Luna Rouge',
    price: 'R$ 29,90',
    image:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=700&q=80',
  },
];

export function ExclusivePacksSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rose-400">
            <Sparkles className="h-3.5 w-3.5" />
            Desbloqueio Imediato via Pix
          </div>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Packs Exclusivos em Alta
          </h2>
        </div>
        <Link
          href="/explorar"
          className="text-xs font-semibold text-rose-400 hover:underline"
        >
          Explorar todos →
        </Link>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        {EXCLUSIVE_PACKS.map((pack) => (
          <Link
            key={pack.id}
            href="/explorar"
            className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/60 transition duration-300 hover:-translate-y-1 hover:border-rose-500/50 hover:shadow-xl hover:shadow-rose-600/15"
          >
            <div className="relative aspect-video w-full overflow-hidden">
              <img
                src={pack.image}
                alt={pack.title}
                className="h-full w-full object-cover blur-[2px] brightness-75 transition duration-500 group-hover:scale-105 group-hover:blur-0 group-hover:brightness-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/30 to-transparent" />
              <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-rose-300 backdrop-blur-md">
                <Lock className="h-3 w-3" />
                Pack VIP
              </div>
              <div className="absolute bottom-3 left-3 right-3">
                <p className="text-xs font-medium text-rose-400">{pack.creator}</p>
                <h3 className="mt-0.5 text-sm font-bold text-white">{pack.title}</h3>
                <p className="mt-1.5 text-xs font-extrabold text-white">{pack.price}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}


interface StripSectionConfig {
  id: string;
  eyebrow: string;
  title: string;
  badgeText: (m: ShowcaseModel, idx: number) => string;
  metricText: (m: ShowcaseModel, idx: number) => string;
  models: ShowcaseModel[];
}

const EXTRA_SECTIONS: StripSectionConfig[] = [
  {
    id: 'mais-vendidos',
    eyebrow: 'Assinaturas & Packs',
    title: 'Mais vendidos',
    badgeText: (_m, idx) => `Top #${idx + 1} Vendas`,
    metricText: (_m, idx) => `${420 - idx * 45} vendas/sem`,
    models: [SPOTLIGHT_MODELS[0], SPOTLIGHT_MODELS[4], SPOTLIGHT_MODELS[1], SPOTLIGHT_MODELS[5]],
  },
  {
    id: 'top-influenciadores',
    eyebrow: 'Redes & Destaque',
    title: 'Top Influenciadores',
    badgeText: () => 'Influencer Verificada',
    metricText: (_m, idx) => `${850 - idx * 90}k seguidores`,
    models: [SPOTLIGHT_MODELS[1], SPOTLIGHT_MODELS[2], SPOTLIGHT_MODELS[9], SPOTLIGHT_MODELS[6]],
  },
  {
    id: 'mais-curtidas',
    eyebrow: 'Favoritas do Público',
    title: 'Com mais curtidas',
    badgeText: () => 'Mais Curtida',
    metricText: (m) => `${m.likes} curtidas`,
    models: [SPOTLIGHT_MODELS[0], SPOTLIGHT_MODELS[4], SPOTLIGHT_MODELS[8], SPOTLIGHT_MODELS[2]],
  },
  {
    id: 'maiores-promocoes',
    eyebrow: 'Ofertas por Tempo Limitado',
    title: 'Maiores promoções',
    badgeText: (_m, idx) => `${50 - idx * 10}% OFF`,
    metricText: (m) => m.price,
    models: [SPOTLIGHT_MODELS[7], SPOTLIGHT_MODELS[3], SPOTLIGHT_MODELS[6], SPOTLIGHT_MODELS[2]],
  },
  {
    id: 'mais-conteudos',
    eyebrow: 'Acervo Completo',
    title: 'Com mais conteúdos',
    badgeText: () => 'Acervo Gigante',
    metricText: (_m, idx) => `${680 - idx * 65} mídias`,
    models: [SPOTLIGHT_MODELS[5], SPOTLIGHT_MODELS[0], SPOTLIGHT_MODELS[8], SPOTLIGHT_MODELS[9]],
  },
];

export function ExtraDiscoverySections() {
  return (
    <div className="space-y-16 pb-20">
      {EXTRA_SECTIONS.map((section) => (
        <section key={section.id} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rose-400">
                <Sparkles className="h-3.5 w-3.5" />
                {section.eyebrow}
              </div>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                {section.title}
              </h2>
            </div>
            <Link
              href="/explorar"
              className="text-xs font-semibold text-rose-400 hover:underline"
            >
              Ver todos →
            </Link>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {section.models.map((model, idx) => (
              <Link
                key={`${section.id}-${model.id}`}
                href="/explorar"
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/60 transition duration-300 hover:-translate-y-1.5 hover:border-rose-500/50 hover:shadow-2xl hover:shadow-rose-600/20"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden">
                  <img
                    src={model.image}
                    alt={model.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />

                  <div className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-rose-200 backdrop-blur-md">
                    {section.badgeText(model, idx)}
                  </div>

                  <div className="absolute bottom-3 left-3 right-3">
                    <div className="flex items-center gap-1">
                      <h3 className="text-base font-bold text-white">{model.name}</h3>
                      <ShieldCheck className="h-4 w-4 shrink-0 text-rose-400" />
                    </div>
                    <p className="text-xs text-zinc-400">{model.handle}</p>
                    <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-2 text-xs">
                      <span className="font-semibold text-rose-400">{model.price}</span>
                      <span className="font-medium text-zinc-300">
                        {section.metricText(model, idx)}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}


const STYLE_TAGS = [
  'Todas',
  'Lingerie',
  'Ensaios Artísticos',
  'VIP',
  'Bastidores',
  'Fitness',
  'Chat Privado',
];

const PRICE_FILTERS = [
  { label: 'Qualquer preço', max: Infinity },
  { label: 'Até R$ 39,90', max: 39.9 },
  { label: 'Até R$ 49,90', max: 49.9 },
  { label: 'VIP R$ 50+', max: 999 },
];

function parsePrice(priceStr: string): number {
  const match = priceStr.match(/[\d,]+/);
  if (!match) return 0;
  return Number(match[0].replace(',', '.'));
}

export function CategoryExplorerSection() {
  const [selectedTag, setSelectedTag] = useState('Todas');
  const [selectedPrice, setSelectedPrice] = useState('Qualquer preço');

  const priceRule = PRICE_FILTERS.find((p) => p.label === selectedPrice) ?? PRICE_FILTERS[0];

  const filtered = SPOTLIGHT_MODELS.filter((m, idx) => {
    const price = parsePrice(m.price);
    const matchesPrice =
      selectedPrice === 'VIP R$ 50+'
        ? price >= 50
        : price <= priceRule.max;
    const matchesTag =
      selectedTag === 'Todas' ||
      (selectedTag === 'VIP' && m.category === 'VIP') ||
      (selectedTag === 'Lingerie' && idx % 2 === 0) ||
      (selectedTag === 'Ensaios Artísticos' && idx % 3 === 0) ||
      (selectedTag === 'Bastidores' && idx % 2 === 1) ||
      (selectedTag === 'Fitness' && idx % 4 === 0) ||
      (selectedTag === 'Chat Privado' && idx % 3 === 1);
    return matchesPrice && matchesTag;
  });

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-10 2xl:max-w-[1520px]">
      <div className="rounded-3xl border border-white/10 bg-zinc-900/40 p-6 backdrop-blur-xl sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-rose-400">
              <Sparkles className="h-3.5 w-3.5" />
              Descoberta Personalizada
            </div>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Explore por Estilo &amp; Faixa de Preço
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRICE_FILTERS.map((pf) => (
              <button
                key={pf.label}
                type="button"
                onClick={() => setSelectedPrice(pf.label)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  selectedPrice === pf.label
                    ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                    : 'border border-white/10 bg-zinc-950/70 text-zinc-300 hover:border-amber-400/40 hover:text-white'
                }`}
              >
                {pf.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {STYLE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedTag === tag
                  ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/25'
                  : 'border border-white/10 bg-zinc-950/60 text-zinc-300 hover:border-rose-500/40 hover:text-white'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((model) => (
            <Link
              key={`style-${model.id}`}
              href="/explorar"
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/70 transition duration-300 hover:-translate-y-1 hover:border-rose-500/50 hover:shadow-xl hover:shadow-rose-600/15"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden">
                <img
                  src={model.image}
                  alt={model.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3">
                  <div className="flex items-center gap-1">
                    <h3 className="truncate text-sm font-bold text-white">{model.name}</h3>
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="font-semibold text-rose-400">{model.price}</span>
                    <span className="text-zinc-400">{model.views}</span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

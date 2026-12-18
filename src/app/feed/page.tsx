import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { ProtectedMedia } from '@/components/ProtectedMedia';
import { Compass } from 'lucide-react';

async function FeedContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: subs } = await supabase
    .from('subscriptions')
    .select('creator_id')
    .eq('fan_id', user.id)
    .eq('status', 'active')
    .gt('expires_at', new Date().toISOString());

  const creatorIds = subs?.map((s) => s.creator_id) ?? [];

  let posts: Array<{
    id: string;
    texto: string | null;
    created_at: string;
    creator_profiles: { nome: string; slug: string } | null;
    post_media: Array<{ id: string; storage_path: string; tipo: 'image' | 'video' }>;
  }> = [];

  if (creatorIds.length > 0) {
    const { data } = await supabase
      .from('posts')
      .select('id, texto, created_at, creator_profiles(nome, slug), post_media(id, storage_path, tipo)')
      .in('creator_id', creatorIds)
      .eq('moderation_status', 'approved')
      .order('created_at', { ascending: false })
      .limit(30);

    posts = (data as unknown as typeof posts) ?? [];
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="text-2xl font-bold text-white">Seu Feed</h1>

        {posts.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-10 text-center">
            <Compass className="mx-auto h-8 w-8 text-rose-500" />
            <p className="mt-3 text-sm text-zinc-400">
              Você ainda não tem assinaturas ativas ou publicações no feed.
            </p>
            <Link
              href="/explorar"
              className="mt-5 inline-block rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition"
            >
              Explorar criadores
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {posts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5"
              >
                <div className="flex items-center justify-between">
                  <Link
                    href={`/${post.creator_profiles?.slug ?? ''}`}
                    className="font-semibold text-white hover:text-rose-400"
                  >
                    {post.creator_profiles?.nome ?? 'Criador(a)'}
                  </Link>
                  <span className="text-xs text-zinc-500">
                    {new Date(post.created_at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                {post.texto && (
                  <p className="mt-3 text-sm text-zinc-200 whitespace-pre-line">
                    {post.texto}
                  </p>
                )}
                {post.post_media?.map((m) => (
                  <ProtectedMedia
                    key={m.id}
                    path={m.storage_path}
                    tipo={m.tipo}
                    postId={post.id}
                  />
                ))}
              </article>
            ))}
          </div>
        )}
      </main>
  );
}

export default function FeedPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-sm text-zinc-400">
            Carregando feed...
          </div>
        }
      >
        <FeedContent />
      </Suspense>
    </div>
  );
}

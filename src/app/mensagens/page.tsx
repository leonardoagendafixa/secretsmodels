import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { ChatClient } from '@/components/ChatClient';

async function MensagensContent({
  searchParams,
}: {
  searchParams: Promise<{ creator?: string; c?: string }>;
}) {
  const { creator, c } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Se ?creator=<id> foi passado, criar ou abrir conversa
  if (creator && creator !== user.id) {
    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('fan_id', user.id)
      .eq('creator_id', creator)
      .maybeSingle();

    if (existing) {
      redirect(`/mensagens?c=${existing.id}`);
    } else {
      const { data: created } = await supabase
        .from('conversations')
        .insert({ fan_id: user.id, creator_id: creator })
        .select('id')
        .single();
      if (created) {
        redirect(`/mensagens?c=${created.id}`);
      }
    }
  }

  const { data: conversations } = await supabase
    .from('conversations')
    .select('id, fan_id, creator_id, last_message_at, creator_profiles(nome, slug)')
    .or(`fan_id.eq.${user.id},creator_id.eq.${user.id}`)
    .order('last_message_at', { ascending: false });

  const activeConv =
    conversations?.find((conv) => conv.id === c) ?? conversations?.[0] ?? null;

  let messages: Array<{
    id: string;
    sender_id: string;
    texto: string | null;
    is_paid: boolean;
    preco_centavos: number;
    created_at: string;
  }> = [];
  let customRequests: Array<{
    id: string;
    descricao: string;
    preco_centavos: number | null;
    status: string;
  }> = [];

  if (activeConv) {
    const { data: msgs } = await supabase
      .from('messages')
      .select('id, sender_id, texto, is_paid, preco_centavos, created_at')
      .eq('conversation_id', activeConv.id)
      .order('created_at', { ascending: true });
    messages = msgs ?? [];

    const { data: reqs } = await supabase
      .from('custom_requests')
      .select('id, descricao, preco_centavos, status')
      .eq('conversation_id', activeConv.id)
      .order('created_at', { ascending: false });
    customRequests = reqs ?? [];
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid gap-6 md:grid-cols-[280px_1fr]">
          {/* Lista de Conversas */}
          <aside className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-3">
            <h1 className="px-2 py-2 text-sm font-bold text-white">Conversas</h1>
            {!conversations || conversations.length === 0 ? (
              <p className="px-2 py-4 text-xs text-zinc-500">
                Nenhuma conversa ainda.
              </p>
            ) : (
              <div className="mt-2 space-y-1">
                {conversations.map((conv) => {
                  const cp = conv.creator_profiles as unknown as {
                    nome: string;
                  } | null;
                  const isActive = conv.id === activeConv?.id;
                  return (
                    <Link
                      key={conv.id}
                      href={`/mensagens?c=${conv.id}`}
                      className={`block rounded-xl px-3 py-2.5 text-sm transition ${
                        isActive
                          ? 'bg-rose-600/15 text-rose-300 font-semibold'
                          : 'text-zinc-300 hover:bg-zinc-900'
                      }`}
                    >
                      {cp?.nome ?? 'Conversa'}
                    </Link>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Área do Chat */}
          <div>
            {activeConv ? (
              <ChatClient
                conversationId={activeConv.id}
                currentUserId={user.id}
                creatorId={activeConv.creator_id}
                creatorName={
                  (
                    activeConv.creator_profiles as unknown as {
                      nome: string;
                    } | null
                  )?.nome ?? 'Criador(a)'
                }
                isCreator={activeConv.creator_id === user.id}
                initialMessages={messages}
                initialCustomRequests={customRequests}
              />
            ) : (
              <div className="flex h-64 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/30 text-sm text-zinc-500">
                Selecione uma conversa para começar.
              </div>
            )}
          </div>
        </div>
      </main>
  );
}

export default function MensagensPage({
  searchParams,
}: {
  searchParams: Promise<{ creator?: string; c?: string }>;
}) {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-zinc-400">
            Carregando mensagens...
          </div>
        }
      >
        <MensagensContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

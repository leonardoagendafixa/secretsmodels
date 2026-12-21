import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';

async function SuporteContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  async function createTicket(formData: FormData) {
    'use server';
    const sb = await createClient();
    const {
      data: { user: u },
    } = await sb.auth.getUser();
    if (!u) return;

    await sb.from('support_tickets').insert({
      user_id: u.id,
      assunto: String(formData.get('assunto') ?? ''),
      mensagem: String(formData.get('mensagem') ?? ''),
    });
    redirect('/suporte');
  }

  const { data: tickets } = await supabase
    .from('support_tickets')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Suporte e Denúncias</h1>
          <p className="text-sm text-zinc-400">
            Abra um chamado de suporte ou reporte vazamentos e violações.
          </p>
        </div>

        <form
          action={createTicket}
          className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6"
        >
          <h2 className="text-base font-bold text-white">Novo Chamado</h2>
          {!user && (
            <input
              type="email"
              name="email"
              required
              placeholder="Seu e-mail para retorno"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 focus:border-rose-500 focus:outline-none"
            />
          )}
          <input
            type="text"
            name="assunto"
            required
            placeholder="Assunto"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 focus:border-rose-500 focus:outline-none"
          />
          <textarea
            name="mensagem"
            rows={4}
            required
            placeholder="Descreva sua solicitação ou denúncia..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-100 focus:border-rose-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-500 transition"
          >
            Enviar Chamado
          </button>
        </form>

        <section className="space-y-3">
          <h2 className="text-base font-bold text-white">Meus Chamados</h2>
          {!tickets || tickets.length === 0 ? (
            <p className="text-sm text-zinc-500">Nenhum chamado aberto.</p>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-white">{t.assunto}</h3>
                  <span className="text-xs uppercase text-rose-400">{t.status}</span>
                </div>
                <p className="mt-2 text-sm text-zinc-400">{t.mensagem}</p>
              </div>
            ))
          )}
        </section>
      </main>
  );
}

export default function SuportePage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-zinc-400">
            Carregando suporte...
          </div>
        }
      >
        <SuporteContent />
      </Suspense>
    </div>
  );
}

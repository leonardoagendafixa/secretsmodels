import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { formatBRL } from '@/lib/format';
import { Shield, FileCheck, Banknote, AlertTriangle, LifeBuoy } from 'lucide-react';

async function AdminContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') redirect('/');

  const [{ count: kycPendentes }, { count: saquesPendentes }, { count: denunciasAbertas }, { count: ticketsAbertos }, { data: settings }] =
    await Promise.all([
      supabase.from('kyc_documents').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('withdrawals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      supabase.from('settings').select('*').eq('id', 1).single(),
    ]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-amber-400" />
          <h1 className="text-2xl font-bold text-white">Painel Administrativo</h1>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>KYC Pendentes</span>
              <FileCheck className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{kycPendentes ?? 0}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Saques Pendentes</span>
              <Banknote className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{saquesPendentes ?? 0}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Denúncias Abertas</span>
              <AlertTriangle className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{denunciasAbertas ?? 0}</p>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Chamados de Suporte</span>
              <LifeBuoy className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{ticketsAbertos ?? 0}</p>
          </div>
        </div>

        {settings && (
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="text-base font-bold text-white">Configurações Atuais</h2>
            <div className="mt-4 grid gap-4 text-sm text-zinc-300 sm:grid-cols-3">
              <div>
                <span className="text-xs text-zinc-500">Comissão da Plataforma</span>
                <p className="font-semibold">{settings.platform_fee_percent}%</p>
              </div>
              <div>
                <span className="text-xs text-zinc-500">Mínimo de Saque</span>
                <p className="font-semibold">{formatBRL(settings.min_withdrawal_cents)}</p>
              </div>
              <div>
                <span className="text-xs text-zinc-500">Retenção Cartão / Pix</span>
                <p className="font-semibold">
                  {settings.card_retention_days}d / {settings.pix_retention_days}d
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
  );
}

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <Suspense
        fallback={
          <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-zinc-400">
            Carregando painel admin...
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}

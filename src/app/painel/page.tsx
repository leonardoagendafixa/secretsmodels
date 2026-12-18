import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { formatBRL } from '@/lib/format';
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
          {creator.codigo_afiliado && (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-300">
              Código de afiliado:{' '}
              <strong className="text-rose-400">{creator.codigo_afiliado}</strong>
            </div>
          )}
        </div>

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

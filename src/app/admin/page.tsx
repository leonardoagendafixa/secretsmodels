import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Navbar } from '@/components/Navbar';
import { formatBRL } from '@/lib/format';
import { Shield, FileCheck, Banknote, AlertTriangle, LifeBuoy, Settings } from 'lucide-react';

export const instant = false;

export default async function AdminPage() {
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

  const [
    { data: kycs },
    { data: withdrawals },
    { data: reports },
    { data: tickets },
    { data: settings },
    { data: users },
    { data: orders },
  ] = await Promise.all([
    supabase
      .from('kyc_documents')
      .select('id, creator_id, full_name, cpf, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: true }),
    supabase
      .from('withdrawals')
      .select('id, creator_id, valor_centavos, taxa_centavos, chave_pix, cpf_titular, created_at')
      .eq('status', 'pending')
      .order('created_at', { ascending: true }),
    supabase
      .from('reports')
      .select('id, target_type, motivo, detalhes, created_at')
      .eq('status', 'open')
      .order('created_at', { ascending: false }),
    supabase
      .from('support_tickets')
      .select('id, assunto, mensagem, created_at')
      .eq('status', 'open')
      .order('created_at', { ascending: true }),
    supabase.from('settings').select('*').eq('id', 1).single(),
    supabase
      .from('profiles')
      .select('id, username, display_name, role, status, created_at')
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('orders')
      .select('id, order_nsu, tipo, valor_centavos, forma_pagamento, status, created_at')
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const faturamentoBruto = (orders ?? [])
    .filter((o) => o.status === 'paid')
    .reduce((acc, o) => acc + o.valor_centavos, 0);
  const receitaPlataforma = Math.round(
    (faturamentoBruto * Number(settings?.platform_fee_percent ?? 20)) / 100
  );

  return (
    <div className="min-h-screen bg-zinc-950">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        <div className="flex items-center gap-3">
          <Shield className="h-6 w-6 text-amber-400" />
          <h1 className="text-2xl font-bold text-white">Painel Super Admin</h1>
        </div>

        {/* Resumo */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>KYC Pendentes</span>
              <FileCheck className="h-4 w-4 text-amber-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{kycs?.length ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Saques Pendentes</span>
              <Banknote className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{withdrawals?.length ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Denúncias Abertas</span>
              <AlertTriangle className="h-4 w-4 text-rose-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{reports?.length ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Chamados de Suporte</span>
              <LifeBuoy className="h-4 w-4 text-sky-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{tickets?.length ?? 0}</p>
          </div>
        </div>

        {/* KYC Pendentes */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="text-base font-bold text-white">Verificações KYC Pendentes</h2>
          {!kycs || kycs.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Nenhum KYC pendente.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {kycs.map((k) => (
                <div
                  key={k.id}
                  className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-sm">
                    <p className="font-semibold text-white">{k.full_name}</p>
                    <p className="text-xs text-zinc-400">CPF: {k.cpf}</p>
                  </div>
                  <div className="flex gap-2">
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="kyc_approve" />
                      <input type="hidden" name="kycId" value={k.id} />
                      <input type="hidden" name="creatorId" value={k.creator_id} />
                      <button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500">
                        Aprovar
                      </button>
                    </form>
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="kyc_reject" />
                      <input type="hidden" name="kycId" value={k.id} />
                      <input type="hidden" name="creatorId" value={k.creator_id} />
                      <input type="hidden" name="reason" value="Documento ilegível" />
                      <button className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500">
                        Recusar
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Saques Pendentes */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <h2 className="text-base font-bold text-white">Saques Pix Pendentes</h2>
          {!withdrawals || withdrawals.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Nenhum saque pendente.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {withdrawals.map((w) => (
                <div
                  key={w.id}
                  className="flex flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="text-sm">
                    <p className="font-semibold text-emerald-400">
                      {formatBRL(w.valor_centavos)} (Taxa: {formatBRL(w.taxa_centavos)})
                    </p>
                    <p className="text-xs text-zinc-400">
                      Pix: {w.chave_pix} • CPF: {w.cpf_titular}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="withdrawal_pay" />
                      <input type="hidden" name="withdrawalId" value={w.id} />
                      <button className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500">
                        Marcar como Pago
                      </button>
                    </form>
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="withdrawal_reject" />
                      <input type="hidden" name="withdrawalId" value={w.id} />
                      <button className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500">
                        Recusar
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Configurações Globais */}
        {settings && (
          <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Settings className="h-4 w-4 text-amber-400" />
              Configurações da Plataforma
            </h2>
            <form
              action="/api/admin"
              method="POST"
              className="mt-4 grid gap-4 sm:grid-cols-4 items-end"
            >
              <input type="hidden" name="action" value="update_settings" />
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Comissão (%)</label>
                <input
                  type="number"
                  step="0.5"
                  name="platformFee"
                  defaultValue={settings.platform_fee_percent}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Saque Mínimo (R$)</label>
                <input
                  type="number"
                  step="1"
                  name="minWithdrawal"
                  defaultValue={settings.min_withdrawal_cents / 100}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Retenção Cartão (dias)</label>
                <input
                  type="number"
                  name="cardRetention"
                  defaultValue={settings.card_retention_days}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Afiliados (%)</label>
                <input
                  type="number"
                  step="0.5"
                  name="affiliatePercent"
                  defaultValue={settings.affiliate_commission_percent}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Duração Afiliado (dias)</label>
                <input
                  type="number"
                  name="affiliateDays"
                  defaultValue={settings.affiliate_duration_days}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 transition"
              >
                Salvar
              </button>
            </form>
          </section>
        )}

        {/* Controle Financeiro & Estornos */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base font-bold text-white">Controle Financeiro & Pedidos</h2>
            <div className="flex gap-4 text-xs">
              <span className="text-zinc-400">
                Bruto: <strong className="text-white">{formatBRL(faturamentoBruto)}</strong>
              </span>
              <span className="text-zinc-400">
                Receita Plataforma: <strong className="text-emerald-400">{formatBRL(receitaPlataforma)}</strong>
              </span>
            </div>
          </div>
          {!orders || orders.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Nenhum pedido registrado.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 text-zinc-400">
                  <tr>
                    <th className="py-2">Tipo</th>
                    <th className="py-2">Valor</th>
                    <th className="py-2">Método</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60 text-zinc-200">
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 uppercase">{o.tipo}</td>
                      <td className="py-2.5 font-semibold">{formatBRL(o.valor_centavos)}</td>
                      <td className="py-2.5 uppercase">{o.forma_pagamento ?? '-'}</td>
                      <td className="py-2.5 uppercase">{o.status}</td>
                      <td className="py-2.5">
                        {o.status === 'paid' && (
                          <form action="/api/admin" method="POST">
                            <input type="hidden" name="action" value="refund_order" />
                            <input type="hidden" name="orderId" value={o.id} />
                            <button className="rounded-lg bg-rose-600/20 px-2.5 py-1 text-rose-300 hover:bg-rose-600/30">
                              Estornar
                            </button>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Gestão de Usuários (Adicionar Manualmente & Bloquear) */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 space-y-6">
          <h2 className="text-base font-bold text-white">Gestão de Usuários</h2>

          <form
            action="/api/admin"
            method="POST"
            className="grid gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-6 items-end"
          >
            <input type="hidden" name="action" value="create_user" />
            <input
              type="email"
              name="email"
              required
              placeholder="E-mail"
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="password"
              name="password"
              required
              placeholder="Senha"
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              name="username"
              required
              placeholder="@usuario"
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
            <input
              type="text"
              name="displayName"
              placeholder="Nome"
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            />
            <select
              name="role"
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
            >
              <option value="creator">Criador(a)</option>
              <option value="fan">Fã</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Adicionar
            </button>
          </form>

          <div className="space-y-2">
            {(users ?? []).map((u) => (
              <div
                key={u.id}
                className="flex flex-col gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-3 sm:flex-row sm:items-center sm:justify-between text-xs"
              >
                <div>
                  <span className="font-semibold text-white">{u.display_name ?? u.username}</span>{' '}
                  <span className="text-zinc-500">@{u.username}</span> •{' '}
                  <span className="uppercase text-rose-400">{u.role}</span> •{' '}
                  <span className="uppercase text-zinc-400">{u.status}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {u.role === 'creator' && (
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="toggle_verified" />
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="verify" value="true" />
                      <button className="rounded-lg bg-sky-600/20 px-2.5 py-1 text-sky-300 hover:bg-sky-600/30">
                        Dar Selo
                      </button>
                    </form>
                  )}
                  {u.role === 'creator' && (
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="toggle_verified" />
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="verify" value="false" />
                      <button className="rounded-lg bg-zinc-800 px-2.5 py-1 text-zinc-300 hover:bg-zinc-700">
                        Remover Selo
                      </button>
                    </form>
                  )}
                  {u.status !== 'active' && (
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="user_status" />
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="status" value="active" />
                      <button className="rounded-lg bg-emerald-600/20 px-2.5 py-1 text-emerald-300">
                        Reativar
                      </button>
                    </form>
                  )}
                  {u.status === 'active' && (
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="user_status" />
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="status" value="suspended" />
                      <button className="rounded-lg bg-amber-600/20 px-2.5 py-1 text-amber-300">
                        Suspender
                      </button>
                    </form>
                  )}
                  {u.status !== 'banned' && (
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="user_status" />
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="status" value="banned" />
                      <button className="rounded-lg bg-rose-600/20 px-2.5 py-1 text-rose-300">
                        Banir
                      </button>
                    </form>
                  )}
                  {u.id !== user.id && (
                    <form action="/api/admin" method="POST">
                      <input type="hidden" name="action" value="delete_user" />
                      <input type="hidden" name="userId" value={u.id} />
                      <button className="rounded-lg bg-red-600/25 px-2.5 py-1 text-red-300 hover:bg-red-600/40">
                        Excluir
                      </button>
                    </form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

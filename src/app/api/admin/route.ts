import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') return null;
  return user;
}

export async function POST(request: NextRequest) {
  const adminUser = await requireAdmin();
  if (!adminUser) {
    return NextResponse.json({ error: 'Acesso negado.' }, { status: 403 });
  }

  const formData = await request.formData();
  const action = String(formData.get('action') ?? '');
  const admin = createAdminClient();
  const now = new Date().toISOString();

  if (action === 'kyc_approve' || action === 'kyc_reject') {
    const kycId = String(formData.get('kycId') ?? '');
    const creatorId = String(formData.get('creatorId') ?? '');
    const reason = String(formData.get('reason') ?? '');
    const status = action === 'kyc_approve' ? 'approved' : 'rejected';

    await admin
      .from('kyc_documents')
      .update({
        status,
        rejection_reason: status === 'rejected' ? reason : null,
        reviewed_by: adminUser.id,
        reviewed_at: now,
      })
      .eq('id', kycId);

    await admin
      .from('creator_profiles')
      .update({ kyc_status: status, updated_at: now })
      .eq('id', creatorId);
  } else if (action === 'withdrawal_pay' || action === 'withdrawal_reject') {
    const withdrawalId = String(formData.get('withdrawalId') ?? '');
    const reason = String(formData.get('reason') ?? '');

    const { data: w } = await admin
      .from('withdrawals')
      .select('*')
      .eq('id', withdrawalId)
      .single();

    if (w && w.status === 'pending') {
      if (action === 'withdrawal_pay') {
        await admin
          .from('withdrawals')
          .update({
            status: 'paid',
            processed_by: adminUser.id,
            processed_at: now,
          })
          .eq('id', withdrawalId);

        await admin.from('ledger_entries').insert({
          creator_id: w.creator_id,
          bruto_centavos: -w.valor_centavos,
          taxa_plataforma_centavos: 0,
          liquido_centavos: -w.valor_centavos,
          tipo: 'saque',
          motivo: `Saque Pix pago (${w.chave_pix})`,
          status: 'paid',
          available_at: now,
        });

        if (w.taxa_centavos > 0) {
          await admin.from('ledger_entries').insert({
            creator_id: w.creator_id,
            bruto_centavos: -w.taxa_centavos,
            taxa_plataforma_centavos: 0,
            liquido_centavos: -w.taxa_centavos,
            tipo: 'taxa_saque',
            motivo: 'Taxa de saque adicional no dia',
            status: 'paid',
            available_at: now,
          });
        }
      } else {
        await admin
          .from('withdrawals')
          .update({
            status: 'rejected',
            motivo_recusa: reason || 'Recusado pelo administrador',
            processed_by: adminUser.id,
            processed_at: now,
          })
          .eq('id', withdrawalId);
      }
    }
  } else if (action === 'ticket_resolve') {
    const ticketId = String(formData.get('ticketId') ?? '');
    const resposta = String(formData.get('resposta') ?? '');
    await admin
      .from('support_tickets')
      .update({
        status: 'resolved',
        resposta_admin: resposta,
        updated_at: now,
      })
      .eq('id', ticketId);
  } else if (action === 'report_resolve') {
    const reportId = String(formData.get('reportId') ?? '');
    await admin
      .from('reports')
      .update({
        status: 'resolved',
        resolved_by: adminUser.id,
        resolved_at: now,
      })
      .eq('id', reportId);
  } else if (action === 'update_settings') {
    await admin
      .from('settings')
      .update({
        platform_fee_percent: Number(formData.get('platformFee') ?? 20),
        affiliate_commission_percent: Number(formData.get('affiliatePercent') ?? 5),
        affiliate_duration_days: Number(formData.get('affiliateDays') ?? 90),
        min_withdrawal_cents: Math.round(Number(formData.get('minWithdrawal') ?? 30) * 100),
        card_retention_days: Number(formData.get('cardRetention') ?? 15),
        updated_at: now,
      })
      .eq('id', 1);
  } else if (action === 'user_status') {
    const userId = String(formData.get('userId') ?? '');
    const status = String(formData.get('status') ?? 'active') as 'active' | 'suspended' | 'banned';
    await admin.from('profiles').update({ status, updated_at: now }).eq('id', userId);
    await admin.from('creator_profiles').update({ status, updated_at: now }).eq('id', userId);
  } else if (action === 'delete_user') {
    const userId = String(formData.get('userId') ?? '');
    if (userId && userId !== adminUser.id) {
      await admin.auth.admin.deleteUser(userId);
    }
  } else if (action === 'toggle_verified') {
    const userId = String(formData.get('userId') ?? '');
    const verify = formData.get('verify') === 'true';
    await admin
      .from('creator_profiles')
      .update({
        kyc_status: verify ? 'approved' : 'not_submitted',
        updated_at: now,
      })
      .eq('id', userId);
  } else if (action === 'create_user') {
    const email = String(formData.get('email') ?? '').trim();
    const password = String(formData.get('password') ?? '');
    const username = String(formData.get('username') ?? '').trim().toLowerCase();
    const displayName = String(formData.get('displayName') ?? username).trim();
    const role = String(formData.get('role') ?? 'creator') as 'fan' | 'creator' | 'admin';

    if (email && password && username) {
      await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          role,
          username,
          display_name: displayName,
          is_adult_confirmed: true,
          accepted_terms_at: now,
        },
      });
    }
  } else if (action === 'refund_order') {
    const orderId = String(formData.get('orderId') ?? '');
    const reason = String(formData.get('reason') ?? 'Estorno administrativo');
    const { data: order } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .eq('status', 'paid')
      .single();

    if (order) {
      await admin.from('orders').update({ status: 'refunded', updated_at: now }).eq('id', orderId);
      await admin.from('ledger_entries').insert({
        creator_id: order.creator_id,
        order_id: order.id,
        bruto_centavos: -order.valor_centavos,
        taxa_plataforma_centavos: 0,
        liquido_centavos: -order.valor_centavos,
        tipo: 'estorno',
        motivo: reason,
        status: 'available',
        available_at: now,
      });
    }
  }

  return NextResponse.redirect(new URL('/admin', request.url), 303);
}

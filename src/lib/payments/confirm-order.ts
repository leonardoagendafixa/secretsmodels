import { createAdminClient } from '@/lib/supabase/admin';

export async function confirmOrderIdempotent(
  orderNsu: string,
  paymentMethod: 'pix' | 'card'
): Promise<{ confirmed: boolean; alreadyPaid?: boolean }> {
  const admin = createAdminClient();

  const { data: order } = await admin
    .from('orders')
    .select('*')
    .eq('order_nsu', orderNsu)
    .single();

  if (!order) {
    return { confirmed: false };
  }

  if (order.status === 'paid') {
    return { confirmed: true, alreadyPaid: true };
  }

  const now = new Date();
  const { error: updateError } = await admin
    .from('orders')
    .update({
      status: 'paid',
      forma_pagamento: paymentMethod,
      paid_at: now.toISOString(),
      updated_at: now.toISOString(),
    })
    .eq('id', order.id)
    .eq('status', 'pending');

  if (updateError) {
    return { confirmed: false };
  }

  // Buscar configurações globais
  const { data: settings } = await admin
    .from('settings')
    .select('*')
    .eq('id', 1)
    .single();

  const feePercent = Number(settings?.platform_fee_percent ?? 20);
  const retentionDays =
    paymentMethod === 'pix'
      ? Number(settings?.pix_retention_days ?? 0)
      : Number(settings?.card_retention_days ?? 15);

  const availableAt = new Date(now.getTime() + retentionDays * 86400_000);
  const ledgerStatus = retentionDays === 0 ? 'available' : 'pending';

  const bruto = order.valor_centavos;
  const taxaPlataforma = Math.round((bruto * feePercent) / 100);
  const liquido = bruto - taxaPlataforma;

  // Lançamento no extrato da criadora
  await admin.from('ledger_entries').insert({
    creator_id: order.creator_id,
    order_id: order.id,
    bruto_centavos: bruto,
    taxa_plataforma_centavos: taxaPlataforma,
    liquido_centavos: liquido,
    tipo: 'venda',
    motivo: `Venda (${order.tipo}) via ${paymentMethod.toUpperCase()}`,
    status: ledgerStatus,
    available_at: availableAt.toISOString(),
  });

  // Comissão de afiliado (se houver indicação ativa)
  const { data: referral } = await admin
    .from('referrals')
    .select('referrer_creator_id, expires_at')
    .eq('referred_creator_id', order.creator_id)
    .gt('expires_at', now.toISOString())
    .maybeSingle();

  if (referral) {
    const affiliatePercent = Number(settings?.affiliate_commission_percent ?? 5);
    const comissao = Math.round((bruto * affiliatePercent) / 100);
    if (comissao > 0) {
      await admin.from('ledger_entries').insert({
        creator_id: referral.referrer_creator_id,
        order_id: order.id,
        bruto_centavos: comissao,
        taxa_plataforma_centavos: 0,
        liquido_centavos: comissao,
        tipo: 'comissao_afiliado',
        motivo: `Comissão de afiliado (${affiliatePercent}%)`,
        status: ledgerStatus,
        available_at: availableAt.toISOString(),
      });
    }
  }

  // Liberação de acesso por tipo
  if (order.tipo === 'subscription') {
    const plano = (order.metadata?.plano as '1_month' | '3_months' | '6_months') || '1_month';
    const months = plano === '6_months' ? 6 : plano === '3_months' ? 3 : 1;

    const { data: existingSub } = await admin
      .from('subscriptions')
      .select('id, expires_at, status')
      .eq('fan_id', order.comprador_id)
      .eq('creator_id', order.creator_id)
      .maybeSingle();

    const baseDate =
      existingSub && existingSub.status === 'active' && new Date(existingSub.expires_at) > now
        ? new Date(existingSub.expires_at)
        : now;

    const newExpiresAt = new Date(baseDate);
    newExpiresAt.setMonth(newExpiresAt.getMonth() + months);

    await admin.from('subscriptions').upsert(
      {
        fan_id: order.comprador_id,
        creator_id: order.creator_id,
        plano,
        starts_at: now.toISOString(),
        expires_at: newExpiresAt.toISOString(),
        status: 'active',
        expiry_notified_at: null,
        updated_at: now.toISOString(),
      },
      { onConflict: 'fan_id,creator_id' }
    );
  } else if (order.tipo === 'pack') {
    await admin.from('purchases').insert({
      fan_id: order.comprador_id,
      order_id: order.id,
      item_type: 'pack',
      pack_id: order.reference_id,
    });
  } else if (order.tipo === 'message_media') {
    await admin.from('purchases').insert({
      fan_id: order.comprador_id,
      order_id: order.id,
      item_type: 'message_media',
      message_id: order.reference_id,
    });
  } else if (order.tipo === 'custom') {
    await admin.from('purchases').insert({
      fan_id: order.comprador_id,
      order_id: order.id,
      item_type: 'custom',
      custom_request_id: order.reference_id,
    });
    if (order.reference_id) {
      await admin
        .from('custom_requests')
        .update({ status: 'paid', updated_at: now.toISOString() })
        .eq('id', order.reference_id);
    }
  } else if (order.tipo === 'live') {
    await admin.from('purchases').insert({
      fan_id: order.comprador_id,
      order_id: order.id,
      item_type: 'live',
      live_id: order.reference_id,
    });
  } else if (order.tipo === 'tip') {
    await admin.from('tips').insert({
      fan_id: order.comprador_id,
      creator_id: order.creator_id,
      order_id: order.id,
      valor_centavos: bruto,
      mensagem: (order.metadata?.mensagem as string) ?? null,
    });
  }

  return { confirmed: true };
}

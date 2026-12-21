import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { calculatePlanPriceCents } from '@/lib/format';
import { getPaymentProvider } from '@/lib/payments/infinitepay';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const referer = request.headers.get('referer');
    const loginUrl = new URL('/login', request.url);
    if (referer) {
      try {
        const refPath = new URL(referer).pathname;
        if (refPath && refPath !== '/login') {
          loginUrl.searchParams.set('redirect', refPath);
        }
      } catch {}
    }
    return NextResponse.redirect(loginUrl, 303);
  }

  const contentType = request.headers.get('content-type') || '';
  let body: Record<string, string> = {};

  if (contentType.includes('application/json')) {
    body = await request.json();
  } else {
    const formData = await request.formData();
    formData.forEach((value, key) => {
      body[key] = String(value);
    });
  }

  const tipo = body.tipo as 'subscription' | 'pack' | 'tip' | 'message_media' | 'custom' | 'live';
  const creatorId = body.creatorId;
  const referenceId = body.referenceId || null;

  if (!tipo || !creatorId) {
    return NextResponse.json({ error: 'Dados de checkout inválidos.' }, { status: 400 });
  }

  const admin = createAdminClient();
  let amountCents = 0;
  let description = 'SecretsModels';
  const metadata: Record<string, unknown> = {};

  if (tipo === 'subscription') {
    const plano = (body.plano as '1_month' | '3_months' | '6_months') || '1_month';
    const { data: creator } = await admin
      .from('creator_profiles')
      .select('nome, preco_mensal_centavos, desconto_3_meses_percent, desconto_6_meses_percent')
      .eq('id', creatorId)
      .single();

    if (!creator) {
      return NextResponse.json({ error: 'Criador não encontrado.' }, { status: 404 });
    }

    const months = plano === '6_months' ? 6 : plano === '3_months' ? 3 : 1;
    const discount =
      plano === '6_months'
        ? creator.desconto_6_meses_percent
        : plano === '3_months'
        ? creator.desconto_3_meses_percent
        : 0;

    amountCents = calculatePlanPriceCents(creator.preco_mensal_centavos, months, discount);
    description = `Assinatura ${months} mês(es) - ${creator.nome}`;
    metadata.plano = plano;
  } else if (tipo === 'pack' && referenceId) {
    const { data: pack } = await admin
      .from('packs')
      .select('titulo, preco_centavos')
      .eq('id', referenceId)
      .single();

    if (!pack) {
      return NextResponse.json({ error: 'Pack não encontrado.' }, { status: 404 });
    }
    amountCents = pack.preco_centavos;
    description = `Pack: ${pack.titulo}`;
  } else if (tipo === 'tip') {
    amountCents = Number(body.valorCentavos ?? 0);
    description = 'Mimo para criador(a)';
    if (body.mensagem) metadata.mensagem = body.mensagem;
  } else if (tipo === 'message_media' && referenceId) {
    const { data: msg } = await admin
      .from('messages')
      .select('preco_centavos')
      .eq('id', referenceId)
      .single();
    if (!msg || msg.preco_centavos <= 0) {
      return NextResponse.json({ error: 'Mídia paga não encontrada.' }, { status: 404 });
    }
    amountCents = msg.preco_centavos;
    description = 'Mídia exclusiva no chat';
  } else if (tipo === 'custom' && referenceId) {
    const { data: req } = await admin
      .from('custom_requests')
      .select('preco_centavos')
      .eq('id', referenceId)
      .single();
    if (!req || !req.preco_centavos) {
      return NextResponse.json({ error: 'Pedido personalizado inválido.' }, { status: 404 });
    }
    amountCents = req.preco_centavos;
    description = 'Conteúdo personalizado';
  } else if (tipo === 'live' && referenceId) {
    const { data: live } = await admin
      .from('lives')
      .select('titulo, preco_centavos')
      .eq('id', referenceId)
      .single();
    if (!live || live.preco_centavos <= 0) {
      return NextResponse.json({ error: 'Live paga não encontrada.' }, { status: 404 });
    }
    amountCents = live.preco_centavos;
    description = `Live Privada: ${live.titulo}`;
  }

  if (amountCents <= 0) {
    return NextResponse.json({ error: 'Valor inválido.' }, { status: 400 });
  }

  const orderNsu = crypto.randomUUID();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

  const { error: orderError } = await admin.from('orders').insert({
    order_nsu: orderNsu,
    comprador_id: user.id,
    creator_id: creatorId,
    tipo,
    reference_id: referenceId,
    metadata,
    valor_centavos: amountCents,
    status: 'pending',
  });

  if (orderError) {
    return NextResponse.json({ error: 'Erro ao criar pedido.' }, { status: 500 });
  }

  const provider = getPaymentProvider();
  const { checkoutUrl } = await provider.createCheckout({
    orderNsu,
    amountCents,
    description,
    redirectUrl: `${appUrl}/pagamento-concluido?order_nsu=${orderNsu}`,
    webhookUrl: `${appUrl}/api/webhooks/infinitepay`,
    customerEmail: user.email,
  });

  await admin
    .from('orders')
    .update({ checkout_url: checkoutUrl })
    .eq('order_nsu', orderNsu);

  return NextResponse.redirect(checkoutUrl, 303);
}

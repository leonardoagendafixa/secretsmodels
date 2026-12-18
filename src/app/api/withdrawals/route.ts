import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const formData = await request.formData();
  const valorReais = Number(formData.get('valor') ?? 0);
  const chavePix = String(formData.get('chavePix') ?? '').trim();
  const valorCentavos = Math.round(valorReais * 100);

  if (!chavePix || valorCentavos <= 0) {
    return NextResponse.redirect(new URL('/painel?erro=dados_invalidos', request.url), 303);
  }

  const admin = createAdminClient();

  // 1. Verificar KYC aprovado e CPF
  const { data: kyc } = await admin
    .from('kyc_documents')
    .select('cpf, status')
    .eq('creator_id', user.id)
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!kyc) {
    return NextResponse.redirect(new URL('/painel?erro=kyc_nao_aprovado', request.url), 303);
  }

  // 2. Configurações
  const { data: settings } = await admin.from('settings').select('*').eq('id', 1).single();
  const minWithdrawal = Number(settings?.min_withdrawal_cents ?? 3000);
  const maxPerDay = Number(settings?.max_withdrawals_per_day ?? 5);
  const feeCents = Number(settings?.withdrawal_fee_cents ?? 350);

  if (valorCentavos < minWithdrawal) {
    return NextResponse.redirect(new URL('/painel?erro=valor_minimo', request.url), 303);
  }

  // 3. Limite diário de saques
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const { count: todayCount } = await admin
    .from('withdrawals')
    .select('id', { count: 'exact', head: true })
    .eq('creator_id', user.id)
    .gte('created_at', startOfDay.toISOString());

  if ((todayCount ?? 0) >= maxPerDay) {
    return NextResponse.redirect(new URL('/painel?erro=limite_diario', request.url), 303);
  }

  const taxaCentavos = (todayCount ?? 0) >= 1 ? feeCents : 0;

  // 4. Verificar saldo disponível
  const { data: ledger } = await admin
    .from('ledger_entries')
    .select('liquido_centavos')
    .eq('creator_id', user.id)
    .eq('status', 'available');

  const availableCents = (ledger ?? []).reduce((acc, row) => acc + row.liquido_centavos, 0);

  if (availableCents < valorCentavos + taxaCentavos) {
    return NextResponse.redirect(new URL('/painel?erro=saldo_insuficiente', request.url), 303);
  }

  // 5. Registrar saque
  await admin.from('withdrawals').insert({
    creator_id: user.id,
    valor_centavos: valorCentavos,
    taxa_centavos: taxaCentavos,
    chave_pix: chavePix,
    cpf_titular: kyc.cpf,
    status: 'pending',
  });

  return NextResponse.redirect(new URL('/painel?sucesso=saque_solicitado', request.url), 303);
}

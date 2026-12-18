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

  const { code } = (await request.json().catch(() => ({}))) as { code?: string };
  const cleanCode = String(code ?? '').trim().toUpperCase();
  if (!cleanCode) {
    return NextResponse.json({ ok: true });
  }

  const admin = createAdminClient();
  const { data: referrer } = await admin
    .from('creator_profiles')
    .select('id')
    .eq('codigo_afiliado', cleanCode)
    .maybeSingle();

  if (!referrer || referrer.id === user.id) {
    return NextResponse.json({ ok: false, error: 'Código inválido.' });
  }

  const { data: settings } = await admin
    .from('settings')
    .select('affiliate_duration_days')
    .eq('id', 1)
    .single();

  const durationDays = Number(settings?.affiliate_duration_days ?? 90);
  const expiresAt = new Date(Date.now() + durationDays * 86400_000).toISOString();

  await admin.from('referrals').upsert(
    {
      referrer_creator_id: referrer.id,
      referred_creator_id: user.id,
      expires_at: expiresAt,
    },
    { onConflict: 'referred_creator_id' }
  );

  return NextResponse.json({ ok: true });
}

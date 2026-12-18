import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (
    process.env.CRON_SECRET &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date().toISOString();

  // Expirar assinaturas vencidas
  const { data: expired } = await admin
    .from('subscriptions')
    .update({ status: 'expired', updated_at: now })
    .eq('status', 'active')
    .lte('expires_at', now)
    .select('id');

  // Marcar assinaturas que vencem em 3 dias para aviso
  const threeDaysFromNow = new Date(Date.now() + 3 * 86400_000).toISOString();
  const { data: expiringSoon } = await admin
    .from('subscriptions')
    .select('id, fan_id, expires_at')
    .eq('status', 'active')
    .is('expiry_notified_at', null)
    .lte('expires_at', threeDaysFromNow);

  if (expiringSoon && expiringSoon.length > 0) {
    const ids = expiringSoon.map((s) => s.id);
    await admin
      .from('subscriptions')
      .update({ expiry_notified_at: now })
      .in('id', ids);
  }

  return NextResponse.json({
    expired: expired?.length ?? 0,
    notified: expiringSoon?.length ?? 0,
  });
}

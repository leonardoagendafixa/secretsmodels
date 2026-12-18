import { NextRequest, NextResponse } from 'next/server';
import { AccessToken } from 'livekit-server-sdk';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  const { liveId } = (await request.json().catch(() => ({}))) as { liveId?: string };

  if (!liveId) {
    return NextResponse.json({ error: 'liveId obrigatório.' }, { status: 400 });
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!apiKey || !apiSecret) {
    return NextResponse.json({ error: 'LiveKit não configurado.' }, { status: 500 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const admin = createAdminClient();
  const { data: live } = await admin
    .from('lives')
    .select('*')
    .eq('id', liveId)
    .single();

  if (!live || live.status !== 'live') {
    return NextResponse.json({ error: 'Live não encontrada ou já encerrada.' }, { status: 404 });
  }

  const isHost = Boolean(user && user.id === live.creator_id);
  let canWatch = isHost || live.visibilidade === 'free';

  if (!canWatch && user) {
    if (live.visibilidade === 'subscribers') {
      const { data: sub } = await admin
        .from('subscriptions')
        .select('id')
        .eq('fan_id', user.id)
        .eq('creator_id', live.creator_id)
        .eq('status', 'active')
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();
      if (sub) canWatch = true;
    } else if (live.visibilidade === 'ppv') {
      const { data: purchase } = await admin
        .from('purchases')
        .select('id')
        .eq('fan_id', user.id)
        .eq('live_id', live.id)
        .maybeSingle();
      if (purchase) canWatch = true;
    }
  }

  if (!canWatch) {
    return NextResponse.json({ error: 'Acesso não liberado para esta live.' }, { status: 403 });
  }

  const identity = user ? user.id : `guest_${crypto.randomUUID().slice(0, 8)}`;
  const at = new AccessToken(apiKey, apiSecret, {
    identity,
    name: user?.user_metadata?.display_name || user?.email || 'Visitante',
    ttl: '2h',
  });

  at.addGrant({
    roomJoin: true,
    room: live.room_name,
    canPublish: isHost,
    canSubscribe: true,
    canPublishData: true,
  });

  const token = await at.toJwt();
  return NextResponse.json({
    token,
    serverUrl: process.env.NEXT_PUBLIC_LIVEKIT_URL,
    isHost,
  });
}

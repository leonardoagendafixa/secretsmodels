import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url), 303);
  }

  const formData = await request.formData();
  const action = String(formData.get('action') ?? '');
  const admin = createAdminClient();
  const now = new Date().toISOString();

  if (action === 'start') {
    const titulo = String(formData.get('titulo') ?? 'Live ao Vivo').trim();
    const visibilidade = String(formData.get('visibilidade') ?? 'subscribers') as
      | 'free'
      | 'subscribers'
      | 'ppv';
    const precoCentavos =
      visibilidade === 'ppv' ? Math.round(Number(formData.get('precoPpv') ?? 0) * 100) : 0;

    // Encerrar qualquer live anterior ativa deste criador
    await admin
      .from('lives')
      .update({ status: 'ended', ended_at: now })
      .eq('creator_id', user.id)
      .eq('status', 'live');

    const roomName = `live_${user.id.slice(0, 8)}_${Date.now()}`;
    const { data: live, error } = await admin
      .from('lives')
      .insert({
        creator_id: user.id,
        titulo,
        visibilidade,
        preco_centavos: precoCentavos,
        status: 'live',
        room_name: roomName,
      })
      .select('id')
      .single();

    revalidatePath('/painel');
    revalidatePath('/[slug]', 'page');

    if (error || !live) {
      return NextResponse.redirect(new URL('/painel?erro=live_falhou', request.url), 303);
    }

    return NextResponse.redirect(new URL(`/live/${live.id}`, request.url), 303);
  }

  if (action === 'end') {
    const liveId = String(formData.get('liveId') ?? '');
    await admin
      .from('lives')
      .update({ status: 'ended', ended_at: now })
      .eq('id', liveId)
      .eq('creator_id', user.id);

    revalidatePath('/painel');
    revalidatePath('/[slug]', 'page');
    return NextResponse.redirect(new URL('/painel', request.url), 303);
  }

  return NextResponse.redirect(new URL('/painel', request.url), 303);
}

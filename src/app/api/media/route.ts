import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Rota protegida para gerar URL assinada de 60 segundos para mídias em buckets privados.
 * Query params:
 *  - path: caminho no bucket
 *  - bucket: 'media' | 'previews' (padrão 'media')
 *  - postId / packId / messageId (para validar permissão)
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const path = searchParams.get('path');
  const bucket = searchParams.get('bucket') || 'media';
  const postId = searchParams.get('postId');
  const packId = searchParams.get('packId');

  if (!path) {
    return NextResponse.json({ error: 'Caminho da mídia obrigatório.' }, { status: 400 });
  }

  // Previews borrados são acessíveis para exibição de vitrine
  if (bucket === 'previews') {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from('previews')
      .createSignedUrl(path, 60);

    if (error || !data) {
      return NextResponse.json({ error: 'Preview não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ url: data.signedUrl, expiresIn: 60 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let authorized = false;

  if (postId) {
    const { data: post } = await supabase
      .from('posts')
      .select('id, creator_id, visibilidade')
      .eq('id', postId)
      .single();

    if (post) {
      if (post.visibilidade === 'free') {
        authorized = true;
      } else if (user) {
        if (post.creator_id === user.id) {
          authorized = true;
        } else if (post.visibilidade === 'subscribers') {
          const { data: sub } = await supabase
            .from('subscriptions')
            .select('id')
            .eq('fan_id', user.id)
            .eq('creator_id', post.creator_id)
            .eq('status', 'active')
            .gt('expires_at', new Date().toISOString())
            .maybeSingle();
          if (sub) authorized = true;
        } else if (post.visibilidade === 'ppv') {
          const { data: purchase } = await supabase
            .from('purchases')
            .select('id')
            .eq('fan_id', user.id)
            .eq('post_id', post.id)
            .maybeSingle();
          if (purchase) authorized = true;
        }
      }
    }
  } else if (packId && user) {
    const { data: pack } = await supabase
      .from('packs')
      .select('id, creator_id')
      .eq('id', packId)
      .single();

    if (pack?.creator_id === user.id) {
      authorized = true;
    } else {
      const { data: purchase } = await supabase
        .from('purchases')
        .select('id')
        .eq('fan_id', user.id)
        .eq('pack_id', packId)
        .maybeSingle();
      if (purchase) authorized = true;
    }
  }

  if (!authorized) {
    return NextResponse.json({ error: 'Acesso negado à mídia.' }, { status: 403 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin.storage.from('media').createSignedUrl(path, 60);

  if (error || !data) {
    return NextResponse.json({ error: 'Mídia não encontrada.' }, { status: 404 });
  }

  return NextResponse.json({ url: data.signedUrl, expiresIn: 60 });
}

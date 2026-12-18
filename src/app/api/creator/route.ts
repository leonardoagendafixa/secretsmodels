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
  const action = String(formData.get('action') ?? '');
  const admin = createAdminClient();
  const now = new Date().toISOString();

  if (action === 'update_pricing') {
    const precoMensalCents = Math.round(Number(formData.get('precoMensal') ?? 29.9) * 100);
    const desc3 = Number(formData.get('desconto3') ?? 10);
    const desc6 = Number(formData.get('desconto6') ?? 20);

    await admin
      .from('creator_profiles')
      .update({
        preco_mensal_centavos: Math.max(1990, Math.min(20000, precoMensalCents)),
        desconto_3_meses_percent: Math.max(0, Math.min(50, desc3)),
        desconto_6_meses_percent: Math.max(0, Math.min(60, desc6)),
        updated_at: now,
      })
      .eq('id', user.id);
  } else if (action === 'create_post') {
    const texto = String(formData.get('texto') ?? '').trim();
    const visibilidade = String(formData.get('visibilidade') ?? 'subscribers') as
      | 'free'
      | 'subscribers'
      | 'ppv';
    const precoPpvCents =
      visibilidade === 'ppv' ? Math.round(Number(formData.get('precoPpv') ?? 0) * 100) : 0;
    const file = formData.get('media') as File | null;

    const { data: post, error: postErr } = await admin
      .from('posts')
      .insert({
        creator_id: user.id,
        texto,
        visibilidade,
        preco_centavos: precoPpvCents,
        moderation_status: 'approved',
      })
      .select('id')
      .single();

    if (!postErr && post && file && file.size > 0) {
      const ext = file.name.split('.').pop() || 'bin';
      const storagePath = `${user.id}/posts/${post.id}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadErr } = await admin.storage
        .from('media')
        .upload(storagePath, buffer, { contentType: file.type, upsert: true });

      if (!uploadErr) {
        await admin.from('post_media').insert({
          post_id: post.id,
          storage_path: storagePath,
          tipo: file.type.startsWith('video/') ? 'video' : 'image',
        });
      }
    }
  } else if (action === 'create_pack') {
    const titulo = String(formData.get('titulo') ?? '').trim();
    const descricao = String(formData.get('descricao') ?? '').trim();
    const precoCents = Math.round(Number(formData.get('precoPack') ?? 0) * 100);

    if (titulo && precoCents > 0) {
      await admin.from('packs').insert({
        creator_id: user.id,
        titulo,
        descricao,
        preco_centavos: precoCents,
        is_active: true,
      });
    }
  } else if (action === 'submit_kyc') {
    const fullName = String(formData.get('fullName') ?? '').trim();
    const cpf = String(formData.get('cpf') ?? '').trim();
    const birthDate = String(formData.get('birthDate') ?? '').trim();

    if (fullName && cpf && birthDate) {
      await admin.from('kyc_documents').insert({
        creator_id: user.id,
        full_name: fullName,
        cpf,
        birth_date: birthDate,
        document_front_path: `${user.id}/kyc/doc_front`,
        selfie_path: `${user.id}/kyc/selfie`,
        status: 'pending',
      });

      await admin
        .from('creator_profiles')
        .update({ kyc_status: 'pending', updated_at: now })
        .eq('id', user.id);
    }
  }

  return NextResponse.redirect(new URL('/painel', request.url), 303);
}

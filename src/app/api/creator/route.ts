import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { isValidCPF } from '@/lib/validators';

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
    const docFront = formData.get('docFront') as File | null;
    const selfie = formData.get('selfie') as File | null;

    if (!isValidCPF(cpf)) {
      return NextResponse.redirect(new URL('/painel?erro=cpf_invalido', request.url), 303);
    }

    if (fullName && cpf && birthDate) {
      let docPath = `${user.id}/kyc/doc_front`;
      let selfiePath = `${user.id}/kyc/selfie`;

      if (docFront && docFront.size > 0) {
        const ext = docFront.name.split('.').pop() || 'jpg';
        docPath = `${user.id}/kyc/doc_front_${Date.now()}.${ext}`;
        await admin.storage
          .from('media')
          .upload(docPath, Buffer.from(await docFront.arrayBuffer()), {
            contentType: docFront.type,
            upsert: true,
          });
      }

      if (selfie && selfie.size > 0) {
        const ext = selfie.name.split('.').pop() || 'jpg';
        selfiePath = `${user.id}/kyc/selfie_${Date.now()}.${ext}`;
        await admin.storage
          .from('media')
          .upload(selfiePath, Buffer.from(await selfie.arrayBuffer()), {
            contentType: selfie.type,
            upsert: true,
          });
      }

      await admin.from('kyc_documents').insert({
        creator_id: user.id,
        full_name: fullName,
        cpf,
        birth_date: birthDate,
        document_front_path: docPath,
        selfie_path: selfiePath,
        status: 'pending',
      });

      await admin
        .from('creator_profiles')
        .update({ kyc_status: 'pending', updated_at: now })
        .eq('id', user.id);
    }
  } else if (action === 'update_profile') {
    const nome = String(formData.get('nome') ?? '').trim();
    const rawSlug = String(formData.get('slug') ?? '').trim().toLowerCase();
    const slug = rawSlug.replace(/[^a-z0-9_-]/g, '');
    const bio = String(formData.get('bio') ?? '').trim();
    const avatar = formData.get('avatar') as File | null;
    const capa = formData.get('capa') as File | null;

    const updates: Record<string, unknown> = { updated_at: now };
    if (nome) updates.nome = nome;
    if (slug) {
      updates.slug = slug;
      await admin.from('profiles').update({ username: slug, updated_at: now }).eq('id', user.id);
    }
    updates.bio = bio;

    if (avatar && avatar.size > 0) {
      const ext = avatar.name.split('.').pop() || 'jpg';
      const path = `${user.id}/avatar_${Date.now()}.${ext}`;
      const { error: avErr } = await admin.storage
        .from('previews')
        .upload(path, Buffer.from(await avatar.arrayBuffer()), {
          contentType: avatar.type,
          upsert: true,
        });
      if (!avErr) updates.avatar_path = path;
    }

    if (capa && capa.size > 0) {
      const ext = capa.name.split('.').pop() || 'jpg';
      const path = `${user.id}/capa_${Date.now()}.${ext}`;
      const { error: cpErr } = await admin.storage
        .from('previews')
        .upload(path, Buffer.from(await capa.arrayBuffer()), {
          contentType: capa.type,
          upsert: true,
        });
      if (!cpErr) updates.capa_path = path;
    }

    await admin.from('creator_profiles').update(updates).eq('id', user.id);
  } else if (action === 'update_post') {
    const postId = String(formData.get('postId') ?? '');
    const visibilidade = String(formData.get('visibilidade') ?? 'subscribers') as
      | 'free'
      | 'subscribers'
      | 'ppv';
    const precoPpvCents =
      visibilidade === 'ppv' ? Math.round(Number(formData.get('precoPpv') ?? 0) * 100) : 0;

    await admin
      .from('posts')
      .update({
        visibilidade,
        preco_centavos: precoPpvCents,
        updated_at: now,
      })
      .eq('id', postId)
      .eq('creator_id', user.id);
  } else if (action === 'delete_post') {
    const postId = String(formData.get('postId') ?? '');
    await admin.from('posts').delete().eq('id', postId).eq('creator_id', user.id);
  }

  revalidatePath('/painel');
  revalidatePath('/[slug]', 'page');
  revalidatePath('/feed');
  return NextResponse.redirect(new URL('/painel?sucesso=1', request.url), 303);
}

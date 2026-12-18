import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }

  const body = (await request.json()) as {
    action: 'send_message' | 'request_custom' | 'quote_custom';
    conversationId: string;
    texto?: string;
    isPaid?: boolean;
    precoCentavos?: number;
    customRequestId?: string;
  };

  if (!body.conversationId) {
    return NextResponse.json({ error: 'Conversa obrigatória.' }, { status: 400 });
  }

  if (body.action === 'send_message') {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: body.conversationId,
        sender_id: user.id,
        texto: body.texto ?? '',
        is_paid: Boolean(body.isPaid),
        preco_centavos: body.isPaid ? Number(body.precoCentavos ?? 0) : 0,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', body.conversationId);

    return NextResponse.json({ message: data });
  }

  if (body.action === 'request_custom') {
    const { data: conv } = await supabase
      .from('conversations')
      .select('fan_id, creator_id')
      .eq('id', body.conversationId)
      .single();

    if (!conv) {
      return NextResponse.json({ error: 'Conversa não encontrada.' }, { status: 404 });
    }

    const { data, error } = await supabase
      .from('custom_requests')
      .insert({
        conversation_id: body.conversationId,
        fan_id: conv.fan_id,
        creator_id: conv.creator_id,
        descricao: body.texto ?? 'Pedido personalizado',
        status: 'pending_quote',
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ customRequest: data });
  }

  if (body.action === 'quote_custom' && body.customRequestId) {
    const { data, error } = await supabase
      .from('custom_requests')
      .update({
        preco_centavos: Number(body.precoCentavos ?? 0),
        status: 'quoted',
        updated_at: new Date().toISOString(),
      })
      .eq('id', body.customRequestId)
      .eq('creator_id', user.id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ customRequest: data });
  }

  return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
}

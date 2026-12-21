import { NextRequest, NextResponse } from 'next/server';
import dns from 'node:dns/promises';

export async function POST(request: NextRequest) {
  const { email } = (await request.json().catch(() => ({}))) as { email?: string };
  const value = String(email ?? '').trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return NextResponse.json({ valid: false, error: 'Formato de e-mail inválido.' });
  }

  const domain = value.split('@')[1];
  try {
    const mx = await dns.resolveMx(domain);
    if (!mx || mx.length === 0) {
      return NextResponse.json({ valid: false, error: 'Domínio de e-mail sem servidor de e-mail.' });
    }
    return NextResponse.json({ valid: true });
  } catch {
    return NextResponse.json({ valid: false, error: 'Domínio de e-mail não existe.' });
  }
}

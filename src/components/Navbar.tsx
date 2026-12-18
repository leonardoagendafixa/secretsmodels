import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Compass, Home, MessageCircle, CreditCard, LayoutDashboard, Shield, LogOut } from 'lucide-react';

export async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let role: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();
    role = profile?.role ?? null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link
          href="/"
          className="font-[family-name:var(--font-script)] text-3xl tracking-wide text-white"
        >
          Secrets <span className="text-rose-500">Models</span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-4 text-sm">
          <Link
            href="/explorar"
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-zinc-300 hover:bg-zinc-900 hover:text-white transition"
          >
            <Compass className="h-4 w-4" />
            <span className="hidden sm:inline">Explorar</span>
          </Link>

          {user ? (
            <>
              <Link
                href="/feed"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-zinc-300 hover:bg-zinc-900 hover:text-white transition"
              >
                <Home className="h-4 w-4" />
                <span className="hidden sm:inline">Feed</span>
              </Link>
              <Link
                href="/mensagens"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-zinc-300 hover:bg-zinc-900 hover:text-white transition"
              >
                <MessageCircle className="h-4 w-4" />
                <span className="hidden sm:inline">Mensagens</span>
              </Link>
              {role !== 'creator' && (
                <Link
                  href="/assinaturas"
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-zinc-300 hover:bg-zinc-900 hover:text-white transition"
                >
                  <CreditCard className="h-4 w-4" />
                  <span className="hidden sm:inline">Assinaturas</span>
                </Link>
              )}
              {(role === 'creator' || role === 'admin') && (
                <Link
                  href="/painel"
                  className="flex items-center gap-1.5 rounded-lg bg-rose-600/15 px-2.5 py-1.5 text-rose-300 hover:bg-rose-600/25 transition"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span className="hidden sm:inline">Meu Painel</span>
                </Link>
              )}
              {role === 'admin' && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-amber-300 hover:bg-amber-500/25 transition"
                >
                  <Shield className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              <form
                action={async () => {
                  'use server';
                  const sb = await createClient();
                  await sb.auth.signOut();
                  redirect('/login');
                }}
              >
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-rose-400 transition"
                  title="Sair"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Sair</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl border border-zinc-800 px-3.5 py-1.5 text-zinc-200 hover:bg-zinc-900 transition"
              >
                Entrar
              </Link>
              <Link
                href="/cadastro"
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 font-semibold text-white hover:bg-rose-500 transition"
              >
                Criar conta
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

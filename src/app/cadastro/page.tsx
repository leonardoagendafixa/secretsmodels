'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Lock, Mail, User, Sparkles, Heart, Eye, EyeOff } from 'lucide-react';

export default function CadastroPage() {
  const router = useRouter();
  const [role, setRole] = useState<'fan' | 'creator'>('fan');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tipo') === 'criador') {
      setRole('creator');
    }
  }, []);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [affiliateCode, setAffiliateCode] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isAdult || !acceptedTerms) {
      setError('Você deve confirmar ter 18+ anos e aceitar os Termos de Uso.');
      return;
    }

    setLoading(true);
    const emailCheck = await fetch('/api/auth/validate-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
      .then((r) => r.json())
      .catch(() => ({ valid: true }));

    if (!emailCheck.valid) {
      setError(emailCheck.error || 'E-mail inválido ou inexistente.');
      setLoading(false);
      return;
    }

    const supabase = createClient();

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/api/auth/callback`,
        data: {
          role,
          username: username.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
          display_name: displayName || username,
          is_adult_confirmed: true,
          accepted_terms_at: new Date().toISOString(),
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message || 'Erro ao criar conta.');
      setLoading(false);
      return;
    }

    if (data.session) {
      if (role === 'creator' && affiliateCode.trim()) {
        await fetch('/api/referrals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: affiliateCode.trim() }),
        }).catch(() => {});
      }
      window.location.href = role === 'creator' ? '/painel' : '/explorar';
    } else {
      window.location.href = '/login';
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
          <h2 className="text-xl font-bold text-white">Verifique seu e-mail</h2>
          <p className="mt-3 text-sm text-zinc-400">
            Enviamos um link de confirmação para <strong className="text-zinc-200">{email}</strong>.
            Clique no link para ativar sua conta.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Ir para o Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 shadow-2xl backdrop-blur">
        <div className="text-center">
          <Link
            href="/"
            className="font-[family-name:var(--font-script)] text-4xl tracking-wide text-white"
          >
            Secrets <span className="text-rose-500">Models</span>
          </Link>
          <p className="mt-2 text-sm text-zinc-400">
            Crie sua conta como fã ou criador(a) de conteúdo
          </p>
        </div>

        {/* Seleção de Papel */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('fan')}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-sm font-medium transition ${
              role === 'fan'
                ? 'border-rose-500 bg-rose-500/10 text-rose-300'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <Heart className="h-5 w-5" />
            Sou Fã
          </button>
          <button
            type="button"
            onClick={() => setRole('creator')}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-3.5 text-sm font-medium transition ${
              role === 'creator'
                ? 'border-rose-500 bg-rose-500/10 text-rose-300'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700'
            }`}
          >
            <Sparkles className="h-5 w-5" />
            Sou Criador(a)
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Nome de usuário (@)
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                required
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_-]+"
                title="Use apenas letras, números, - ou _"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                placeholder="seunome"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Nome de exibição
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Como você quer aparecer"
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              E-mail
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-4 text-sm text-zinc-100 placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Senha (mínimo 6 caracteres)
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-10 text-sm text-zinc-100 placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-2.5 text-zinc-500 hover:text-zinc-300"
                aria-label="Mostrar ou ocultar senha"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {role === 'creator' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Código de afiliado (opcional)
              </label>
              <input
                type="text"
                value={affiliateCode}
                onChange={(e) => setAffiliateCode(e.target.value.toUpperCase())}
                placeholder="Ex: A1B2C3D4"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 focus:border-rose-500 focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-2.5 pt-2">
            <label className="flex items-start gap-2.5 text-xs text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={isAdult}
                onChange={(e) => setIsAdult(e.target.checked)}
                className="mt-0.5 rounded border-zinc-700 bg-zinc-950 text-rose-600 focus:ring-rose-500"
              />
              <span>Confirmo que tenho 18 anos ou mais.</span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-zinc-400 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded border-zinc-700 bg-zinc-950 text-rose-600 focus:ring-rose-500"
              />
              <span>
                Li e aceito os{' '}
                <Link
                  href="/legal/termos"
                  onClick={(e) => e.stopPropagation()}
                  className="text-rose-400 underline"
                >
                  Termos de Uso
                </Link>{' '}
                e a{' '}
                <Link
                  href="/legal/privacidade"
                  onClick={(e) => e.stopPropagation()}
                  className="text-rose-400 underline"
                >
                  Política de Privacidade (LGPD)
                </Link>
                .
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            {loading ? 'Criando conta...' : 'Criar conta'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          Já tem conta?{' '}
          <Link href="/login" className="font-medium text-rose-400 hover:text-rose-300">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}

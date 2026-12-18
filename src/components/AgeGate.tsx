'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const AGE_GATE_KEY = 'secretsmodels_age_verified_v1';

export function AgeGate() {
  const [verified, setVerified] = useState<boolean | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(AGE_GATE_KEY);
    setVerified(stored === 'true');
  }, []);

  if (verified === null || verified === true) {
    return null;
  }

  function handleConfirm() {
    localStorage.setItem(AGE_GATE_KEY, 'true');
    setVerified(true);
  }

  function handleLeave() {
    window.location.href = 'https://www.google.com';
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#1b1b1d]/95 p-7 sm:px-9 shadow-2xl">
        <h2 className="text-center text-xl font-bold text-white sm:text-2xl">
          Conteúdo para maiores de 18 anos
        </h2>

        <div className="my-5 h-px w-full bg-white/10" />

        <div className="space-y-4 text-sm leading-relaxed text-zinc-300">
          <p>
            O <strong className="font-semibold text-white">Secrets Models</strong> é uma
            plataforma adulta. Todo conteúdo publicado aqui é destinado exclusivamente a
            pessoas maiores de 18 anos.
          </p>
          <p>
            O conteúdo sensível permanece oculto e só é exibido depois da verificação de
            idade.
          </p>
        </div>

        <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full rounded-full bg-rose-500 px-6 py-3 text-sm font-semibold text-zinc-950 ring-2 ring-rose-400/60 ring-offset-2 ring-offset-[#1b1b1d] transition hover:bg-rose-400 active:scale-[0.98] sm:w-auto sm:whitespace-nowrap"
          >
            Tenho +18 anos, quero entrar
          </button>
          <button
            type="button"
            onClick={handleLeave}
            className="w-full rounded-full border border-white/15 bg-black/40 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 active:scale-[0.98] sm:w-auto sm:whitespace-nowrap"
          >
            Não tenho 18 anos, sair
          </button>
        </div>

        <p className="mt-5 text-center text-xs text-zinc-400">
          Ao entrar, você concorda com os{' '}
          <Link href="/legal/termos" className="underline hover:text-white">
            Termos de Uso
          </Link>{' '}
          e com a{' '}
          <Link href="/legal/privacidade" className="underline hover:text-white">
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

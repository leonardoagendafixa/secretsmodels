'use client';

import { useEffect, useState } from 'react';
import '@livekit/components-styles';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import { Radio, Gift } from 'lucide-react';

interface LiveRoomClientProps {
  liveId: string;
  creatorId: string;
  titulo: string;
  isHost: boolean;
}

export function LiveRoomClient({
  liveId,
  creatorId,
  titulo,
  isHost,
}: LiveRoomClientProps) {
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showTipModal, setShowTipModal] = useState(false);
  const [tipReais, setTipReais] = useState('20');

  useEffect(() => {
    fetch('/api/lives/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ liveId }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Não foi possível entrar na live.');
          return;
        }
        setToken(data.token);
        setServerUrl(data.serverUrl);
      })
      .catch(() => setError('Erro de conexão com a sala.'));
  }, [liveId]);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center text-sm text-rose-300">
        {error}
      </div>
    );
  }

  if (!token || !serverUrl) {
    return (
      <div className="flex h-96 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/40 text-sm text-zinc-400">
        Conectando à transmissão ao vivo...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white animate-pulse">
            <Radio className="h-3.5 w-3.5" />
            AO VIVO
          </span>
          <h1 className="text-base font-bold text-white">{titulo}</h1>
        </div>

        <div className="flex items-center gap-2">
          {!isHost && (
            <button
              type="button"
              onClick={() => setShowTipModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/20 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-600/30"
            >
              <Gift className="h-3.5 w-3.5" />
              Enviar Mimo
            </button>
          )}
          {isHost && (
            <form action="/api/lives" method="POST">
              <input type="hidden" name="action" value="end" />
              <input type="hidden" name="liveId" value={liveId} />
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Encerrar Live
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-black" data-lk-theme="default">
        <LiveKitRoom
          video={isHost}
          audio={isHost}
          token={token}
          serverUrl={serverUrl}
          style={{ height: '72vh' }}
        >
          <VideoConference />
        </LiveKitRoom>
      </div>

      {showTipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
            <h3 className="text-lg font-bold text-white">Enviar Mimo na Live</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Escolha um valor ou digite outro valor em R$
            </p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {['5', '10', '20', '50'].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setTipReais(v)}
                  className={`rounded-xl border py-2 text-xs font-semibold ${
                    tipReais === v
                      ? 'border-rose-500 bg-rose-500/15 text-rose-300'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300'
                  }`}
                >
                  R$ {v}
                </button>
              ))}
            </div>
            <form action="/api/checkout" method="POST" className="mt-4 space-y-3">
              <input type="hidden" name="tipo" value="tip" />
              <input type="hidden" name="creatorId" value={creatorId} />
              <input
                type="hidden"
                name="valorCentavos"
                value={Math.max(100, Math.round(Number(tipReais || 0) * 100))}
              />
              <input
                type="number"
                step="0.01"
                min="1"
                value={tipReais}
                onChange={(e) => setTipReais(e.target.value)}
                placeholder="Outro valor (R$)"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white focus:border-rose-500 focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowTipModal(false)}
                  className="w-full rounded-xl border border-zinc-800 py-2.5 text-xs font-medium text-zinc-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Enviar R$ {Number(tipReais || 0).toFixed(2).replace('.', ',')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

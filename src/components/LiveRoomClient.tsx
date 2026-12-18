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
            <form action="/api/checkout" method="POST">
              <input type="hidden" name="tipo" value="tip" />
              <input type="hidden" name="creatorId" value={creatorId} />
              <input type="hidden" name="valorCentavos" value="2000" />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/20 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-600/30"
              >
                <Gift className="h-3.5 w-3.5" />
                Enviar Mimo (R$ 20)
              </button>
            </form>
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
    </div>
  );
}

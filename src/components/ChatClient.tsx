'use client';

import { useState } from 'react';
import { formatBRL } from '@/lib/format';
import { Send, Gift, Lock, Sparkles } from 'lucide-react';

interface Message {
  id: string;
  sender_id: string;
  texto: string | null;
  is_paid: boolean;
  preco_centavos: number;
  created_at: string;
}

interface CustomRequest {
  id: string;
  descricao: string;
  preco_centavos: number | null;
  status: string;
}

interface ChatClientProps {
  conversationId: string;
  currentUserId: string;
  creatorId: string;
  creatorName: string;
  isCreator: boolean;
  initialMessages: Message[];
  initialCustomRequests: CustomRequest[];
}

export function ChatClient({
  conversationId,
  currentUserId,
  creatorId,
  creatorName,
  isCreator,
  initialMessages,
  initialCustomRequests,
}: ChatClientProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [customRequests, setCustomRequests] = useState<CustomRequest[]>(
    initialCustomRequests
  );
  const [texto, setTexto] = useState('');
  const [tipCents, setTipCents] = useState(2000);
  const [customDesc, setCustomDesc] = useState('');
  const [showTipModal, setShowTipModal] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [sending, setSending] = useState(false);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim() || sending) return;
    setSending(true);

    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'send_message',
        conversationId,
        texto: texto.trim(),
      }),
    });

    if (res.ok) {
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      setTexto('');
    }
    setSending(false);
  }

  async function handleRequestCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!customDesc.trim()) return;
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'request_custom',
        conversationId,
        texto: customDesc.trim(),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCustomRequests((prev) => [...prev, data.customRequest]);
      setCustomDesc('');
      setShowCustomModal(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col rounded-2xl border border-zinc-800 bg-zinc-900/40">
      {/* Header do Chat */}
      <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
        <div>
          <h2 className="font-bold text-white">{creatorName}</h2>
          <p className="text-xs text-zinc-400">Chat privado</p>
        </div>

        {!isCreator && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowTipModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/15 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-600/25 transition"
            >
              <Gift className="h-3.5 w-3.5" />
              Enviar Mimo
            </button>
            <button
              type="button"
              onClick={() => setShowCustomModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Personalizado
            </button>
          </div>
        )}
      </div>

      {/* Pedidos Personalizados */}
      {customRequests.length > 0 && (
        <div className="border-b border-zinc-800 bg-zinc-950/60 px-4 py-2.5 space-y-2">
          {customRequests.map((req) => (
            <div
              key={req.id}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 text-xs"
            >
              <div>
                <span className="font-semibold text-rose-400">Pedido Personalizado: </span>
                <span className="text-zinc-200">{req.descricao}</span>
              </div>
              {req.status === 'quoted' && req.preco_centavos && !isCreator && (
                <form action="/api/checkout" method="POST">
                  <input type="hidden" name="tipo" value="custom" />
                  <input type="hidden" name="creatorId" value={creatorId} />
                  <input type="hidden" name="referenceId" value={req.id} />
                  <button
                    type="submit"
                    className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-500"
                  >
                    Pagar {formatBRL(req.preco_centavos)}
                  </button>
                </form>
              )}
              {req.status !== 'quoted' && (
                <span className="text-zinc-400 uppercase">{req.status}</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Mensagens */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((msg) => {
          const isMine = msg.sender_id === currentUserId;
          return (
            <div
              key={msg.id}
              className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                  isMine
                    ? 'bg-rose-600 text-white'
                    : 'border border-zinc-800 bg-zinc-900 text-zinc-100'
                }`}
              >
                {msg.texto && <p>{msg.texto}</p>}
                {msg.is_paid && !isMine && (
                  <form action="/api/checkout" method="POST" className="mt-2">
                    <input type="hidden" name="tipo" value="message_media" />
                    <input type="hidden" name="creatorId" value={creatorId} />
                    <input type="hidden" name="referenceId" value={msg.id} />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-950/80 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-zinc-950"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Desbloquear mídia ({formatBRL(msg.preco_centavos)})
                    </button>
                  </form>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex items-center gap-2 border-t border-zinc-800 p-3"
      >
        <input
          type="text"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escreva uma mensagem..."
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          className="rounded-xl bg-rose-600 p-2.5 text-white hover:bg-rose-500 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {/* Modal Mimo */}
      {showTipModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
            <h3 className="text-lg font-bold text-white">Enviar Mimo</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Escolha um valor para apoiar {creatorName}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {[1000, 2000, 5000].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setTipCents(v)}
                  className={`rounded-xl border py-2 text-xs font-semibold ${
                    tipCents === v
                      ? 'border-rose-500 bg-rose-500/15 text-rose-300'
                      : 'border-zinc-800 bg-zinc-900 text-zinc-300'
                  }`}
                >
                  {formatBRL(v)}
                </button>
              ))}
            </div>
            <form action="/api/checkout" method="POST" className="mt-4 space-y-3">
              <input type="hidden" name="tipo" value="tip" />
              <input type="hidden" name="creatorId" value={creatorId} />
              <input type="hidden" name="valorCentavos" value={tipCents} />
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
                  Enviar {formatBRL(tipCents)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Conteúdo Personalizado */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={handleRequestCustom}
            className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-6"
          >
            <h3 className="text-lg font-bold text-white">Conteúdo Personalizado</h3>
            <p className="mt-1 text-xs text-zinc-400">
              Descreva o que você gostaria. A criadora definirá o valor.
            </p>
            <textarea
              required
              rows={3}
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Descreva seu pedido..."
              className="mt-4 w-full rounded-xl border border-zinc-800 bg-zinc-900 p-3 text-sm text-zinc-100 focus:border-rose-500 focus:outline-none"
            />
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="w-full rounded-xl border border-zinc-800 py-2.5 text-xs font-medium text-zinc-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="w-full rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Solicitar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

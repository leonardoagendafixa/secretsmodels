'use client';

import { useState } from 'react';

interface PostVisibilityControlsProps {
  defaultVisibility?: 'free' | 'subscribers' | 'ppv';
  defaultPrice?: string;
  compact?: boolean;
}

export function PostVisibilityControls({
  defaultVisibility = 'subscribers',
  defaultPrice = '0.00',
  compact = false,
}: PostVisibilityControlsProps) {
  const [visibilidade, setVisibilidade] = useState<'free' | 'subscribers' | 'ppv'>(
    defaultVisibility
  );

  if (compact) {
    return (
      <>
        <select
          name="visibilidade"
          value={visibilidade}
          onChange={(e) =>
            setVisibilidade(e.target.value as 'free' | 'subscribers' | 'ppv')
          }
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-white"
        >
          <option value="subscribers">Assinantes</option>
          <option value="free">Gratuito</option>
          <option value="ppv">PPV</option>
        </select>
        {visibilidade === 'ppv' && (
          <input
            type="number"
            name="precoPpv"
            step="0.01"
            min="1"
            required
            defaultValue={defaultPrice}
            className="w-20 rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-xs text-white"
            placeholder="R$"
          />
        )}
      </>
    );
  }

  return (
    <>
      <div>
        <label className="mb-1 block text-xs text-zinc-400">
          Visibilidade / Bloqueio
        </label>
        <select
          name="visibilidade"
          value={visibilidade}
          onChange={(e) =>
            setVisibilidade(e.target.value as 'free' | 'subscribers' | 'ppv')
          }
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
        >
          <option value="subscribers">Somente Assinantes</option>
          <option value="free">Gratuito (Público)</option>
          <option value="ppv">Pago Avulso (PPV)</option>
        </select>
      </div>
      {visibilidade === 'ppv' && (
        <div>
          <label className="mb-1 block text-xs text-zinc-400">Preço PPV (R$)</label>
          <input
            type="number"
            name="precoPpv"
            step="0.01"
            min="1"
            required
            placeholder="Ex: 19.90"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
          />
        </div>
      )}
    </>
  );
}

'use client';

import { useEffect, useState } from 'react';

interface ProtectedMediaProps {
  path: string;
  tipo: 'image' | 'video';
  postId: string;
}

export function ProtectedMedia({ path, tipo, postId }: ProtectedMediaProps) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ path, postId });
    fetch(`/api/media?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.url) {
          setUrl(data.url);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [path, postId]);

  if (!url) {
    return (
      <div className="mt-3 h-48 animate-pulse rounded-xl bg-zinc-900" />
    );
  }

  if (tipo === 'video') {
    return (
      <video
        src={url}
        controls
        controlsList="nodownload"
        className="mt-3 w-full max-h-[480px] rounded-xl bg-black"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt="Conteúdo exclusivo"
      className="mt-3 w-full max-h-[540px] rounded-xl object-cover"
    />
  );
}

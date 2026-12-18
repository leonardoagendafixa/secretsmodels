-- ============================================================================
-- SecretsModels - Migration 0003: Lives ao vivo (Pública, Assinantes, Privada PPV)
-- ============================================================================

ALTER TYPE order_type ADD VALUE IF NOT EXISTS 'live';

CREATE TYPE live_status AS ENUM ('live', 'ended');

CREATE TABLE public.lives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  visibilidade post_visibility NOT NULL DEFAULT 'subscribers',
  preco_centavos INTEGER NOT NULL DEFAULT 0,
  status live_status NOT NULL DEFAULT 'live',
  room_name TEXT UNIQUE NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS live_id UUID REFERENCES public.lives(id) ON DELETE SET NULL;

CREATE INDEX idx_lives_creator_status ON public.lives(creator_id, status);

ALTER TABLE public.lives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lives_public_read" ON public.lives
  FOR SELECT USING (true);

CREATE POLICY "lives_manage_own" ON public.lives
  FOR ALL USING (auth.uid() = creator_id OR public.is_admin());

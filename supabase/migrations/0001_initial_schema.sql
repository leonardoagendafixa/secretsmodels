-- ============================================================================
-- SecretsModels - Migration 0001: Schema Inicial
-- Todos os valores monetários são armazenados em centavos (INTEGER, BRL).
-- ============================================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
CREATE TYPE user_role AS ENUM ('fan', 'creator', 'admin');
CREATE TYPE account_status AS ENUM ('active', 'suspended', 'banned');
CREATE TYPE kyc_status AS ENUM ('not_submitted', 'pending', 'approved', 'rejected');
CREATE TYPE subscription_plan AS ENUM ('1_month', '3_months', '6_months');
CREATE TYPE subscription_status AS ENUM ('active', 'expired', 'cancelled');
CREATE TYPE post_visibility AS ENUM ('free', 'subscribers', 'ppv');
CREATE TYPE moderation_status AS ENUM ('pending', 'approved', 'hidden');
CREATE TYPE media_type AS ENUM ('image', 'video');
CREATE TYPE order_type AS ENUM ('subscription', 'pack', 'tip', 'message_media', 'custom');
CREATE TYPE payment_method AS ENUM ('pix', 'card');
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'failed', 'refunded');
CREATE TYPE ledger_type AS ENUM ('venda', 'estorno', 'saque', 'taxa_saque', 'comissao_afiliado');
CREATE TYPE ledger_status AS ENUM ('pending', 'available', 'paid');
CREATE TYPE withdrawal_status AS ENUM ('pending', 'paid', 'rejected');
CREATE TYPE custom_request_status AS ENUM ('pending_quote', 'quoted', 'paid', 'delivered', 'cancelled');
CREATE TYPE ticket_status AS ENUM ('open', 'in_progress', 'resolved', 'closed');
CREATE TYPE report_status AS ENUM ('open', 'reviewing', 'resolved', 'dismissed');

-- ============================================================================
-- 1. SETTINGS (Configurações globais da plataforma)
-- ============================================================================
CREATE TABLE public.settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  platform_fee_percent NUMERIC(5,2) NOT NULL DEFAULT 20.00,
  affiliate_commission_percent NUMERIC(5,2) NOT NULL DEFAULT 5.00,
  affiliate_duration_days INTEGER NOT NULL DEFAULT 90,
  min_subscription_cents INTEGER NOT NULL DEFAULT 1990,   -- R$ 19,90
  max_subscription_cents INTEGER NOT NULL DEFAULT 20000,  -- R$ 200,00
  min_withdrawal_cents INTEGER NOT NULL DEFAULT 3000,     -- R$ 30,00
  max_withdrawals_per_day INTEGER NOT NULL DEFAULT 5,
  withdrawal_fee_cents INTEGER NOT NULL DEFAULT 350,      -- R$ 3,50 (a partir do 2º saque do dia)
  pix_retention_days INTEGER NOT NULL DEFAULT 0,          -- Pix disponível na hora
  card_retention_days INTEGER NOT NULL DEFAULT 15,        -- Cartão retido por 15 dias corridos
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 2. PROFILES (Usuários: fan, creator, admin)
-- ============================================================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'fan',
  username TEXT UNIQUE NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  status account_status NOT NULL DEFAULT 'active',
  is_adult_confirmed BOOLEAN NOT NULL DEFAULT false,
  accepted_terms_at TIMESTAMPTZ,
  accepted_terms_ip TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. CREATOR_PROFILES (Perfil público e configurações da criadora)
-- ============================================================================
CREATE TABLE public.creator_profiles (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  nome TEXT NOT NULL,
  bio TEXT,
  avatar_path TEXT,
  capa_path TEXT,
  preco_mensal_centavos INTEGER NOT NULL DEFAULT 2990,
  desconto_3_meses_percent INTEGER NOT NULL DEFAULT 10 CHECK (desconto_3_meses_percent >= 0 AND desconto_3_meses_percent <= 50),
  desconto_6_meses_percent INTEGER NOT NULL DEFAULT 20 CHECK (desconto_6_meses_percent >= 0 AND desconto_6_meses_percent <= 60),
  kyc_status kyc_status NOT NULL DEFAULT 'not_submitted',
  status account_status NOT NULL DEFAULT 'active',
  codigo_afiliado TEXT UNIQUE,
  watermark_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 4. KYC_DOCUMENTS (Verificação de identidade e consentimento)
-- ============================================================================
CREATE TABLE public.kyc_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  cpf TEXT NOT NULL,
  full_name TEXT NOT NULL,
  birth_date DATE NOT NULL,
  document_front_path TEXT NOT NULL,
  document_back_path TEXT,
  selfie_path TEXT NOT NULL,
  co_performers_consent JSONB DEFAULT '[]'::jsonb, -- Registro de consentimento de terceiros no conteúdo
  status kyc_status NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. SUBSCRIPTIONS (Assinaturas de fãs para criadoras)
-- ============================================================================
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  plano subscription_plan NOT NULL DEFAULT '1_month',
  starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  status subscription_status NOT NULL DEFAULT 'active',
  expiry_notified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (fan_id, creator_id)
);

-- ============================================================================
-- 6. POSTS & POST_MEDIA
-- ============================================================================
CREATE TABLE public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  texto TEXT,
  visibilidade post_visibility NOT NULL DEFAULT 'subscribers',
  preco_centavos INTEGER NOT NULL DEFAULT 0,
  moderation_status moderation_status NOT NULL DEFAULT 'approved',
  is_exclusive_confirmed BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.post_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  tipo media_type NOT NULL DEFAULT 'image',
  preview_borrado_path TEXT,
  ordem INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. PACKS (Conteúdo avulso)
-- ============================================================================
CREATE TABLE public.packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  descricao TEXT,
  preco_centavos INTEGER NOT NULL CHECK (preco_centavos > 0),
  capa_borrada_path TEXT,
  media_paths JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array de { storage_path, tipo }
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 8. CONVERSATIONS, MESSAGES & CUSTOM_REQUESTS
-- ============================================================================
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (fan_id, creator_id)
);

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  texto TEXT,
  media_path TEXT,
  media_tipo media_type,
  preview_borrado_path TEXT,
  is_paid BOOLEAN NOT NULL DEFAULT false,
  preco_centavos INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.custom_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  fan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  preco_centavos INTEGER,
  status custom_request_status NOT NULL DEFAULT 'pending_quote',
  delivery_media_path TEXT,
  delivery_media_tipo media_type,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 9. ORDERS, PURCHASES, TIPS, REFERRALS
-- ============================================================================
CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_nsu UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  comprador_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  tipo order_type NOT NULL,
  reference_id UUID, -- ID do post, pack, message, custom_request ou plano
  metadata JSONB DEFAULT '{}'::jsonb,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
  forma_pagamento payment_method,
  status order_status NOT NULL DEFAULT 'pending',
  checkout_url TEXT,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  item_type order_type NOT NULL, -- 'pack' | 'message_media' | 'custom' | 'ppv' (via post)
  post_id UUID REFERENCES public.posts(id) ON DELETE SET NULL,
  pack_id UUID REFERENCES public.packs(id) ON DELETE SET NULL,
  message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  custom_request_id UUID REFERENCES public.custom_requests(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.tips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fan_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
  mensagem TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  referred_creator_id UUID UNIQUE NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 10. LEDGER_ENTRIES & WITHDRAWALS (Financeiro da Criadora)
-- ============================================================================
CREATE TABLE public.ledger_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  bruto_centavos INTEGER NOT NULL,
  taxa_plataforma_centavos INTEGER NOT NULL DEFAULT 0,
  liquido_centavos INTEGER NOT NULL,
  tipo ledger_type NOT NULL,
  motivo TEXT NOT NULL,
  status ledger_status NOT NULL DEFAULT 'pending',
  available_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID NOT NULL REFERENCES public.creator_profiles(id) ON DELETE CASCADE,
  valor_centavos INTEGER NOT NULL CHECK (valor_centavos > 0),
  taxa_centavos INTEGER NOT NULL DEFAULT 0,
  chave_pix TEXT NOT NULL,
  cpf_titular TEXT NOT NULL,
  status withdrawal_status NOT NULL DEFAULT 'pending',
  motivo_recusa TEXT,
  processed_by UUID REFERENCES public.profiles(id),
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 11. SUPPORT_TICKETS, REPORTS & AUDIT_LOG
-- ============================================================================
CREATE TABLE public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  assunto TEXT NOT NULL,
  mensagem TEXT NOT NULL,
  status ticket_status NOT NULL DEFAULT 'open',
  resposta_admin TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('profile', 'post', 'message', 'leak')),
  target_id UUID,
  motivo TEXT NOT NULL,
  detalhes TEXT,
  status report_status NOT NULL DEFAULT 'open',
  resolved_by UUID REFERENCES public.profiles(id),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- ÍNDICES PARA PERFORMANCE
-- ============================================================================
CREATE INDEX idx_subscriptions_fan_creator ON public.subscriptions(fan_id, creator_id);
CREATE INDEX idx_subscriptions_expires_at ON public.subscriptions(expires_at) WHERE status = 'active';
CREATE INDEX idx_posts_creator_id ON public.posts(creator_id, created_at DESC);
CREATE INDEX idx_orders_order_nsu ON public.orders(order_nsu);
CREATE INDEX idx_orders_comprador_id ON public.orders(comprador_id);
CREATE INDEX idx_ledger_creator_status ON public.ledger_entries(creator_id, status);
CREATE INDEX idx_ledger_available_at ON public.ledger_entries(available_at) WHERE status = 'pending';
CREATE INDEX idx_messages_conversation ON public.messages(conversation_id, created_at ASC);

-- ============================================================================
-- TRIGGER PARA CRIAR PROFILE AUTOMATICAMENTE NO SIGNUP DO SUPABASE AUTH
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_role user_role;
  v_username TEXT;
  v_display_name TEXT;
  v_is_adult BOOLEAN;
  v_terms_at TIMESTAMPTZ;
  v_terms_ip TEXT;
BEGIN
  v_role := COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'fan');
  -- Segurança: nunca permitir auto-cadastro como admin via metadata
  IF v_role = 'admin' THEN
    v_role := 'fan';
  END IF;

  v_username := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'username'), ''),
    'user_' || substr(NEW.id::text, 1, 8)
  );
  IF EXISTS (SELECT 1 FROM public.profiles WHERE username = v_username) THEN
    v_username := v_username || '_' || substr(NEW.id::text, 1, 4);
  END IF;
  v_display_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'display_name'), ''),
    v_username
  );
  v_is_adult := COALESCE((NEW.raw_user_meta_data->>'is_adult_confirmed')::boolean, false);
  v_terms_at := CASE
    WHEN NEW.raw_user_meta_data->>'accepted_terms_at' IS NOT NULL
    THEN (NEW.raw_user_meta_data->>'accepted_terms_at')::timestamptz
    ELSE NULL
  END;
  v_terms_ip := NEW.raw_user_meta_data->>'accepted_terms_ip';

  INSERT INTO public.profiles (
    id, role, username, display_name, is_adult_confirmed, accepted_terms_at, accepted_terms_ip
  ) VALUES (
    NEW.id, v_role, v_username, v_display_name, v_is_adult, v_terms_at, v_terms_ip
  );

  IF v_role = 'creator' THEN
    INSERT INTO public.creator_profiles (
      id, slug, nome, codigo_afiliado
    ) VALUES (
      NEW.id,
      lower(regexp_replace(v_username, '[^a-zA-Z0-9_-]', '', 'g')),
      v_display_name,
      upper(substr(md5(NEW.id::text), 1, 8))
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- SecretsModels - Migration 0002: Row Level Security (RLS) em TODAS as tabelas
-- Regra central: um conteúdo só é legível se for free, se o usuário for o dono,
-- se houver assinatura ativa (expires_at > now()) com a criadora, ou se existir compra do item.
-- ============================================================================

-- Funções auxiliares de segurança
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.has_active_subscription(p_creator_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.subscriptions
    WHERE fan_id = auth.uid()
      AND creator_id = p_creator_id
      AND status = 'active'
      AND expires_at > now()
  );
$$;

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kyc_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- SETTINGS
-- ============================================================================
CREATE POLICY "settings_read_all" ON public.settings
  FOR SELECT USING (true);

CREATE POLICY "settings_admin_update" ON public.settings
  FOR UPDATE USING (public.is_admin());

-- ============================================================================
-- PROFILES
-- ============================================================================
CREATE POLICY "profiles_read_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin());

-- ============================================================================
-- CREATOR_PROFILES
-- ============================================================================
CREATE POLICY "creator_profiles_public_read" ON public.creator_profiles
  FOR SELECT USING (status = 'active' OR auth.uid() = id OR public.is_admin());

CREATE POLICY "creator_profiles_update_own" ON public.creator_profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "creator_profiles_admin_all" ON public.creator_profiles
  FOR ALL USING (public.is_admin());

-- ============================================================================
-- KYC_DOCUMENTS
-- ============================================================================
CREATE POLICY "kyc_read_own_or_admin" ON public.kyc_documents
  FOR SELECT USING (auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "kyc_insert_own" ON public.kyc_documents
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "kyc_admin_update" ON public.kyc_documents
  FOR UPDATE USING (public.is_admin());

-- ============================================================================
-- SUBSCRIPTIONS
-- ============================================================================
CREATE POLICY "subscriptions_read_participants" ON public.subscriptions
  FOR SELECT USING (auth.uid() = fan_id OR auth.uid() = creator_id OR public.is_admin());

-- ============================================================================
-- POSTS & POST_MEDIA (Regra RLS central)
-- ============================================================================
CREATE POLICY "posts_read_metadata" ON public.posts
  FOR SELECT USING (
    (moderation_status = 'approved' AND (
      visibilidade = 'free'
      OR auth.uid() = creator_id
      OR (visibilidade = 'subscribers' AND public.has_active_subscription(creator_id))
      OR (visibilidade = 'ppv' AND EXISTS (
        SELECT 1 FROM public.purchases WHERE fan_id = auth.uid() AND post_id = posts.id
      ))
    ))
    OR auth.uid() = creator_id
    OR public.is_admin()
  );

CREATE POLICY "posts_insert_creator" ON public.posts
  FOR INSERT WITH CHECK (
    auth.uid() = creator_id
    AND EXISTS (
      SELECT 1 FROM public.creator_profiles
      WHERE id = auth.uid() AND kyc_status = 'approved' AND status = 'active'
    )
  );

CREATE POLICY "posts_update_own" ON public.posts
  FOR UPDATE USING (auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "posts_delete_own" ON public.posts
  FOR DELETE USING (auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "post_media_read_central_rule" ON public.post_media
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = post_media.post_id
        AND (
          p.visibilidade = 'free'
          OR auth.uid() = p.creator_id
          OR (p.visibilidade = 'subscribers' AND public.has_active_subscription(p.creator_id))
          OR (p.visibilidade = 'ppv' AND EXISTS (
            SELECT 1 FROM public.purchases WHERE fan_id = auth.uid() AND post_id = p.id
          ))
          OR public.is_admin()
        )
    )
  );

CREATE POLICY "post_media_manage_own" ON public.post_media
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_media.post_id AND p.creator_id = auth.uid())
    OR public.is_admin()
  );

-- ============================================================================
-- PACKS
-- ============================================================================
CREATE POLICY "packs_read_active" ON public.packs
  FOR SELECT USING (is_active = true OR auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "packs_manage_own" ON public.packs
  FOR ALL USING (auth.uid() = creator_id OR public.is_admin());

-- ============================================================================
-- CONVERSATIONS, MESSAGES & CUSTOM_REQUESTS
-- ============================================================================
CREATE POLICY "conversations_participants" ON public.conversations
  FOR SELECT USING (auth.uid() = fan_id OR auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "conversations_insert_participants" ON public.conversations
  FOR INSERT WITH CHECK (auth.uid() = fan_id OR auth.uid() = creator_id);

CREATE POLICY "messages_read_participants" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.fan_id = auth.uid() OR c.creator_id = auth.uid())
    )
    OR public.is_admin()
  );

CREATE POLICY "messages_insert_participants" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.fan_id = auth.uid() OR c.creator_id = auth.uid())
    )
  );

CREATE POLICY "custom_requests_participants" ON public.custom_requests
  FOR ALL USING (auth.uid() = fan_id OR auth.uid() = creator_id OR public.is_admin());

-- ============================================================================
-- ORDERS, PURCHASES, TIPS, REFERRALS
-- ============================================================================
CREATE POLICY "orders_read_own" ON public.orders
  FOR SELECT USING (auth.uid() = comprador_id OR auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "purchases_read_own" ON public.purchases
  FOR SELECT USING (auth.uid() = fan_id OR public.is_admin());

CREATE POLICY "tips_read_participants" ON public.tips
  FOR SELECT USING (auth.uid() = fan_id OR auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "referrals_read_own" ON public.referrals
  FOR SELECT USING (auth.uid() = referrer_creator_id OR auth.uid() = referred_creator_id OR public.is_admin());

-- ============================================================================
-- LEDGER_ENTRIES & WITHDRAWALS
-- ============================================================================
CREATE POLICY "ledger_read_own_or_admin" ON public.ledger_entries
  FOR SELECT USING (auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "withdrawals_read_own_or_admin" ON public.withdrawals
  FOR SELECT USING (auth.uid() = creator_id OR public.is_admin());

CREATE POLICY "withdrawals_insert_own" ON public.withdrawals
  FOR INSERT WITH CHECK (auth.uid() = creator_id);

CREATE POLICY "withdrawals_admin_update" ON public.withdrawals
  FOR UPDATE USING (public.is_admin());

-- ============================================================================
-- SUPPORT_TICKETS, REPORTS & AUDIT_LOG
-- ============================================================================
CREATE POLICY "tickets_read_own_or_admin" ON public.support_tickets
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "tickets_insert_own" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "tickets_admin_update" ON public.support_tickets
  FOR UPDATE USING (public.is_admin());

CREATE POLICY "reports_insert_auth" ON public.reports
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "reports_admin_all" ON public.reports
  FOR ALL USING (public.is_admin());

CREATE POLICY "audit_log_admin_read" ON public.audit_log
  FOR SELECT USING (public.is_admin());

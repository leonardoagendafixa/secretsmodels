import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * Cliente Supabase com service_role.
 * USO EXCLUSIVO NO SERVIDOR (Route Handlers, Server Actions, Crons).
 * Nunca importar em componentes 'use client'.
 */
export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY não configurada no servidor.');
  }

  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

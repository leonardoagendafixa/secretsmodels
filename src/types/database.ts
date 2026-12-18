export type UserRole = 'fan' | 'creator' | 'admin';
export type AccountStatus = 'active' | 'suspended' | 'banned';
export type KycStatus = 'not_submitted' | 'pending' | 'approved' | 'rejected';

export interface Profile {
  id: string;
  role: UserRole;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  status: AccountStatus;
  is_adult_confirmed: boolean;
  accepted_terms_at: string | null;
  accepted_terms_ip: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatorProfile {
  id: string;
  slug: string;
  nome: string;
  bio: string | null;
  avatar_path: string | null;
  capa_path: string | null;
  preco_mensal_centavos: number;
  desconto_3_meses_percent: number;
  desconto_6_meses_percent: number;
  kyc_status: KycStatus;
  status: AccountStatus;
  codigo_afiliado: string | null;
  watermark_enabled: boolean;
  created_at: string;
  updated_at: string;
}

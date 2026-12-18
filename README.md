# SecretsModels

Plataforma brasileira de assinaturas de mídia exclusiva de criadoras(es) para fãs, construída com **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase (Auth, Postgres com RLS, Storage)** e **InfinitePay Checkout Integrado**, pronta para deploy na **Vercel** como **PWA**.

## Estrutura de Pastas

```text
├── supabase/migrations/
│   ├── 0001_initial_schema.sql   # Tabelas, enums, índices e trigger de signup
│   └── 0002_rls_policies.sql     # Políticas RLS em todas as tabelas
├── src/
│   ├── app/
│   │   ├── [slug]/page.tsx       # Perfil público da criadora
│   │   ├── admin/page.tsx        # Painel Administrativo
│   │   ├── api/
│   │   │   ├── auth/callback/    # Callback de autenticação Supabase
│   │   │   ├── checkout/         # Criação de order + link InfinitePay
│   │   │   ├── cron/             # Crons diários (liberação de saldo e expiração)
│   │   │   ├── media/            # URLs assinadas de 60s para buckets privados
│   │   │   ├── messages/         # Chat e pedidos personalizados
│   │   │   ├── webhooks/infinitepay/ # Webhook idempotente com payment_check
│   │   │   └── withdrawals/      # Solicitação de saque Pix (validação KYC/CPF)
│   │   ├── assinaturas/page.tsx  # Minhas Assinaturas (com botão Renovar)
│   │   ├── cadastro/page.tsx     # Cadastro (fã ou criador, +18 e termos)
│   │   ├── explorar/page.tsx     # Busca e filtros de criadoras
│   │   ├── feed/page.tsx         # Feed do assinante
│   │   ├── legal/[slug]/page.tsx # Páginas legais (Termos, LGPD, 2257, DMCA, etc.)
│   │   ├── login/page.tsx        # Login
│   │   ├── mensagens/page.tsx    # Chat privado, Mimos, PPV e Personalizados
│   │   ├── pagamento-concluido/  # Retorno com verificação server-side
│   │   ├── painel/page.tsx       # Meu Painel (criadora)
│   │   ├── suporte/page.tsx      # Suporte e Denúncias
│   │   └── manifest.ts           # Manifesto PWA
│   ├── components/
│   │   ├── AgeGate.tsx           # Portão +18 no primeiro acesso
│   │   ├── ChatClient.tsx        # Cliente de chat (Mimos, PPV, Personalizado)
│   │   └── Navbar.tsx            # Navegação responsiva por papel
│   ├── lib/
│   │   ├── format.ts             # Formatação BRL (centavos) e cálculo de planos
│   │   ├── payments/             # Interface PaymentProvider + InfinitePay
│   │   └── supabase/             # Clientes browser, server e admin (service_role)
│   └── middleware.ts             # Sessão Supabase e proteção de rotas por papel
├── .env.example
└── vercel.json                   # Agendamento dos Crons diários
```

## Passo a Passo de Deploy

### 1. Configurar o Supabase
1. Crie um projeto no [Supabase](https://supabase.com).
2. No **SQL Editor**, execute na ordem:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_rls_policies.sql`
3. Em **Storage**, crie dois buckets **privados**: `media` e `previews`.
4. Em **Settings > API**, copie `Project URL`, `anon public` e `service_role` (nunca exponha `service_role` no cliente).

### 2. Configurar a InfinitePay
1. Acesse sua conta InfinitePay e obtenha seu `INFINITEPAY_HANDLE`.
2. Consulte a documentação oficial em `https://www.infinitepay.io/checkout-documentacao`.

### 3. Deploy na Vercel
1. Faça push do repositório para o GitHub e importe na [Vercel](https://vercel.com).
2. Configure as variáveis de ambiente (baseadas no `.env.example`):
   - `NEXT_PUBLIC_APP_URL` (ex: `https://seusite.vercel.app`)
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `INFINITEPAY_HANDLE`
   - `CRON_SECRET`
3. Faça o deploy. Os Crons configurados em `vercel.json` rodarão diariamente para liberar saldos retidos e expirar assinaturas vencidas.

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';

const LEGAL_DOCS: Record<string, { title: string; body: string }> = {
  termos: {
    title: 'Termos de Uso',
    body: 'A plataforma SecretsModels destina-se exclusivamente a maiores de 18 anos. Todo conteúdo publicado deve ser inédito na plataforma, com consentimento expresso de todas as pessoas envolvidas. A divulgação não autorizada fora da plataforma resulta em banimento imediato e medidas legais.',
  },
  privacidade: {
    title: 'Política de Privacidade (LGPD)',
    body: 'Tratamos seus dados pessoais em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Coletamos apenas os dados necessários para autenticação, verificação KYC, processamento de pagamentos e segurança da plataforma.',
  },
  conteudo: {
    title: 'Política de Conteúdo',
    body: 'É estritamente proibido publicar conteúdo envolvendo menores de idade, violência, atos não consensuais ou qualquer material ilegal. Todo conteúdo é exclusivo e protegido por URLs assinadas temporárias.',
  },
  seguranca: {
    title: 'Central de Segurança e Transparência',
    body: 'Mantemos verificação obrigatória de identidade (KYC com documento e selfie) para todos os criadores, fila de moderação, canal de denúncias e auditoria contínua.',
  },
  reclamacoes: {
    title: 'Política de Reclamações',
    body: 'Qualquer usuário pode abrir um chamado de suporte ou denúncia em /suporte. Denúncias de conteúdo ilegal ou não consensual são analisadas com prioridade máxima.',
  },
  'pld-aml': {
    title: 'Política PLD/AML (Prevenção à Lavagem de Dinheiro)',
    body: 'Os saques são permitidos exclusivamente para chave Pix vinculada ao mesmo CPF verificado no KYC do criador, com limites diários e monitoramento de transações.',
  },
  antitrafico: {
    title: 'Política contra Trabalho Escravo e Tráfico de Pessoas',
    body: 'Temos tolerância zero contra exploração, trabalho forçado ou tráfico humano. Qualquer suspeita resulta em bloqueio imediato e comunicação às autoridades competentes.',
  },
  '2257': {
    title: 'Declaração de Conformidade USC 2257',
    body: 'Todos os criadores e participantes exibidos na plataforma possuem verificação documental de maioridade (+18) arquivada e auditável.',
  },
  dmca: {
    title: 'Política DMCA / Direitos Autorais',
    body: 'Respeitamos direitos autorais e propriedade intelectual. Solicitações de remoção podem ser enviadas pelo canal de suporte em /suporte.',
  },
  faq: {
    title: 'Ajuda e Perguntas Frequentes (FAQ)',
    body: 'As assinaturas não possuem cobrança automática recorrente: você renova quando quiser em Minhas Assinaturas. Pagamentos via Pix liberam o saldo na hora para a criadora; cartão possui retenção de 15 dias corridos.',
  },
};

export function generateStaticParams() {
  return Object.keys(LEGAL_DOCS).map((slug) => ({ slug }));
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];

  if (!doc) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <Suspense fallback={<div className="h-14 border-b border-zinc-800/80 bg-zinc-950" />}>
        <Navbar />
      </Suspense>
      <main className="mx-auto max-w-3xl px-4 py-12">
        <Link href="/" className="text-xs text-rose-400 hover:underline">
          ← Voltar para o início
        </Link>
        <h1 className="mt-4 text-3xl font-bold text-white">{doc.title}</h1>
        <p className="mt-6 text-sm leading-relaxed text-zinc-300 whitespace-pre-line">
          {doc.body}
        </p>
      </main>
    </div>
  );
}

import type { Metadata } from 'next';
import { Inter, Great_Vibes } from 'next/font/google';
import './globals.css';
import { AgeGate } from '@/components/AgeGate';

const inter = Inter({ subsets: ['latin'] });
const greatVibes = Great_Vibes({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-script',
});

export const metadata: Metadata = {
  title: 'SecretsModels — Conteúdo Exclusivo de Criadores',
  description:
    'Plataforma brasileira de assinaturas de mídia exclusiva de criadoras e criadores para fãs.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body
        className={`${inter.className} ${greatVibes.variable} min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-rose-500/30 selection:text-rose-200`}
      >
        <AgeGate />
        {children}
      </body>
    </html>
  );
}

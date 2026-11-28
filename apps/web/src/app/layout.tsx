import type { Metadata } from 'next';
import '@livekit/components-styles';
import './globals.css';
import { Providers } from './providers';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'ISHQYA — Random Video Chat & Social Discovery',
  description:
    'Your next crush is one connection away. Random video chat, dating, live audio rooms, and private messaging.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0D0B12] text-white antialiased">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}

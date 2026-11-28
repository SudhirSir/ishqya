import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'ISHQYA Admin & Trust Console',
  description:
    'Production administration, moderation, operations, and analytics for ISHQYA',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0D0B12] text-white antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Download,
  Flame,
  Home,
  LogOut,
  MessageCircle,
  Mic,
  User,
  Video,
} from 'lucide-react';
import { webApi } from '@/lib/api';
import { useWebAuthStore } from '@/store/useWebAuthStore';
import { IshqyaLogo } from './IshqyaLogo';

const PUBLIC_NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/careers', label: 'Careers' },
  { href: '/contact', label: 'Contact Us' },
];

const APP_NAV_LINKS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/discover', label: 'Discover', icon: Flame },
  { href: '/video-chat', label: 'Video Chat', icon: Video },
  { href: '/rooms', label: 'Live Rooms', icon: Mic },
  { href: '/chats', label: 'Chats', icon: MessageCircle },
  { href: '/profile', label: 'Profile', icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const accessToken = useWebAuthStore((s) => s.accessToken);
  const clearSession = useWebAuthStore((s) => s.clearSession);

  const handleLogout = async () => {
    await webApi.logout().catch(() => {});
    clearSession();
    router.push('/auth');
  };

  return (
    <div className="min-h-screen bg-[#0D0B12] text-white flex flex-col">
      {/* Clean Full-Width Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#14101A]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center">
            <IshqyaLogo size={36} showWordmark showTagline />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {accessToken ? (
              APP_NAV_LINKS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium transition ${
                      active
                        ? 'bg-[#FF3D71]/20 text-white border border-[#FF3D71]/40'
                        : 'text-[#B8AEBB] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })
            ) : (
              <>
                {PUBLIC_NAV_LINKS.map((item) => {
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`px-3.5 py-2 rounded-full text-sm font-medium transition ${
                        active
                          ? 'bg-[#FF3D71]/20 text-white border border-[#FF3D71]/40'
                          : 'text-[#B8AEBB] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <a
                  href={process.env.NEXT_PUBLIC_ADMIN_URL ?? '/admin/login'}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-full text-sm font-medium text-[#B8AEBB] hover:bg-white/5 hover:text-white transition"
                >
                  Admin Login
                </a>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2">
            {accessToken ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#B8AEBB] hover:text-white"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <>
                <Link
                  href="/auth"
                  className="hidden sm:inline-flex rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
                >
                  Web App
                </Link>
                <a
                  href={process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL ?? '/downloads/ishqya.apk'}
                  download="ISHQYA.apk"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF3D71] to-[#C026D3] px-4 py-2 text-xs font-semibold text-white shadow-lg hover:opacity-95"
                >
                  <span>Download App</span>
                  <Download className="w-3.5 h-3.5" />
                </a>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 pb-24 md:pb-10">
        {children}
      </main>

      {/* Main Website Footer */}
      <footer className="hidden md:block border-t border-white/10 bg-[#14101A]/70 py-8">
        <div className="mx-auto max-w-7xl px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#B8AEBB]">
          <div className="flex items-center gap-4">
            <span className="font-bold text-white tracking-widest">ISHQYA</span>
            <span>Adults 18+ · Your next crush is one connection away.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/about" className="hover:text-white">
              About Us
            </Link>
            <Link href="/careers" className="hover:text-white">
              Careers
            </Link>
            <Link href="/contact" className="hover:text-white">
              Contact Us
            </Link>
            <Link href="/auth" className="hover:text-white">
              Web App
            </Link>
            <a
              href={process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL ?? '/downloads/ishqya.apk'}
              download="ISHQYA.apk"
              className="hover:text-white"
            >
              Download App
            </a>
            <a
              href={process.env.NEXT_PUBLIC_ADMIN_URL ?? '/admin/login'}
              target="_blank"
              rel="noreferrer"
              className="text-[#FF7EB3] hover:underline"
            >
              Admin Login
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile/Tablet Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#14101A]/95 backdrop-blur-md flex justify-around py-2"
      >
        {APP_NAV_LINKS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-medium ${
                active ? 'text-[#FF3D71]' : 'text-[#7E7385]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

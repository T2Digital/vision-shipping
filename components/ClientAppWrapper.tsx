'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { I18nProvider } from '@/lib/i18n';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import PWAInstallBanner from '@/components/PWAInstallBanner';
import { ToastProvider } from '@/components/ui/ToastProvider';

export default function ClientAppWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then(() => console.log('VISION SHIPPING PWA Service Worker Registered'))
        .catch((err) => console.log('Service Worker registration failed:', err));
    }
  }, []);

  return (
    <I18nProvider>
      <ToastProvider>
        {isAdminRoute ? (
          <main className="min-h-screen bg-slate-100">{children}</main>
        ) : (
          <>
            <PWAInstallBanner />
            <Navbar />
            <main className="flex-1 pb-24 md:pb-0">{children}</main>
            <Footer />
          </>
        )}
      </ToastProvider>
    </I18nProvider>
  );
}

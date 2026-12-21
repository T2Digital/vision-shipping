'use client';

import React, { Suspense, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { I18nProvider } from '@/lib/i18n';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import PWAInstallBanner from '@/components/PWAInstallBanner';
import { ToastProvider } from '@/components/ui/ToastProvider';
import LiveMaritimeBackdrop from '@/components/ui/LiveMaritimeBackdrop';
import FloatingWhatsAppButton from '@/components/ui/FloatingWhatsAppButton';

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
        <LiveMaritimeBackdrop />
        {isAdminRoute ? (
          <main className="vision-liquid-universe min-h-screen relative z-10">{children}</main>
        ) : (
          <div className="vision-liquid-universe min-h-screen flex flex-col relative z-10">
            <PWAInstallBanner />
            <Navbar />
            <main className="flex-1 pb-24 md:pb-0">{children}</main>
            <Footer />
            <Suspense fallback={null}>
              <FloatingWhatsAppButton />
            </Suspense>
          </div>
        )}
      </ToastProvider>
    </I18nProvider>
  );
}

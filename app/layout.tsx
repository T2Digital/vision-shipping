import type { Metadata, Viewport } from 'next';
import './globals.css';
import ClientAppWrapper from '@/components/ClientAppWrapper';

export const metadata: Metadata = {
  title: 'VISION SHIPPING | فيجن للشحن البحري من الصين إلى مصر',
  description: 'منصة الشحن البحري الذكية من الصين إلى مصر - تتبع فوري، عروض أسعار دقيقة، وحلول لوجستية شاملة حتى باب مخزنك.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'VISION',
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#0A1D37',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased selection:bg-gold-500 selection:text-navy-950">
        <ClientAppWrapper>{children}</ClientAppWrapper>
      </body>
    </html>
  );
}

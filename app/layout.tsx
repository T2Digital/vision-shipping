import type { Metadata, Viewport } from 'next';
import './globals.css';
import ClientAppWrapper from '@/components/ClientAppWrapper';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://vision-shipping.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'VISION SHIPPING | الاستيراد المباشر من مصانع الصين والشحن البحري لمصر والسعودية والإمارات',
    template: '%s | VISION SHIPPING',
  },
  description:
    'استورد مباشرةً من مصانع وموردي الصين المعتمدين بدون وسطاء عبر VISION SHIPPING، واشحن بضاعتك بحرياً من الصين إلى مصر والسعودية والإمارات (FCL/LCL). متجر B2B لبيع منتجات الموردين الصينيين دايركت، فحص جودة، تخليص جمركي، حاسبة CBM 3D، وتتبع حي عبر 11 مرحلة.',
  keywords: [
    'الاستيراد من الصين',
    'الاستيراد المباشر من مصانع الصين',
    'شراء من الموردين الصينيين مباشرة',
    'بيع منتجات مصانع الصين جملة',
    'متجر الموردين الصينيين',
    'توريد من الصين لمصر',
    'الاستيراد من الصين إلى السعودية',
    'الاستيراد من الصين إلى الإمارات',
    'شحن بحري من الصين إلى مصر',
    'شحن من الصين للسعودية',
    'شحن من الصين للإمارات',
    'شحن وتخليص جمركي من الصين',
    'شحن حاويات FCL',
    'شحن جزئي LCL',
    'حاسبة CBM 3D',
    'فحص البضاعة في الصين',
    'وسيط استيراد من الصين',
    'موردين إيوو ونينغبو وكوانزو',
    'تتبع الشحنات عبر 11 مرحلة',
    'VISION SHIPPING',
    'فيجن للشحن البحري',
    'Direct China factory sourcing',
    'Buy direct from China suppliers B2B',
    'Wholesale import China to Egypt',
    'Import from China to Saudi Arabia',
    'Import from China to UAE',
    'China to Egypt sea freight',
    'China to MENA shipping & sourcing',
    'FCL LCL ocean freight calculator',
    'Yiwu Ningbo Guangzhou suppliers',
    'Door to door China shipping',
  ],
  authors: [{ name: 'VISION SHIPPING' }],
  creator: 'VISION SHIPPING',
  publisher: 'VISION SHIPPING',
  applicationName: 'VISION SHIPPING',
  category: 'Import, B2B Factory Sourcing & Maritime Shipping',
  manifest: '/manifest.json',
  alternates: {
    canonical: SITE_URL,
    languages: {
      'ar-EG': SITE_URL,
      'en-US': `${SITE_URL}?lang=en`,
      'zh-CN': `${SITE_URL}?lang=zh`,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'ar_EG',
    alternateLocale: ['en_US', 'zh_CN'],
    url: SITE_URL,
    siteName: 'VISION SHIPPING',
    title: 'VISION SHIPPING | استورد دايركت من مصانع الصين واشحن لمصر والسعودية والإمارات',
    description:
      'منصة متكاملة لبيع منتجات الموردين الصينيين مباشرةً بدون وسطاء + شحن بحري (FCL/LCL) من الصين إلى مصر والسعودية والإمارات مع حاسبة CBM 3D وتتبع حي عبر 11 مرحلة.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VISION SHIPPING | الاستيراد من الصين والشحن البحري المباشر',
    description:
      'اشترِ منتجات الموردين الصينيين دايركت عبر التطبيق واشحنها بحرياً من الصين إلى مصر والسعودية والإمارات مع تتبع حي عبر 11 مرحلة.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'VISION SHIPPING',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    shortcut: ['/icon.svg'],
    apple: [
      { url: '/apple-icon', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: '#041024',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'VISION SHIPPING',
      alternateName: ['فيجن للشحن البحري', 'فيجن للشحن البحري الذكي'],
      url: SITE_URL,
      logo: `${SITE_URL}/icon.svg`,
      image: `${SITE_URL}/opengraph-image`,
      description:
        'Direct China B2B factory sourcing platform & end-to-end sea freight forwarder: buy verified Chinese supplier products directly inside the app and ship them from China to Egypt, Saudi Arabia, and the UAE.',
      areaServed: ['EG', 'SA', 'AE', 'CN'],
      contactPoint: [
        {
          '@type': 'ContactPoint',
          telephone: '+20-100-000-0001',
          contactType: 'customer service',
          availableLanguage: ['Arabic', 'English', 'Chinese'],
          areaServed: ['EG', 'SA', 'AE'],
        },
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'VISION SHIPPING',
      publisher: { '@id': `${SITE_URL}/#organization` },
      inLanguage: ['ar', 'en', 'zh'],
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/track?number={tracking_number}`,
        'query-input': 'required name=tracking_number',
      },
    },
    {
      '@type': 'Service',
      name: 'Sea Freight & B2B Sourcing (China to Egypt, Saudi Arabia & UAE)',
      provider: { '@id': `${SITE_URL}/#organization` },
      serviceType: [
        'FCL Ocean Freight (20ft / 40ft / 40HC)',
        'LCL Consolidated Sea Freight',
        'Customs Clearance & ACI Support',
        '3D CBM Container Calculation',
        'China Factory Inspection & Sourcing',
        'Domestic Last-Mile Delivery',
      ],
      areaServed: ['Egypt', 'Saudi Arabia', 'United Arab Emirates'],
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLM Context" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased selection:bg-gold-500 selection:text-navy-950">
        <ClientAppWrapper>{children}</ClientAppWrapper>
      </body>
    </html>
  );
}

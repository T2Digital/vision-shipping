import type { Metadata, Viewport } from 'next';
import './globals.css';
import ClientAppWrapper from '@/components/ClientAppWrapper';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://vision-shipping.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'VISION SHIPPING | فيجن للشحن البحري الذكي من الصين إلى مصر والسعودية والإمارات',
    template: '%s | VISION SHIPPING',
  },
  description:
    'منصة فيجن للشحن البحري الذكي والاستيراد المباشر من مصانع الصين (نينغبو، إيوو، كوانزو، شينزن) إلى موانئ مصر والسعودية والإمارات. شحن حاويات كاملة FCL وجزئي LCL، تتبع حي عبر 11 مرحلة، حاسبة CBM 3D، تخليص جمركي، وتوصيل لباب مخزنك.',
  keywords: [
    'VISION SHIPPING',
    'فيجن للشحن البحري',
    'شحن بحري من الصين إلى مصر',
    'شحن من الصين للسعودية',
    'شحن من الصين للإمارات',
    'شحن حاويات FCL',
    'شحن جزئي LCL',
    'حاسبة CBM',
    'تتبع الشحنات البحرية',
    'تخليص جمركي مصر',
    'الاستيراد من الصين',
    'موردين الصين المعتمدين',
    'ميناء العين السخنة',
    'ميناء الإسكندرية',
    'ميناء جدة الإسلامي',
    'ميناء جبل علي',
    'نينغبو إيوو كوانزو',
    'China to Egypt sea freight',
    'China to Saudi Arabia shipping',
    'China to UAE ocean freight',
    'LCL FCL shipping calculator',
    'CBM 3D container calculator',
    'Yiwu Ningbo freight forwarder',
    'ACI ACID Egypt customs',
    'B2B China factory sourcing',
  ],
  authors: [{ name: 'VISION SHIPPING' }],
  creator: 'VISION SHIPPING',
  publisher: 'VISION SHIPPING',
  applicationName: 'VISION SHIPPING',
  category: 'Logistics & Maritime Shipping',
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
    title: 'VISION SHIPPING | فيجن للشحن البحري الذكي من مصانع الصين لباب مخزنك',
    description:
      'شحن حاويات كاملة وجزئي (FCL/LCL) من الصين إلى مصر والسعودية والإمارات مع تتبع حي عبر 11 مرحلة وخريطة تفاعلية 3D، حاسبة CBM 3D، ومتجر مصانع الصين المعتمدة.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VISION SHIPPING | فيجن للشحن البحري الذكي',
    description:
      'منصة الشحن البحري من الصين إلى مصر والسعودية والإمارات — تتبع حي عبر 11 مرحلة، حاسبة CBM 3D، واستيراد مباشر من المصانع.',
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
        'Smart maritime freight forwarding, customs clearance, and verified B2B China factory sourcing serving Egypt, Saudi Arabia, and the UAE.',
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

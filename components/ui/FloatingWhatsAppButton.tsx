'use client';

import React, { useMemo } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

const COMPANY_WA_NUMBER = '201000000001';

export default function FloatingWhatsAppButton() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const { tx } = useTranslation();

  // Hide inside internal dashboards to keep ERP & driver views uncluttered
  const hidden = pathname.startsWith('/admin') || pathname.startsWith('/driver');

  const prefilledText = useMemo(() => {
    if (pathname.startsWith('/track')) {
      const num = searchParams?.get('number');
      return num
        ? `مرحباً VISION SHIPPING، أستفسر عن حالة الشحنة رقم: ${num}`
        : 'مرحباً VISION SHIPPING، أستفسر عن تتبع شحنتي البحرية';
    }
    if (pathname.startsWith('/market/supplier/')) {
      const code = pathname.split('/').pop() || '';
      return `مرحباً VISION SHIPPING، أستفسر عن منتجات المورد كود: ${code}`;
    }
    if (pathname.startsWith('/market/')) {
      const sku = pathname.split('/').pop() || '';
      return `مرحباً VISION SHIPPING، أستفسر عن سعر وتوريد المنتج كود: ${sku}`;
    }
    if (pathname.startsWith('/quote')) {
      return 'مرحباً VISION SHIPPING، أرغب في مساعدة لتسعير شحنتي من الصين';
    }
    return 'مرحباً VISION SHIPPING، أرغب في الاستفسار عن الشحن البحري من الصين';
  }, [pathname, searchParams]);

  if (hidden) return null;

  const href = `https://wa.me/${COMPANY_WA_NUMBER}?text=${encodeURIComponent(prefilledText)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={tx('تواصل واتساب مباشر', 'Direct WhatsApp Support')}
      title={tx('واتساب مباشر', 'WhatsApp Help')}
      className="fixed bottom-24 sm:bottom-5 start-4 sm:start-5 z-40 group flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-[0_10px_28px_rgba(16,185,129,0.45)] border border-emerald-200/45 transition-all hover:scale-110 active:scale-95 print:hidden"
    >
      <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400/35 opacity-75 animate-ping pointer-events-none" />
      <MessageCircle className="relative w-5 h-5 fill-current" />
    </a>
  );
}

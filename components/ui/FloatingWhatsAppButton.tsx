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
      className="fixed bottom-24 sm:bottom-6 start-4 sm:start-6 z-40 group flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white p-3.5 sm:px-4 sm:py-3 shadow-[0_12px_32px_rgba(16,185,129,0.45)] border border-emerald-200/40 transition-all hover:scale-105 active:scale-95 print:hidden"
    >
      <span className="relative flex items-center justify-center">
        <span className="absolute inline-flex h-full w-full rounded-full bg-white/40 opacity-75 animate-ping" />
        <MessageCircle className="relative w-5 h-5 fill-current" />
      </span>
      <span className="hidden sm:inline text-xs font-black whitespace-nowrap">
        {tx('واتساب مباشر', 'WhatsApp Help')}
      </span>
    </a>
  );
}

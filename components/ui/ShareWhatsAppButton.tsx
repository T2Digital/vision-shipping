'use client';

import React from 'react';
import { Share2 } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

interface ShareWhatsAppButtonProps {
  title: string;
  message: string;
  url?: string;
  className?: string;
}

export default function ShareWhatsAppButton({
  title,
  message,
  url,
  className = '',
}: ShareWhatsAppButtonProps) {
  const { tx } = useTranslation();

  const handleShare = async () => {
    const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');
    const fullText = `${message}\n${shareUrl}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, text: message, url: shareUrl });
        return;
      } catch {
        // User cancelled or browser rejected — fallback to WhatsApp link
      }
    }

    if (typeof window !== 'undefined') {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(fullText)}`,
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-xs font-black transition active:scale-95 ${className}`}
    >
      <Share2 className="w-3.5 h-3.5" />
      <span>{tx('مشاركة عبر واتساب', 'Share via WhatsApp')}</span>
    </button>
  );
}

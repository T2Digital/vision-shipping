'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('VISION App Error Boundary:', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="rim-lit-card max-w-md w-full rounded-3xl p-8 text-center text-white space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-300">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-black text-white">
            حدث خطأ غير متوقع
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            نعتذر عن هذا الخلل المؤقت. يمكنك إعادة المحاولة أو العودة للصفحة الرئيسية.
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs flex items-center gap-2 shadow-gold-glow"
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl rim-lit-capsule text-sky-100 font-bold text-xs flex items-center gap-2 hover:border-gold-400"
          >
            <Home className="w-4 h-4" />
            <span>الرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

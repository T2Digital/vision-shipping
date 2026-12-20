import React from 'react';
import Link from 'next/link';
import { Compass, Home, ShoppingBag } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="rim-lit-card max-w-lg w-full rounded-3xl p-8 sm:p-10 text-center text-white space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300">
          <Compass className="w-8 h-8" />
        </div>
        <div className="space-y-1.5">
          <span className="font-mono text-5xl font-black gold-foil-text block ltr-num">404</span>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            هذه الصفحة غير متوفرة
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            ربما تم نقل الرابط أو حذفه. يمكنك العودة للرئيسية أو تصفح متجر المصانع والشحن.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs flex items-center gap-2 shadow-gold-glow"
          >
            <Home className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </Link>
          <Link
            href="/market"
            className="px-5 py-2.5 rounded-xl rim-lit-capsule text-sky-100 font-bold text-xs flex items-center gap-2 hover:border-gold-400"
          >
            <ShoppingBag className="w-4 h-4 text-gold-400" />
            <span>تصفح متجر المصانع</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

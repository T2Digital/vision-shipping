'use client';

import React from 'react';

export function ShimmerCardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`rounded-3xl border border-sky-400/20 bg-gradient-to-r from-[#071836]/80 via-[#0d2754]/80 to-[#071836]/80 animate-pulse p-5 space-y-4 ${className}`}
    >
      <div className="h-44 rounded-2xl bg-sky-400/10" />
      <div className="h-4 w-3/4 rounded-full bg-sky-300/15" />
      <div className="h-3 w-1/2 rounded-full bg-sky-300/10" />
      <div className="h-10 rounded-xl bg-gold-400/10" />
    </div>
  );
}

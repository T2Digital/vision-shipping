import React from 'react';
import { ShimmerCardSkeleton } from '@/components/ui/ShimmerSkeleton';

export default function MarketLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="h-28 rounded-3xl bg-[#071836]/80 border border-sky-400/20 animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <ShimmerCardSkeleton />
        <ShimmerCardSkeleton />
        <ShimmerCardSkeleton />
        <ShimmerCardSkeleton />
        <ShimmerCardSkeleton />
        <ShimmerCardSkeleton />
      </div>
    </div>
  );
}

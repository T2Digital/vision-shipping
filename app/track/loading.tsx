import React from 'react';

export default function TrackLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="h-24 rounded-3xl bg-[#071836]/80 border border-sky-400/20 animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 h-96 rounded-3xl bg-[#071836]/80 border border-sky-400/20 animate-pulse" />
        <div className="lg:col-span-5 h-96 rounded-3xl bg-[#071836]/80 border border-sky-400/20 animate-pulse" />
      </div>
    </div>
  );
}

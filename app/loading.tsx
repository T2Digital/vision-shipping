import React from 'react';
import { Ship } from 'lucide-react';

export default function Loading() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 py-16 text-white">
      <div className="w-14 h-14 rounded-2xl rim-lit-capsule flex items-center justify-center animate-pulse">
        <Ship className="w-7 h-7 text-gold-400" />
      </div>
      <p className="text-xs font-bold text-sky-200 tracking-wide">
        جاري تحميل البيانات...
      </p>
    </div>
  );
}

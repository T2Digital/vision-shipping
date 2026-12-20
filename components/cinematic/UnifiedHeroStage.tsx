'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Columns2, Globe2, Pause, Play, Ship } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';

const InteractiveEarthGlobe3D = dynamic(
  () => import('@/components/cinematic/InteractiveEarthGlobe3D'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[360px] sm:h-[440px] lg:h-[490px] rounded-[28px] bg-[#04122a] border border-sky-400/25 flex items-center justify-center text-gold-300 text-xs font-bold animate-pulse">
        Loading Live 3D Satellite Globe...
      </div>
    ),
  }
);

const CinematicMaritimeJourney = dynamic(
  () => import('@/components/cinematic/CinematicMaritimeJourney'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[360px] sm:h-[440px] lg:h-[490px] rounded-[28px] bg-[#04122a] border border-sky-400/25 flex items-center justify-center text-gold-300 text-xs font-bold animate-pulse">
        Loading 3D Harbor & Bridge Voyage...
      </div>
    ),
  }
);

interface UnifiedHeroStageProps {
  activeWorld: 'FREIGHT' | 'MARKET';
  selectedCountry: 'EG' | 'SA' | 'AE';
  onSelectCountry: (code: 'EG' | 'SA' | 'AE') => void;
}

const STAGES = [
  { id: 1, ar: 'ميناء الصين', en: 'China Port', durationMs: 4200 },
  { id: 2, ar: 'التحميل', en: 'Loading', durationMs: 5200 },
  { id: 3, ar: 'الإبحار الحي', en: 'Live Sailing', durationMs: 7500 },
  { id: 4, ar: 'الوصول للميناء', en: 'Arrival', durationMs: 4500 },
  { id: 5, ar: 'التفريغ والشاحنة', en: 'Unloading', durationMs: 5500 },
];

export default function UnifiedHeroStage({
  activeWorld,
  selectedCountry,
  onSelectCountry,
}: UnifiedHeroStageProps) {
  const { tx } = useTranslation();
  const [viewMode, setViewMode] = useState<'SYNC' | 'MAP' | 'CINEMA'>('SYNC');
  const [activeStage, setActiveStage] = useState<number>(1);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => {
    if (!autoPlay) return;
    const curr = STAGES.find((s) => s.id === activeStage) || STAGES[0];
    const timer = setTimeout(() => {
      setActiveStage((prev) => (prev >= 5 ? 1 : prev + 1));
    }, curr.durationMs);
    return () => clearTimeout(timer);
  }, [autoPlay, activeStage]);

  return (
    <div className="w-full space-y-3">
      {/* Unified Command Bar: Play Full Voyage + View Mode Switcher + Destination Country */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className={`px-4 py-2 rounded-full text-xs font-black flex items-center gap-1.5 transition shadow-lg ${
              autoPlay
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950 shadow-gold-glow hover:scale-105'
            }`}
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>
              {autoPlay
                ? tx('إيقاف الرحلة التلقائية', 'Pause Auto-Voyage')
                : tx('تشغيل الرحلة الكاملة (خريطة + 3D)', 'Play Full Synced Voyage')}
            </span>
          </button>

          <div className="hidden sm:flex rim-lit-capsule p-1 rounded-full items-center gap-1 text-[11px]">
            {[
              { id: 'SYNC' as const, icon: Columns2, label: tx('متزامن: خريطة + 3D', 'Split Sync') },
              { id: 'MAP' as const, icon: Globe2, label: tx('الخريطة الفضائية', 'Live Map') },
              { id: 'CINEMA' as const, icon: Ship, label: tx('المشهد السينمائي 3D', '3D Cinema') },
            ].map((m) => {
              const Icon = m.icon;
              const active = viewMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`px-3 py-1 rounded-full font-bold flex items-center gap-1.5 transition ${
                    active ? 'bg-sky-400 text-navy-950 font-black' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Compact Toggle */}
        <div className="flex sm:hidden rim-lit-capsule p-1 rounded-full items-center gap-1 text-[10px]">
          <button
            type="button"
            onClick={() => setViewMode('MAP')}
            className={`px-3 py-1 rounded-full font-bold ${
              viewMode !== 'CINEMA' ? 'bg-sky-400 text-navy-950 font-black' : 'text-slate-200'
            }`}
          >
            {tx('خريطة حية', 'Map')}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('CINEMA')}
            className={`px-3 py-1 rounded-full font-bold ${
              viewMode === 'CINEMA' ? 'bg-gold-400 text-navy-950 font-black' : 'text-slate-200'
            }`}
          >
            {tx('مشهد 3D', '3D')}
          </button>
        </div>

        {/* Destination Selector */}
        <div className="hidden md:flex rim-lit-capsule p-1 rounded-full items-center gap-1 text-xs">
          {(
            [
              { code: 'EG', label: tx('مصر', 'Egypt') },
              { code: 'SA', label: tx('السعودية', 'Saudi') },
              { code: 'AE', label: tx('الإمارات', 'UAE') },
            ] as const
          ).map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => onSelectCountry(c.code)}
              className={`px-3 py-1 rounded-full font-bold flex items-center gap-1.5 transition ${
                selectedCountry === c.code
                  ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black'
                  : 'text-slate-200 hover:text-white'
              }`}
            >
              <CountryFlag code={c.code} className="w-4 h-3" />
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Synchronized Viewport(s) */}
      <div
        className={`grid gap-3 sm:gap-4 ${
          viewMode === 'SYNC' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {(viewMode === 'SYNC' || viewMode === 'MAP') && (
          <div className={viewMode === 'SYNC' ? 'lg:col-span-5' : 'w-full'}>
            <InteractiveEarthGlobe3D
              activeWorld={activeWorld}
              selectedCountry={selectedCountry}
              onSelectCountry={onSelectCountry}
              externalStage={activeStage}
              embedded
            />
          </div>
        )}

        {(viewMode === 'SYNC' || viewMode === 'CINEMA') && (
          <div
            className={
              viewMode === 'SYNC' ? 'hidden sm:block lg:col-span-7' : 'w-full'
            }
          >
            <CinematicMaritimeJourney
              selectedCountry={selectedCountry}
              onSelectCountry={onSelectCountry}
              externalStage={activeStage}
              onStageChange={(st) => setActiveStage(st)}
              embedded
            />
          </div>
        )}
      </div>

      {/* Shared 5-Stage Synchronized Stepper Bar (Controls BOTH Satellite Map & 3D Harbor!) */}
      <div className="rim-lit-capsule p-1.5 rounded-2xl grid grid-cols-5 gap-1.5">
        {STAGES.map((st) => {
          const isCurr = activeStage === st.id;
          const isDone = activeStage > st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setActiveStage(st.id);
              }}
              className={`py-2 px-1.5 rounded-xl text-center transition-all ${
                isCurr
                  ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black shadow-md'
                  : isDone
                  ? 'bg-sky-400/20 border border-sky-400/35 text-sky-100 font-bold'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="block font-mono text-[10px] ltr-num">0{st.id}</span>
              <span className="block text-[10px] sm:text-xs font-bold truncate mt-0.5">
                {tx(st.ar, st.en)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

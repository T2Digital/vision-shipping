'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Anchor,
  Camera,
  Check,
  Compass,
  Globe2,
  MapPin,
  Navigation,
  Package,
  Pause,
  Play,
  RotateCcw,
  Ship,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';

const InteractiveEarthGlobe3D = dynamic(
  () => import('@/components/cinematic/InteractiveEarthGlobe3D'),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-[#04122a] flex items-center justify-center text-sky-300 text-xs font-bold animate-pulse">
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
      <div className="w-full h-full bg-[#04122a] flex items-center justify-center text-gold-300 text-xs font-bold animate-pulse">
        Loading 3D Harbor & Bridge Voyage...
      </div>
    ),
  }
);

interface UnifiedHeroStageProps {
  activeWorld: 'FREIGHT' | 'MARKET';
  selectedCountry: 'EG' | 'SA' | 'AE';
  onSelectCountry: (code: 'EG' | 'SA' | 'AE') => void;
  overlayContent?: React.ReactNode;
}

interface StageDef {
  id: number;
  start: number;
  end: number;
  ar: string;
  en: string;
  badge: string;
  captionAr: string;
  captionEn: string;
}

const TOTAL_LOOP_SECONDS = 54;

const STAGES: StageDef[] = [
  {
    id: 1,
    start: 0.0,
    end: 0.14,
    ar: 'زووم ميناء الصين',
    en: 'China Zoom-In',
    badge: '01 • SATELLITE ➔ CHINA PORT',
    captionAr: 'زووم إن مباشر من القمر الصناعي إلى داخل ميناء نينغبو / إيوو في الصين',
    captionEn: 'Live satellite zoom-in directly into Ningbo / Yiwu Port, China',
  },
  {
    id: 2,
    start: 0.14,
    end: 0.34,
    ar: 'التحميل والتحرك',
    en: 'Load & Depart',
    badge: '02 • CRANE LOADING & DEPARTURE',
    captionAr: 'رافعات الرصيف ترفع الحاويات وترصّها على السفينة ثم تبدأ الإبحار',
    captionEn: 'STS gantry cranes load containers onto the ship before departure',
  },
  {
    id: 3,
    start: 0.34,
    end: 0.64,
    ar: 'الإبحار الحي',
    en: 'Live Sailing',
    badge: '03 • ZOOM-OUT • OCEAN VOYAGE',
    captionAr: 'زووم أوت للكرة الفضائية وإبحار فعلي على المسار البحري بالخط الذهبي',
    captionEn: 'Zoom-out to satellite globe for live sailing across the sea corridor',
  },
  {
    id: 4,
    start: 0.64,
    end: 0.80,
    ar: 'زووم الوصول',
    en: 'Arrival Zoom',
    badge: '04 • ZOOM-IN • PORT APPROACH',
    captionAr: 'زووم إن على ميناء الوصول واقتراب السفينة من معالم الدولة والرصيف',
    captionEn: 'Satellite zoom-in & 3D approach toward destination port landmarks',
  },
  {
    id: 5,
    start: 0.80,
    end: 1.0,
    ar: 'التفريغ والشاحنة',
    en: 'Unload & Dispatch',
    badge: '05 • UNLOADING & DELIVERY',
    captionAr: 'تفريغ الحاوية بالرافعة الإقليمية وانطلاق الشاحنة نحو مخزن العميل',
    captionEn: 'Emerald crane unloading straight onto the delivery semi-truck',
  },
];

const DEST_INFO: Record<
  'EG' | 'SA' | 'AE',
  {
    nameAr: string;
    nameEn: string;
    portAr: string;
    portEn: string;
    coords: string;
    totalNM: number;
    transitAr: string;
    transitEn: string;
  }
> = {
  EG: {
    nameAr: 'مصر',
    nameEn: 'Egypt',
    portAr: 'السخنة • الإسكندرية',
    portEn: 'Sokhna • Alexandria',
    coords: '31.19°N, 29.87°E',
    totalNM: 6180,
    transitAr: '16–20 يوم',
    transitEn: '16–20 Days',
  },
  SA: {
    nameAr: 'السعودية',
    nameEn: 'Saudi Arabia',
    portAr: 'ميناء جدة الإسلامي',
    portEn: 'Jeddah Islamic Port',
    coords: '21.47°N, 39.16°E',
    totalNM: 5540,
    transitAr: '14–18 يوم',
    transitEn: '14–18 Days',
  },
  AE: {
    nameAr: 'الإمارات',
    nameEn: 'UAE',
    portAr: 'ميناء جبل علي - دبي',
    portEn: 'Jebel Ali Port, Dubai',
    coords: '25.00°N, 55.06°E',
    totalNM: 4720,
    transitAr: '12–15 يوم',
    transitEn: '12–15 Days',
  },
};

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function getStageFromT(t: number): StageDef {
  for (let i = STAGES.length - 1; i >= 0; i--) {
    if (t >= STAGES[i].start) return STAGES[i];
  }
  return STAGES[0];
}

export default function UnifiedHeroStage({
  activeWorld,
  selectedCountry,
  onSelectCountry,
  overlayContent,
}: UnifiedHeroStageProps) {
  const { tx } = useTranslation();

  // Plays automatically ONCE on page load like a luxury cinematic film, then pauses cleanly at Stage 05!
  const [autoPlay, setAutoPlay] = useState(true);
  const [hasCompletedOnce, setHasCompletedOnce] = useState(false);
  const [engineMode, setEngineMode] = useState<'AUTO' | 'MAP' | 'CINEMA'>('AUTO');
  const [timelineT, setTimelineT] = useState(0.0);
  const [pipExpanded, setPipExpanded] = useState(false);

  const timelineRef = useRef(0.0);
  const lastFrameRef = useRef<number | null>(null);

  // Smooth 60fps single-run playback loop (pauses gracefully at 100% — replayable anytime manually!)
  useEffect(() => {
    if (!autoPlay) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.08, Math.max(0, (now - lastFrameRef.current) / 1000));
      lastFrameRef.current = now;

      const next = timelineRef.current + dt / TOTAL_LOOP_SECONDS;
      if (next >= 1) {
        timelineRef.current = 1;
        setTimelineT(1);
        setAutoPlay(false);
        setHasCompletedOnce(true);
        return;
      }
      timelineRef.current = next;
      setTimelineT(next);

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [autoPlay]);

  const currentStage = useMemo(() => getStageFromT(timelineT), [timelineT]);

  // Determine exact smooth blend factor between 3D Harbor (0) and Live Satellite Globe (1)
  // EXACT SEQUENCE:
  //   01 (0.00->0.14): Start on Satellite Globe zooming INTO China Port -> cross-fade into 3D China Port!
  //   02 (0.14->0.34): Full 3D China Port loading & departure -> zoom-out into Satellite Globe!
  //   03 (0.34->0.64): Full Satellite Globe Ocean Voyage!
  //   04 (0.64->0.80): Satellite Globe zooming INTO Destination Port -> cross-fade into 3D Country Port!
  //   05 (0.80->1.00): Full 3D Country-Distinct Destination Port Unloading & Dispatch!
  const mapBlend = useMemo(() => {
    if (engineMode === 'MAP') return 1;
    if (engineMode === 'CINEMA') return 0;

    if (timelineT < 0.10) return 1; // Satellite Zoom-In to China Port
    if (timelineT < 0.15) return 1 - (timelineT - 0.10) / 0.05; // Enter 3D China Port
    if (timelineT < 0.31) return 0; // Full 3D China Loading & Departure
    if (timelineT < 0.36) return (timelineT - 0.31) / 0.05; // Zoom-Out to Satellite Globe
    if (timelineT < 0.72) return 1; // Full Satellite Sailing + Destination Zoom-In
    if (timelineT < 0.78) return 1 - (timelineT - 0.72) / 0.06; // Enter 3D Destination Port
    return 0; // Full 3D Country-Distinct Unloading & Truck Dispatch
  }, [engineMode, timelineT]);

  // Map unified timeline `t` to each engine's internal progress (0..1)
  const cinemaProgress = useMemo(() => {
    if (timelineT < 0.14) {
      return 0.04;
    }
    if (timelineT < 0.34) {
      // 02: STS Gantry Cranes hoisting containers onto ship deck & starting departure (0.16 -> 0.44)
      return 0.16 + ((timelineT - 0.14) / 0.2) * 0.28;
    }
    if (timelineT < 0.64) {
      // 03: Ship departing & sailing across strait bridge (0.44 -> 0.70)
      return 0.44 + ((timelineT - 0.34) / 0.3) * 0.26;
    }
    if (timelineT < 0.80) {
      // 04: Approaching distinct country destination port (0.70 -> 0.85)
      return 0.7 + ((timelineT - 0.64) / 0.16) * 0.15;
    }
    // 05: Emerald crane unloading onto delivery truck (0.85 -> 1.00)
    return 0.85 + ((timelineT - 0.80) / 0.2) * 0.15;
  }, [timelineT]);

  const mapVoyageProgress = useMemo(() => {
    if (timelineT < 0.34) return 0.02;
    if (timelineT < 0.70) {
      // Smooth continuous sailing across China -> India -> Red Sea -> Destination port!
      return 0.03 + ((timelineT - 0.34) / 0.36) * 0.94;
    }
    return 1.0;
  }, [timelineT]);

  const dest = DEST_INFO[selectedCountry];
  const currentNM = Math.round(dest.totalNM * mapVoyageProgress);

  // Real Port Photo PiP Card data (changes dynamically per stage & destination!)
  const portPip = useMemo(() => {
    if (currentStage.id === 1 || currentStage.id === 2) {
      return {
        image: '/assets/cinematic/china-ningbo-port.jpg',
        tag: tx('بث مباشر • الصين', 'LIVE CAM • CN'),
        title: tx('ميناء نينغبو / إيوو', 'Ningbo / Yiwu Port'),
        coords: '29.94°N, 121.84°E',
        accent: 'border-sky-400/50 text-sky-300',
        dot: 'bg-sky-400',
      };
    }
    if (currentStage.id === 3) {
      return {
        image: '/assets/cinematic/ocean-vessel-transit.jpg',
        tag: tx('الممر البحري الحي', 'OCEAN CORRIDOR'),
        title: `${currentNM.toLocaleString()} / ${dest.totalNM.toLocaleString()} NM`,
        coords: `${tx('المدة:', 'ETA:')} ${tx(dest.transitAr, dest.transitEn)}`,
        accent: 'border-gold-400/55 text-gold-300',
        dot: 'bg-amber-400',
      };
    }
    return {
      image: '/assets/cinematic/suez-mena-arrival.jpg',
      tag: tx(`الوصول • ${dest.nameAr}`, `ARRIVAL • ${selectedCountry}`),
      title: tx(dest.portAr, dest.portEn),
      coords: dest.coords,
      accent: 'border-emerald-400/55 text-emerald-300',
      dot: 'bg-emerald-400',
    };
  }, [currentStage.id, currentNM, dest, selectedCountry, tx]);

  const jumpToStage = useCallback((st: StageDef) => {
    const target = st.start + 0.005;
    timelineRef.current = target;
    setTimelineT(target);
  }, []);

  const handleRestart = () => {
    timelineRef.current = 0.0;
    setTimelineT(0.0);
    setHasCompletedOnce(false);
    setEngineMode('AUTO');
    setAutoPlay(true);
  };

  const handleTogglePlay = () => {
    if (autoPlay) {
      setAutoPlay(false);
    } else if (timelineRef.current >= 0.99 || hasCompletedOnce) {
      handleRestart();
    } else {
      setAutoPlay(true);
    }
  };

  return (
    <div className="w-full space-y-2.5 select-none">
      {/* SINGLE UNIFIED FULL-WIDTH CINEMATIC VIEWPORT (First element visible on load!) */}
      <div className="relative w-full h-[540px] sm:h-[640px] lg:h-[690px] rounded-[24px] sm:rounded-[34px] overflow-hidden border border-sky-400/40 shadow-[0_28px_80px_rgba(1,6,20,0.9),inset_0_1px_1px_rgba(255,255,255,0.28)] bg-[#030e24]">
        {/* LAYER A: FULL 3D HARBOR, CRANES, LIGHTHOUSES, BRIDGE & SEMI-TRUCK */}
        <div
          className="absolute inset-0 transition-transform duration-700 ease-out will-change-transform"
          style={{
            opacity: clamp01(1 - mapBlend),
            transform: `scale(${1 + mapBlend * 0.14})`,
            pointerEvents: mapBlend < 0.55 ? 'auto' : 'none',
            zIndex: mapBlend < 0.5 ? 2 : 1,
          }}
        >
          <CinematicMaritimeJourney
            selectedCountry={selectedCountry}
            onSelectCountry={onSelectCountry}
            externalStage={currentStage.id}
            externalProgress={cinemaProgress}
            embedded
            fillParent
            hideOverlayChrome
          />
        </div>

        {/* LAYER B: LIVE 3D SATELLITE MAPLIBRE GLOBE (REAL CHINA -> MENA OCEAN SAILING & PORT ZOOM!) */}
        <div
          className="absolute inset-0 transition-transform duration-700 ease-out will-change-transform"
          style={{
            opacity: clamp01(mapBlend),
            transform: `scale(${0.92 + mapBlend * 0.08})`,
            pointerEvents: mapBlend >= 0.55 ? 'auto' : 'none',
            zIndex: mapBlend >= 0.5 ? 2 : 1,
          }}
        >
          <InteractiveEarthGlobe3D
            activeWorld={activeWorld}
            selectedCountry={selectedCountry}
            onSelectCountry={onSelectCountry}
            externalStage={currentStage.id}
            externalProgress={mapVoyageProgress}
            embedded
            fillParent
          />
        </div>

        {/* LUMINOUS COSMIC SPACE & HERO BACKDROP (Visible around the Globe during Satellite Voyage!) */}
        {mapBlend > 0.05 && (
          <div
            className="pointer-events-none absolute inset-0 z-[3] transition-opacity duration-700"
            style={{
              opacity: clamp01(mapBlend) * 0.9,
              WebkitMaskImage:
                currentStage.id === 3
                  ? 'radial-gradient(circle at 50% 60%, transparent 25%, rgba(0,0,0,0.92) 48%, black 75%)'
                  : 'radial-gradient(circle at 50% 50%, transparent 60%, black 100%)',
              maskImage:
                currentStage.id === 3
                  ? 'radial-gradient(circle at 50% 60%, transparent 25%, rgba(0,0,0,0.92) 48%, black 75%)'
                  : 'radial-gradient(circle at 50% 50%, transparent 60%, black 100%)',
            }}
          >
            {/* Hero Maritime & Space Panoramic Layer */}
            <div
              className="absolute inset-0 bg-cover bg-center opacity-55"
              style={{
                backgroundImage:
                  activeWorld === 'MARKET'
                    ? "url('/assets/cinematic/market-factory-backdrop.jpg')"
                    : "url('/assets/cinematic/hero-maritime-backdrop.jpg')",
              }}
            />
            {/* Royal Sapphire Nebula Glow matching the rest of the app */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 20% 28%, rgba(14,165,233,0.34), transparent 46%), radial-gradient(ellipse at 82% 24%, rgba(251,191,36,0.18), transparent 44%), radial-gradient(circle at 50% 60%, rgba(56,189,248,0.22), rgba(4,18,46,0.58) 58%, rgba(3,12,30,0.72) 100%)',
              }}
            />
            {/* Subtle Crisp Starfield Dust */}
            <div
              className="absolute inset-0 opacity-75"
              style={{
                backgroundImage:
                  'radial-gradient(1.5px 1.5px at 14% 22%, rgba(255,255,255,0.9), transparent), radial-gradient(1.2px 1.2px at 28% 48%, rgba(186,230,253,0.85), transparent), radial-gradient(1.8px 1.8px at 41% 16%, rgba(253,230,138,0.85), transparent), radial-gradient(1.2px 1.2px at 63% 14%, rgba(255,255,255,0.8), transparent), radial-gradient(1.6px 1.6px at 78% 36%, rgba(125,211,252,0.9), transparent), radial-gradient(1.2px 1.2px at 89% 21%, rgba(255,255,255,0.9), transparent), radial-gradient(1.4px 1.4px at 19% 74%, rgba(255,255,255,0.75), transparent), radial-gradient(1.6px 1.6px at 85% 68%, rgba(253,230,138,0.8), transparent), radial-gradient(1px 1px at 52% 10%, rgba(255,255,255,0.85), transparent), radial-gradient(1.2px 1.2px at 9% 41%, rgba(186,230,253,0.8), transparent), radial-gradient(1.2px 1.2px at 93% 47%, rgba(255,255,255,0.8), transparent)',
              }}
            />
          </div>
        )}

        {/* Subtle Vignette for razor-sharp HUD legibility */}
        <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#020817]/75 via-transparent to-[#020817]/45" />

        {/* TOP UNIFIED COMMAND HUD (Zero duplicate buttons!) */}
        <div className="absolute top-3 inset-x-3 sm:top-4 sm:inset-x-4 z-30 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-black flex items-center gap-1.5 transition shadow-xl ${
                autoPlay
                  ? 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950'
                  : 'rim-lit-capsule text-white hover:bg-white/15'
              }`}
            >
              {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>
                {autoPlay
                  ? tx('إيقاف العرض', 'Pause')
                  : hasCompletedOnce
                  ? tx('إعادة الرحلة', 'Replay Voyage')
                  : tx('تشغيل الرحلة', 'Play Voyage')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleRestart}
              title={tx('إعادة من ميناء الصين', 'Restart from China Port')}
              className="p-2 rounded-full rim-lit-capsule text-sky-100 hover:text-gold-300 hover:bg-white/10 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            {/* Quick Mode Override */}
            <div className="hidden sm:flex rim-lit-capsule p-0.5 rounded-full items-center gap-0.5 text-[10px]">
              {(
                [
                  { id: 'AUTO', icon: Sparkles, label: tx('تلقائي مدمج', 'Seamless') },
                  { id: 'MAP', icon: Globe2, label: tx('خريطة حية', 'Live Map') },
                  { id: 'CINEMA', icon: Ship, label: tx('الميناء 3D', '3D Port') },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = engineMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setEngineMode(m.id)}
                    className={`px-2.5 py-1 rounded-full font-bold flex items-center gap-1 transition ${
                      active
                        ? 'bg-sky-400 text-navy-950 font-black'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Destination Country Selector */}
          <div className="pointer-events-auto rim-lit-capsule p-1 rounded-full flex items-center gap-1 text-[10px] sm:text-xs shadow-xl">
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
                className={`px-2.5 sm:px-3 py-1 rounded-full font-bold flex items-center gap-1.5 transition ${
                  selectedCountry === c.code
                    ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <CountryFlag code={c.code} className="w-4 h-3" />
                <span className="hidden xs:inline">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* FLOATING BRAND & HERO OVERLAY INSIDE THE UNIFIED ENGINE */}
        {overlayContent && (
          <div className="pointer-events-none absolute top-[52px] sm:top-[64px] inset-x-2.5 sm:inset-x-6 z-20 flex flex-col items-center">
            <div className="pointer-events-auto w-full max-w-4xl">
              {overlayContent}
            </div>
          </div>
        )}

        {/* FLOATING REAL PORT PHOTO PiP CARD (مربع صور الموانئ الحقيقية) */}
        <button
          type="button"
          onClick={() => setPipExpanded((v) => !v)}
          title={tx('اضغط لتكبير/تصغير صورة الميناء', 'Click to expand/collapse real port photo')}
          className={`hidden sm:block absolute ${
            pipExpanded ? 'w-72 md:w-80' : 'w-48 md:w-56'
          } bottom-[112px] end-4 z-20 rounded-2xl overflow-hidden border ${portPip.accent} bg-[#030e24]/85 backdrop-blur-xl shadow-[0_18px_45px_rgba(0,0,0,0.75)] transition-all duration-300 text-start group hover:scale-[1.03]`}
        >
          <div className={`relative w-full ${pipExpanded ? 'h-40' : 'h-24'} overflow-hidden`}>
            <img
              src={portPip.image}
              alt={portPip.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#020817] via-transparent to-transparent" />
            <div className="absolute top-2 start-2 px-2 py-0.5 rounded-full bg-[#020817]/75 backdrop-blur-md border border-white/15 flex items-center gap-1.5 text-[9px] font-black text-white">
              <span className={`w-1.5 h-1.5 rounded-full ${portPip.dot} animate-ping`} />
              <Camera className="w-2.5 h-2.5" />
              <span>{portPip.tag}</span>
            </div>
          </div>
          <div className="px-2.5 py-2 space-y-0.5">
            <div className="text-[11px] font-black text-white truncate">{portPip.title}</div>
            <div className="flex items-center gap-1 text-[9.5px] font-mono text-slate-300 ltr-num">
              <MapPin className="w-2.5 h-2.5 text-gold-400 shrink-0" />
              <span className="truncate">{portPip.coords}</span>
            </div>
          </div>
        </button>

        {/* BOTTOM CAPTION + 5-CHAPTER VIDEO TIMELINE BAR */}
        <div className="absolute bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-4 z-20 space-y-2 pointer-events-none">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="pointer-events-auto rim-lit-capsule rounded-2xl px-3.5 py-2 sm:px-4 sm:py-2.5 max-w-xl">
              <div className="flex items-center gap-2">
                <span className="text-[9.5px] sm:text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-gold-400/20 border border-gold-400/40 text-gold-300 ltr-num">
                  {currentStage.badge}
                </span>
                <span className="text-[10px] font-mono font-bold text-sky-300 ltr-num">
                  {mapBlend >= 0.5 ? `SAT • ${currentNM.toLocaleString()} NM` : '3D HARBOR'}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-black text-white mt-1 leading-snug">
                {tx(currentStage.captionAr, currentStage.captionEn)}
              </p>
            </div>
          </div>

          {/* 5-Stage Modern Luminous Video Chapter Timeline (Horizontally scrollable on mobile — ZERO truncated labels!) */}
          <div className="pointer-events-auto rounded-2xl bg-[#020919]/75 backdrop-blur-sm border border-sky-400/25 p-1.5 shadow-[0_14px_38px_rgba(1,6,20,0.85)] flex sm:grid sm:grid-cols-5 gap-1.5 overflow-x-auto sm:overflow-visible no-scrollbar snap-x snap-mandatory">
            {STAGES.map((st) => {
              const isCurr = currentStage.id === st.id;
              const isDone = timelineT >= st.end;
              const fillPct = isDone
                ? 100
                : isCurr
                ? clamp01((timelineT - st.start) / (st.end - st.start)) * 100
                : 0;

              const StageIcon =
                st.id === 1
                  ? Compass
                  : st.id === 2
                  ? Package
                  : st.id === 3
                  ? Navigation
                  : st.id === 4
                  ? Anchor
                  : Truck;

              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => jumpToStage(st)}
                  className={`relative overflow-hidden py-2 sm:py-2.5 px-3 sm:px-2 min-w-[106px] sm:min-w-0 shrink-0 snap-start rounded-xl text-center transition-all duration-300 flex flex-col items-center justify-center gap-1 group ${
                    isCurr
                      ? 'bg-gradient-to-br from-amber-500/25 via-gold-400/15 to-[#061836] border border-gold-400/80 text-white shadow-[0_0_22px_rgba(251,191,36,0.35),inset_0_1px_0_rgba(255,255,255,0.22)] scale-[1.02]'
                      : isDone
                      ? 'bg-gradient-to-br from-sky-500/18 to-emerald-500/10 border border-sky-400/45 text-sky-100 hover:border-sky-300/70'
                      : 'bg-white/[0.04] border border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.08] hover:border-sky-400/30'
                  }`}
                >
                  {/* Animated Luminous Progress Beam */}
                  <div
                    className={`absolute bottom-0 start-0 h-[3px] transition-all duration-150 ${
                      isCurr
                        ? 'bg-gradient-to-r from-amber-400 via-gold-300 to-yellow-200 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                        : isDone
                        ? 'bg-gradient-to-r from-sky-400 to-emerald-400'
                        : 'bg-transparent'
                    }`}
                    style={{ width: `${fillPct}%` }}
                  />

                  <div className="relative flex items-center gap-1.5">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${
                        isCurr
                          ? 'bg-gradient-to-br from-gold-300 to-amber-500 text-navy-950 shadow-[0_0_12px_rgba(251,191,36,0.7)]'
                          : isDone
                          ? 'bg-emerald-400/25 border border-emerald-400/60 text-emerald-300'
                          : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {isDone && !isCurr ? (
                        <Check className="w-3 h-3 stroke-[3]" />
                      ) : (
                        <StageIcon className="w-3 h-3 stroke-[2.4]" />
                      )}
                    </span>
                    <span
                      className={`font-mono text-[10px] ltr-num font-black ${
                        isCurr ? 'text-gold-300' : isDone ? 'text-sky-300' : 'text-slate-400'
                      }`}
                    >
                      0{st.id}
                    </span>
                  </div>

                  <span
                    className={`relative block text-[9.5px] sm:text-[11px] font-black truncate max-w-full ${
                      isCurr ? 'text-white' : isDone ? 'text-sky-100' : 'text-slate-300'
                    }`}
                  >
                    {tx(st.ar, st.en)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

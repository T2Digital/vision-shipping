'use client';

import React, { useEffect, useRef, useState } from 'react';
import createGlobe from 'cobe';
import { motion } from 'framer-motion';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';

interface CobeRealGlobeProps {
  activeWorld: 'FREIGHT' | 'MARKET';
  selectedCountry: 'EG' | 'SA' | 'AE';
  onSelectCountry?: (code: 'EG' | 'SA' | 'AE') => void;
}

const TARGET_PHI: Record<'EG' | 'SA' | 'AE', number> = {
  EG: 3.92,
  SA: 3.76,
  AE: 3.55,
};

export default function CobeRealGlobe({
  activeWorld,
  selectedCountry,
  onSelectCountry,
}: CobeRealGlobeProps) {
  const { tx } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerInteracting = useRef<number | null>(null);
  const pointerInteractionMovement = useRef(0);
  const countryRef = useRef(selectedCountry);
  const worldRef = useRef(activeWorld);
  const [cobeOk, setCobeOk] = useState(true);

  useEffect(() => {
    countryRef.current = selectedCountry;
    worldRef.current = activeWorld;
  }, [selectedCountry, activeWorld]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let phi = TARGET_PHI[countryRef.current] || 3.8;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = canvas.offsetWidth || 380;

    const measure = () => {
      if (canvas && canvas.offsetWidth > 0) {
        width = canvas.offsetWidth;
      }
    };
    measure();
    window.addEventListener('resize', measure);
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => measure())
        : null;
    ro?.observe(canvas);

    let globe: any;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: dpr,
        width: Math.round(width * dpr),
        height: Math.round(width * dpr),
        phi,
        theta: 0.24,
        scale: 0.96,
        dark: 1,
        diffuse: 1.35,
        mapSamples: 14000,
        mapBrightness: 6.8,
        baseColor: [0.05, 0.14, 0.28],
        markerColor: activeWorld === 'MARKET' ? [0.2, 0.88, 0.62] : [0.96, 0.76, 0.22],
        glowColor: activeWorld === 'MARKET' ? [0.05, 0.22, 0.19] : [0.14, 0.11, 0.04],
        markers: [
          // China Manufacturing & Port Hubs
          { location: [29.306, 120.075], size: 0.075 }, // Yiwu / Ningbo
          { location: [23.129, 113.264], size: 0.075 }, // Guangzhou
          { location: [22.543, 114.057], size: 0.065 }, // Shenzhen
          // Strategic Chokepoint
          { location: [12.6, 43.3], size: 0.045 }, // Bab el-Mandeb
          // MENA Destination Hubs
          { location: [29.96, 32.55], size: selectedCountry === 'EG' ? 0.11 : 0.06 }, // Egypt (Sokhna / Suez)
          { location: [31.2, 29.91], size: selectedCountry === 'EG' ? 0.08 : 0.045 }, // Alexandria
          { location: [21.485, 39.192], size: selectedCountry === 'SA' ? 0.11 : 0.06 }, // Saudi (Jeddah)
          { location: [26.43, 50.1], size: selectedCountry === 'SA' ? 0.075 : 0.045 }, // Dammam
          { location: [25.01, 55.06], size: selectedCountry === 'AE' ? 0.11 : 0.06 }, // UAE (Jebel Ali - Dubai)
        ],
        onRender: (state) => {
          if (pointerInteracting.current === null) {
            const target = TARGET_PHI[countryRef.current] || 3.8;
            // Gentle breathing orbit around the China-MENA trade corridor
            const osc = Math.sin(Date.now() * 0.0007) * 0.28;
            phi += (target + osc - phi) * 0.035;
          }
          state.phi = phi + pointerInteractionMovement.current;
          state.width = Math.round(width * dpr);
          state.height = Math.round(width * dpr);
        },
      });
    } catch {
      setCobeOk(false);
      window.removeEventListener('resize', measure);
      ro?.disconnect();
      return;
    }

    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
      try {
        globe?.destroy?.();
      } catch {}
    };
  }, [activeWorld, selectedCountry]);

  // Resilient 2D Canvas fallback if WebGL is unavailable in headless environments
  useEffect(() => {
    if (cobeOk) return;
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    let raf: number;
    let rot = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const w = (cvs.width = cvs.clientWidth || 380);
      const h = (cvs.height = cvs.clientHeight || 380);
      ctx.clearRect(0, 0, w, h);
      rot += 0.008;
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.38;
      const g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, 10, cx, cy, r);
      g.addColorStop(0, '#0F2952');
      g.addColorStop(1, '#040B16');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(212,175,55,0.5)';
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const rx = Math.abs(Math.cos(rot + (i * Math.PI) / 8)) * r;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(2, rx), r, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251,191,36,0.18)';
        ctx.stroke();
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [cobeOk]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="relative w-full h-[320px] sm:h-[395px] lg:h-[440px] flex items-center justify-center select-none"
    >
      {/* Ambient Halo Ring behind Real-Continents COBE Globe */}
      <div
        className={`pointer-events-none absolute w-[270px] h-[270px] sm:w-[350px] sm:h-[350px] rounded-full blur-3xl opacity-30 transition-colors duration-700 ${
          activeWorld === 'MARKET' ? 'bg-emerald-400' : 'bg-gold-500'
        }`}
      />

      <div
        className="w-full max-w-[380px] aspect-square relative mx-auto"
        style={{
          WebkitMaskImage:
            'radial-gradient(closest-side at center, black 76%, rgba(0,0,0,0.45) 89%, transparent 99%)',
          maskImage:
            'radial-gradient(closest-side at center, black 76%, rgba(0,0,0,0.45) 89%, transparent 99%)',
        }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            pointerInteracting.current = e.clientX - pointerInteractionMovement.current * 140;
          }}
          onPointerUp={() => {
            pointerInteracting.current = null;
          }}
          onPointerOut={() => {
            pointerInteracting.current = null;
          }}
          onMouseMove={(e) => {
            if (pointerInteracting.current !== null) {
              const delta = e.clientX - pointerInteracting.current;
              pointerInteractionMovement.current = delta / 140;
            }
          }}
          onTouchMove={(e) => {
            if (pointerInteracting.current !== null && e.touches[0]) {
              const delta = e.touches[0].clientX - pointerInteracting.current;
              pointerInteractionMovement.current = delta / 140;
            }
          }}
          className="w-full h-full cursor-grab active:cursor-grabbing block"
        />
      </div>

      {/* Interactive Country Hub Pills Overlaid on 3D COBE Scene */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-navy-950/90 backdrop-blur-2xl px-2.5 py-1.5 rounded-2xl border border-gold-500/35 shadow-2xl">
        {(
          [
            { code: 'EG', name: tx('مصر', 'Egypt', '埃及') },
            { code: 'SA', name: tx('السعودية', 'Saudi Arabia', '沙特') },
            { code: 'AE', name: tx('الإمارات', 'UAE', '阿联酋') },
          ] as const
        ).map((hub) => {
          const active = selectedCountry === hub.code;
          return (
            <button
              key={hub.code}
              type="button"
              onClick={() => onSelectCountry?.(hub.code)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950 shadow-md scale-105 font-black'
                  : 'text-slate-300 hover:text-white hover:bg-navy-800/70'
              }`}
            >
              <CountryFlag code={hub.code} />
              <span>{hub.name}</span>
            </button>
          );
        })}
      </div>

      {/* Top-right 3D Telemetry Tag */}
      <div className="absolute top-2 right-2 bg-navy-950/80 backdrop-blur-md border border-gold-500/30 px-3 py-1 rounded-xl text-[10px] text-gold-300 font-bold flex items-center gap-1.5 pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
        <span>
          {tx(
            'قارات وموانئ حقيقية 3D • اسحب للتدوير',
            'Real-World 3D Continents • Drag to Orbit',
            '3D真实大陆航线 • 拖动旋转'
          )}
        </span>
      </div>
    </motion.div>
  );
}

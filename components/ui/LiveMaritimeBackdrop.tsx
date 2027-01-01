'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Global Living Cinematic Maritime Backdrop mounted behind the entire application.
 * - Fixed behind all scroll (`position: fixed; inset: 0`).
 * - Supports a compressed seamless looping video served from Cloudflare R2 via
 *   `NEXT_PUBLIC_BG_VIDEO_URL` (zero Vercel egress cost).
 * - Instant `poster` image renders in < 100ms before video loads.
 * - Automatically disables video on `/admin`, `/driver`, `prefers-reduced-motion`,
 *   and `saveData` connections so operations stay focused and mobile data stays safe.
 */
export default function LiveMaritimeBackdrop() {
  const pathname = usePathname() || '/';
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [allowVideo, setAllowVideo] = useState(false);

  const videoUrl =
    process.env.NEXT_PUBLIC_BG_VIDEO_URL || '/assets/cinematic/vision-voyage-loop.mp4';
  const isWorkRoute = pathname.startsWith('/admin') || pathname.startsWith('/driver');

  useEffect(() => {
    if (!videoUrl || isWorkRoute || typeof window === 'undefined') {
      setAllowVideo(false);
      return;
    }
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const conn = (navigator as any)?.connection;
    const saveData = Boolean(conn?.saveData);
    setAllowVideo(!reducedMotion && !saveData);
  }, [videoUrl, isWorkRoute]);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs || isWorkRoute) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;

    let w = (cvs.width = window.innerWidth);
    let h = (cvs.height = window.innerHeight);

    const onResize = () => {
      if (!cvs) return;
      w = cvs.width = window.innerWidth;
      h = cvs.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    // Subtle floating harbor water glints & atmospheric starlight motes
    const particles = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.2,
      vy: -0.05 - Math.random() * 0.14,
      phase: i * 0.7,
      gold: i % 3 === 0,
    }));

    let raf = 0;
    let lastDraw = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - lastDraw < 38) return;
      lastDraw = now;

      const t = now * 0.001;
      ctx.clearRect(0, 0, w, h);

      // Gentle sweeping harbor lighthouse aura across upper sky
      const beamX = w * (0.5 + Math.sin(t * 0.16) * 0.32);
      const skyGlow = ctx.createRadialGradient(beamX, h * 0.18, 10, beamX, h * 0.22, w * 0.45);
      skyGlow.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
      skyGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.03)');
      skyGlow.addColorStop(1, 'rgba(2, 8, 23, 0)');
      ctx.fillStyle = skyGlow;
      ctx.fillRect(0, 0, w, h);

      // Shimmering water reflection bands in lower 30% of screen
      for (let row = 0; row < 4; row++) {
        const y = h * (0.74 + row * 0.06) + Math.sin(t * 0.85 + row) * 3;
        const waveX = w * (0.35 + Math.cos(t * 0.22 + row * 1.3) * 0.25);
        const band = ctx.createRadialGradient(waveX, y, 4, waveX, y, 160 + row * 40);
        band.addColorStop(
          0,
          row % 2 === 0 ? 'rgba(251, 191, 36, 0.065)' : 'rgba(56, 189, 248, 0.07)'
        );
        band.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = band;
        ctx.fillRect(0, y - 16, w, 32);
      }

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = h + 10;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        const alpha = 0.18 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.6 + p.phase));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(253, 224, 71, ${alpha})`
          : `rgba(125, 211, 252, ${alpha})`;
        ctx.fill();
      }
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [isWorkRoute]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#020816]"
    >
      {/* Instant Photorealistic Poster Fallback with Subtle Camera Drift */}
      <div
        className={`absolute inset-0 bg-cover bg-center animate-harborDrift transition-opacity duration-1000 ${
          videoReady ? 'opacity-0' : 'opacity-[0.44]'
        }`}
        style={{ backgroundImage: "url('/assets/cinematic/hero-maritime-backdrop.jpg')" }}
      />

      {/* Ambient Fixed Background Video (Served from Cloudflare R2 — Zero Egress Cost!) */}
      {allowVideo && videoUrl && (
        <video
          src={videoUrl}
          poster="/assets/cinematic/hero-maritime-backdrop.jpg"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          onCanPlay={() => setVideoReady(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
            videoReady ? 'opacity-[0.48]' : 'opacity-0'
          }`}
        />
      )}

      {/* Deep Glossy Dark-Sapphire Lacquer Gradient Vignette (Subtle Emotional Depth, Zero Distraction!) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 75% 15%, rgba(14, 65, 148, 0.34), transparent 62%), radial-gradient(ellipse 70% 50% at 20% 85%, rgba(8, 45, 108, 0.42), transparent 60%), linear-gradient(180deg, rgba(2, 9, 24, 0.72) 0%, rgba(4, 16, 40, 0.64) 48%, rgba(2, 8, 22, 0.86) 100%)',
        }}
      />

      {/* Ambient Animated Water Shimmer & Maritime Light Particles (paused inside /admin & /driver) */}
      {!isWorkRoute && <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />}
    </div>
  );
}

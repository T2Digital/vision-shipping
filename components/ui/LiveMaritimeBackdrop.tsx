'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Global Living Cinematic Night-Harbor Backdrop mounted behind the entire application.
 * Combines the photorealistic night harbor panorama with slow breathing motion,
 * deep glossy dark-sapphire lacquer vignette, and subtle animated water-glint & radar particles.
 */
export default function LiveMaritimeBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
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
    const particles = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.06 - Math.random() * 0.16,
      phase: i * 0.7,
      gold: i % 3 === 0,
    }));

    let raf = 0;
    let lastDraw = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      // Cap ambient backdrop animation to ~28fps so GPU stays cool for 3D globes & maps
      if (now - lastDraw < 34) return;
      lastDraw = now;

      const t = now * 0.001;
      ctx.clearRect(0, 0, w, h);

      // Gentle sweeping harbor lighthouse aura across upper sky
      const beamX = w * (0.5 + Math.sin(t * 0.18) * 0.32);
      const skyGlow = ctx.createRadialGradient(beamX, h * 0.18, 10, beamX, h * 0.22, w * 0.45);
      skyGlow.addColorStop(0, 'rgba(56, 189, 248, 0.09)');
      skyGlow.addColorStop(0.5, 'rgba(245, 158, 11, 0.035)');
      skyGlow.addColorStop(1, 'rgba(2, 8, 23, 0)');
      ctx.fillStyle = skyGlow;
      ctx.fillRect(0, 0, w, h);

      // Shimmering water reflection bands in lower 32% of screen
      for (let row = 0; row < 5; row++) {
        const y = h * (0.72 + row * 0.055) + Math.sin(t * 0.9 + row) * 3;
        const waveX = w * (0.35 + Math.cos(t * 0.25 + row * 1.3) * 0.25);
        const band = ctx.createRadialGradient(waveX, y, 4, waveX, y, 160 + row * 40);
        band.addColorStop(
          0,
          row % 2 === 0 ? 'rgba(251, 191, 36, 0.075)' : 'rgba(56, 189, 248, 0.08)'
        );
        band.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = band;
        ctx.fillRect(0, y - 16, w, 32);
      }

      // Bioluminescent maritime particles
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) p.y = h + 10;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        const alpha = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.8 + p.phase));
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
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#020816]"
    >
      {/* Living Photorealistic Hero Harbor Image with Subtle Continuous Camera Drift */}
      <div
        className="absolute inset-0 bg-cover bg-center animate-harborDrift opacity-[0.44]"
        style={{ backgroundImage: "url('/assets/cinematic/hero-maritime-backdrop.jpg')" }}
      />

      {/* Deep Glossy Dark-Sapphire Lacquer Gradient Vignette (Rich, Dark & Luminous — Never Washed Out!) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 75% 15%, rgba(14, 65, 148, 0.34), transparent 62%), radial-gradient(ellipse 70% 50% at 20% 85%, rgba(8, 45, 108, 0.42), transparent 60%), linear-gradient(180deg, rgba(2, 9, 24, 0.76) 0%, rgba(4, 16, 40, 0.68) 48%, rgba(2, 8, 22, 0.88) 100%)',
        }}
      />

      {/* Ambient Animated Water Shimmer & Maritime Light Particles */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}

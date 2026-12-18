'use client';

import React from 'react';

export default function VisionShipLogo({ className = 'w-12 h-11' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 72"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-[0_4px_14px_rgba(229,193,88,0.45)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vsGoldMain" x1="6" y1="8" x2="82" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF4B8" />
          <stop offset="38%" stopColor="#F0C75E" />
          <stop offset="72%" stopColor="#C99722" />
          <stop offset="100%" stopColor="#FCE79C" />
        </linearGradient>
        <linearGradient id="vsGoldDeep" x1="12" y1="30" x2="76" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E5C158" />
          <stop offset="55%" stopColor="#9E7312" />
          <stop offset="100%" stopColor="#F7DC88" />
        </linearGradient>
        <linearGradient id="vsCyanAccent" x1="10" y1="54" x2="80" y2="68" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#E5C158" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFF4B8" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      {/* Upper Bridge & Radar Mast */}
      <path
        d="M44 8L47 8L48.5 15H55L53 21H34L36.5 15H42.5L44 8Z"
        fill="url(#vsGoldMain)"
      />
      {/* Stacked Bridge Tiers / Container Superstructure */}
      <path
        d="M27 24H60L57.5 31H23.5L27 24Z"
        fill="url(#vsGoldMain)"
      />
      {/* Bridge Windows Cutout */}
      <path
        d="M31 26.2H37V28.6H31V26.2ZM40 26.2H46V28.6H40V26.2ZM49 26.2H54.5V28.6H49V26.2Z"
        fill="#041024"
      />

      {/* Dynamic Sweeping Ship Bow & Hull Prow */}
      <path
        d="M14 35L75 30L63 49C55.5 52.5 42 54.5 25 53L14 35Z"
        fill="url(#vsGoldMain)"
      />
      {/* Hull Chisel Shadow Line */}
      <path
        d="M17.5 39.5L70 34.5L61.5 47.5C50 50.5 37 51.5 23.5 50.2L17.5 39.5Z"
        fill="#061631"
        fillOpacity="0.45"
      />
      <path
        d="M21 38L68 33.8L65.5 37.2L22.5 40.8L21 38Z"
        fill="#FFF8D6"
      />

      {/* Twin Sweeping Ocean Wave Swooshes */}
      <path
        d="M5 57C21 49.5 41 49.5 64 55.5C72 57.5 79 56.5 84 53.5C78 60.5 68 62.5 55 59.8C37 55.8 19 56.5 5 61.5V57Z"
        fill="url(#vsGoldDeep)"
      />
      <path
        d="M14 64.5C30 59.5 48 60.2 68 64.2C74 65.4 79.5 64.5 83 62.5C77.5 67.8 67.5 69.2 54.5 66.8C39.5 64 25.5 64.2 14 67.5V64.5Z"
        fill="url(#vsCyanAccent)"
      />
    </svg>
  );
}

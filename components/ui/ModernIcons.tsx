'use client';

import React, { useId } from 'react';

interface IconProps {
  className?: string;
}

export function ModernHomeIcon({ className = 'w-5 h-5' }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `mhG1_${uid}`;
  const g2 = `mhG2_${uid}`;
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={g1} x1="4" y1="4" x2="24" y2="24" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE68A" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={g2} x1="6" y1="12" x2="22" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" stopOpacity="0.92" />
          <stop offset="1" stopColor="#1D4ED8" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <path
        d="M14 3.5L24.5 11.8V22.5C24.5 23.6 23.6 24.5 22.5 24.5H5.5C4.4 24.5 3.5 23.6 3.5 22.5V11.8L14 3.5Z"
        fill={`url(#${g2})`}
        stroke={`url(#${g1})`}
        strokeWidth="1.8"
      />
      <rect x="11" y="15.5" width="6" height="9" rx="2" fill={`url(#${g1})`} />
      <circle cx="14" cy="10.5" r="2" fill="#FEF08A" />
    </svg>
  );
}

export function ModernMarketIcon({ className = 'w-5 h-5' }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `mmG1_${uid}`;
  const g2 = `mmG2_${uid}`;
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={g1} x1="4" y1="7" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6EE7B7" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={g2} x1="9" y1="3" x2="19" y2="14" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect
        x="4.5"
        y="9.5"
        width="19"
        height="15"
        rx="4"
        fill={`url(#${g1})`}
        fillOpacity="0.32"
        stroke={`url(#${g1})`}
        strokeWidth="1.8"
      />
      <path
        d="M9.5 11V8C9.5 5.5 11.5 3.5 14 3.5C16.5 3.5 18.5 5.5 18.5 8V11"
        stroke={`url(#${g2})`}
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M14 13.5L15.4 16.3L18.5 16.7L16.2 18.9L16.8 22L14 20.5L11.2 22L11.8 18.9L9.5 16.7L12.6 16.3L14 13.5Z"
        fill={`url(#${g2})`}
      />
    </svg>
  );
}

export function ModernQuoteIcon({ className = 'w-5 h-5' }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `mqG_${uid}`;
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={g1} x1="4" y1="3" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF08A" />
          <stop offset="0.5" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <rect
        x="5"
        y="3.5"
        width="18"
        height="21"
        rx="4"
        fill="#38BDF8"
        fillOpacity="0.2"
        stroke={`url(#${g1})`}
        strokeWidth="1.8"
      />
      <rect x="8" y="6.8" width="12" height="4.4" rx="1.6" fill={`url(#${g1})`} />
      <circle cx="9.8" cy="15" r="1.4" fill="#BAE6FD" />
      <circle cx="14" cy="15" r="1.4" fill="#BAE6FD" />
      <circle cx="18.2" cy="15" r="1.4" fill="#FDE047" />
      <circle cx="9.8" cy="19.5" r="1.4" fill="#BAE6FD" />
      <rect x="12.8" y="18.1" width="6.8" height="2.8" rx="1.4" fill={`url(#${g1})`} />
    </svg>
  );
}

export function ModernRadarTrackIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="10.5" fill="#0EA5E9" fillOpacity="0.18" stroke="#38BDF8" strokeWidth="1.8" />
      <circle cx="14" cy="14" r="6" stroke="#FBBF24" strokeWidth="1.4" strokeDasharray="3 2" />
      <path d="M14 14L21.2 7.2" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
      <circle cx="14" cy="14" r="2.3" fill="#FDE047" />
      <circle cx="19" cy="9.5" r="2" fill="#34D399" />
    </svg>
  );
}

export function ModernPortalCubeIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 3.2L23.5 8.5V19.5L14 24.8L4.5 19.5V8.5L14 3.2Z"
        fill="#38BDF8"
        fillOpacity="0.22"
        stroke="#7DD3FC"
        strokeWidth="1.7"
      />
      <path d="M4.8 8.8L14 14L23.2 8.8" stroke="#FBBF24" strokeWidth="1.8" />
      <path d="M14 14V24.5" stroke="#FBBF24" strokeWidth="1.8" />
      <path d="M9.5 6.1L18.6 11.3" stroke="#FDE68A" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function ModernErpShieldIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 3L23 6.8V13.6C23 19.3 19.1 23.6 14 25.2C8.9 23.6 5 19.3 5 13.6V6.8L14 3Z"
        fill="#F59E0B"
        fillOpacity="0.24"
        stroke="#FBBF24"
        strokeWidth="1.9"
      />
      <path
        d="M10.2 14.2L12.8 16.8L18.2 11.2"
        stroke="#34D399"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ModernSpeedBoltIcon({ className = 'w-6 h-6' }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `msbG_${uid}`;
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={g1} x1="8" y1="3" x2="24" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FEF9C3" />
          <stop offset="0.45" stopColor="#FBBF24" />
          <stop offset="1" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="16" cy="16" r="13" fill="#F59E0B" fillOpacity="0.16" />
      <path
        d="M17.8 4.5L8.5 17.2H15.4L14.2 27.5L23.5 14.8H16.6L17.8 4.5Z"
        fill={`url(#${g1})`}
        stroke="#FEF08A"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ModernCustomsShieldIcon({ className = 'w-6 h-6' }: IconProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `mcsG_${uid}`;
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={g1} x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6EE7B7" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
      </defs>
      <path
        d="M16 3.8L26 8V15.6C26 21.8 21.7 26.7 16 28.5C10.3 26.7 6 21.8 6 15.6V8L16 3.8Z"
        fill={`url(#${g1})`}
        fillOpacity="0.26"
        stroke={`url(#${g1})`}
        strokeWidth="2"
      />
      <path
        d="M11.6 16.2L14.6 19.2L20.8 12.8"
        stroke="#A7F3D0"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ModernIsoCube3DIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 4L27 10.2V21.8L16 28L5 21.8V10.2L16 4Z"
        fill="#0EA5E9"
        fillOpacity="0.24"
        stroke="#38BDF8"
        strokeWidth="1.9"
      />
      <path d="M16 4L27 10.2L16 16.4L5 10.2L16 4Z" fill="#7DD3FC" fillOpacity="0.34" />
      <path d="M5 10.2L16 16.4L27 10.2" stroke="#BAE6FD" strokeWidth="1.7" />
      <path d="M16 16.4V28" stroke="#FBBF24" strokeWidth="2" />
    </svg>
  );
}

export function ModernConcierge24Icon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M7 17V15C7 10 11 6 16 6C21 6 25 10 25 15V17" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="5" y="15.5" width="4.5" height="7.5" rx="2.2" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
      <rect x="22.5" y="15.5" width="4.5" height="7.5" rx="2.2" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
      <path d="M24.5 23C24.5 25.2 22.4 26.8 19.2 26.8H16.5" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="26.8" r="1.8" fill="#38BDF8" />
    </svg>
  );
}

export function ModernGantryCraneIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path d="M4 24H24" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
      <path d="M7 24L9.5 6H13.5L16 24" stroke="#38BDF8" strokeWidth="1.8" />
      <path d="M5 8.5H24.5L21 5.5H8" stroke="#FBBF24" strokeWidth="2" strokeLinejoin="round" />
      <path d="M19.5 8.5V15.5" stroke="#E2E8F0" strokeWidth="1.6" />
      <rect x="16" y="15.5" width="7" height="4.8" rx="1" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.1" />
    </svg>
  );
}

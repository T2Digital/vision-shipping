'use client';

import React from 'react';

export type FlagCode = 'EG' | 'SA' | 'AE' | 'CN';

export default function CountryFlag({
  code,
  className = 'w-4 h-3',
}: {
  code: FlagCode;
  className?: string;
}) {
  const sizedClass = /\bw-\d|\bh-\d/.test(className) ? className : `w-4 h-3 ${className}`;
  if (code === 'EG') {
    return (
      <svg
        width="16"
        height="12"
        viewBox="0 0 24 16"
        aria-hidden="true"
        className={`inline-block shrink-0 rounded-[3px] shadow-sm ring-1 ring-white/20 ${sizedClass}`}
      >
        <rect width="24" height="5.34" y="0" fill="#CE1126" />
        <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.34" y="10.66" fill="#000000" />
        <circle cx="12" cy="8" r="1.45" fill="#C09300" />
      </svg>
    );
  }

  if (code === 'SA') {
    return (
      <svg
        width="16"
        height="12"
        viewBox="0 0 24 16"
        aria-hidden="true"
        className={`inline-block shrink-0 rounded-[3px] shadow-sm ring-1 ring-white/20 ${sizedClass}`}
      >
        <rect width="24" height="16" fill="#006C35" />
        <rect x="5" y="5.5" width="14" height="1.8" rx="0.9" fill="#FFFFFF" opacity="0.92" />
        <rect x="6.5" y="10" width="11" height="1.3" rx="0.65" fill="#FFFFFF" />
      </svg>
    );
  }

  if (code === 'AE') {
    return (
      <svg
        width="16"
        height="12"
        viewBox="0 0 24 16"
        aria-hidden="true"
        className={`inline-block shrink-0 rounded-[3px] shadow-sm ring-1 ring-white/20 ${sizedClass}`}
      >
        <rect width="24" height="5.34" x="6" y="0" fill="#00732F" />
        <rect width="24" height="5.34" x="6" y="5.33" fill="#FFFFFF" />
        <rect width="24" height="5.34" x="6" y="10.66" fill="#000000" />
        <rect width="6.5" height="16" x="0" y="0" fill="#FF0000" />
      </svg>
    );
  }

  // CN (China)
  return (
    <svg
      width="16"
      height="12"
      viewBox="0 0 24 16"
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-[3px] shadow-sm ring-1 ring-white/20 ${sizedClass}`}
    >
      <rect width="24" height="16" fill="#DE2910" />
      <polygon
        points="5,2.2 5.7,4.3 7.9,4.3 6.1,5.6 6.8,7.7 5,6.4 3.2,7.7 3.9,5.6 2.1,4.3 4.3,4.3"
        fill="#FFDE00"
      />
      <circle cx="9.6" cy="2.4" r="0.65" fill="#FFDE00" />
      <circle cx="10.8" cy="4.1" r="0.65" fill="#FFDE00" />
      <circle cx="10.7" cy="6.1" r="0.65" fill="#FFDE00" />
      <circle cx="9.4" cy="7.6" r="0.65" fill="#FFDE00" />
    </svg>
  );
}

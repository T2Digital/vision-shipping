export type DeviceQualityTier = 'low' | 'mid' | 'high';

export function detectDeviceQualityTier(): DeviceQualityTier {
  if (typeof window === 'undefined') return 'mid';

  const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return 'low';

  const isNarrow = window.innerWidth < 768;
  const mem = (navigator as any).deviceMemory as number | undefined;
  const cores = navigator.hardwareConcurrency || 4;

  if ((mem && mem <= 2) || cores <= 2) return 'low';
  if (isNarrow || (mem && mem <= 4) || cores <= 4) return 'mid';
  return 'high';
}

export function getTierRenderSettings(tier: DeviceQualityTier) {
  switch (tier) {
    case 'low':
      return { maxPixelRatio: 1.0, waterSegX: 32, waterSegZ: 40, antialias: false };
    case 'mid':
      return { maxPixelRatio: 1.35, waterSegX: 56, waterSegZ: 64, antialias: false };
    default:
      return { maxPixelRatio: 1.75, waterSegX: 120, waterSegZ: 140, antialias: true };
  }
}

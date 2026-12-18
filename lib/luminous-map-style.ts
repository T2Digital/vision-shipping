export const LIVE_SATELLITE_MAP_STYLE: any = {
  version: 8,
  sources: {
    'esri-world-imagery': {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
    },
    'esri-world-places': {
      type: 'raster',
      tiles: [
        'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 18,
    },
  },
  layers: [
    {
      id: 'esri-satellite-base',
      type: 'raster',
      source: 'esri-world-imagery',
      paint: {
        'raster-saturation': 0.22,
        'raster-contrast': 0.16,
        'raster-brightness-min': 0.02,
      },
    },
    {
      id: 'esri-hybrid-labels',
      type: 'raster',
      source: 'esri-world-places',
      paint: {
        'raster-opacity': 0.94,
      },
    },
  ],
};

export function applySatelliteGlobeAtmosphere(map: any) {
  try {
    map.setProjection?.({ type: 'globe' });
  } catch {}

  try {
    map.setSky?.({
      'sky-color': '#020817',
      'horizon-color': '#38BDF8',
      'fog-color': '#04122D',
      'sky-horizon-blend': 0.65,
      'atmosphere-blend': 0.88,
    });
  } catch {}
}

/**
 * Creates a hyper-detailed top-down 3D isometric Container Ship DOM marker
 * with foamy bow V-wake, multi-colored deck container bays, white bridge wings,
 * rotating radar pulse, and compass heading rotation (`innerShipEl.style.transform`).
 */
export function createRealisticShipMarkerDOM(onClick?: () => void): {
  root: HTMLButtonElement;
  rotator: HTMLDivElement;
} {
  // CRITICAL: Do NOT set `position` inline on `root` because MapLibre's `.maplibregl-marker` requires `position: absolute; top: 0; left: 0;`!
  const root = document.createElement('button');
  root.type = 'button';
  root.setAttribute('aria-label', 'VISION Container Vessel');
  if (onClick) {
    root.onclick = (e) => {
      e.stopPropagation();
      onClick();
    };
  }
  root.style.cssText = `
    width: 64px;
    height: 64px;
    background: transparent;
    border: none;
    padding: 0;
    cursor: pointer;
    filter: drop-shadow(0 8px 16px rgba(2, 8, 23, 0.88));
  `;

  const innerWrap = document.createElement('div');
  innerWrap.style.cssText = `
    position: relative;
    width: 64px;
    height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
  `;
  root.appendChild(innerWrap);

  // Pulsing Sonar Halo Ring under the Ship
  const pulse = document.createElement('div');
  pulse.style.cssText = `
    position: absolute;
    width: 50px;
    height: 50px;
    border-radius: 9999px;
    background: radial-gradient(circle, rgba(56,189,248,0.48) 0%, rgba(251,191,36,0.24) 55%, transparent 75%);
    border: 1.5px solid rgba(125, 211, 252, 0.78);
    box-shadow: 0 0 24px rgba(56, 189, 248, 0.8);
    pointer-events: none;
  `;
  innerWrap.appendChild(pulse);

  const rotator = document.createElement('div');
  rotator.style.cssText = `
    width: 56px;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 180ms linear;
    will-change: transform;
  `;

  // Detailed Top-Down Mega Container Ship SVG (Bow pointing UP 0° North)
  rotator.innerHTML = `
    <svg viewBox="0 0 64 64" width="54" height="54" fill="none" xmlns="http://www.w3.org/2000/svg">
      <!-- White Foamy Kelvin Bow V-Wake & Stern Wash -->
      <path d="M32 4 L15 48 C22 44 27 56 32 62 C37 56 42 44 49 48 L32 4Z" fill="url(#wakeGrad)" opacity="0.72"/>
      <!-- Crimson Bulbous Prow Tip -->
      <ellipse cx="32" cy="8.5" rx="2.6" ry="3.8" fill="#DC2626"/>
      <!-- Sculpted Dark-Sapphire Steel Hull with Gold Gunwale Rim -->
      <path d="M32 9 C37.5 14 40 21 40 31 L39.2 51 C39 53.5 36 55 32 55 C28 55 25 53.5 24.8 51 L24 31 C24 21 26.5 14 32 9Z" fill="#061A3E" stroke="#FBBF24" stroke-width="1.6"/>
      <!-- Forecastle White Bow Deck -->
      <path d="M32 10.8 C35.6 14.5 37.4 18.2 37.8 21.5 H26.2 C26.6 18.2 28.4 14.5 32 10.8Z" fill="#E2E8F0"/>
      <!-- Bay 1 Containers (Gold / Cyan / Blue) -->
      <rect x="26.2" y="23" width="3.6" height="5.5" rx="0.8" fill="#F59E0B"/>
      <rect x="30.2" y="23" width="3.6" height="5.5" rx="0.8" fill="#0EA5E9"/>
      <rect x="34.2" y="23" width="3.6" height="5.5" rx="0.8" fill="#FBBF24"/>
      <!-- Bay 2 Containers -->
      <rect x="26.2" y="29.4" width="3.6" height="5.5" rx="0.8" fill="#10B981"/>
      <rect x="30.2" y="29.4" width="3.6" height="5.5" rx="0.8" fill="#F59E0B"/>
      <rect x="34.2" y="29.4" width="3.6" height="5.5" rx="0.8" fill="#2563EB"/>
      <!-- Bay 3 Containers -->
      <rect x="26.2" y="35.8" width="3.6" height="5.5" rx="0.8" fill="#0284C7"/>
      <rect x="30.2" y="35.8" width="3.6" height="5.5" rx="0.8" fill="#FDE047"/>
      <rect x="34.2" y="35.8" width="3.6" height="5.5" rx="0.8" fill="#10B981"/>
      <!-- White Navigation Bridge Superstructure & Extended Bridge Wings -->
      <rect x="22.4" y="42.2" width="19.2" height="3.6" rx="1.2" fill="#F8FAFC" stroke="#38BDF8" stroke-width="0.9"/>
      <rect x="25.5" y="42.8" width="13" height="1.3" rx="0.5" fill="#0284C7"/>
      <!-- Aft Funnel Stack & Bay 4 -->
      <rect x="29.2" y="46.5" width="5.6" height="3.8" rx="1" fill="#F59E0B" stroke="#041028" stroke-width="0.8"/>
      <rect x="26.4" y="50.8" width="11.2" height="2.6" rx="0.8" fill="#38BDF8"/>
      <defs>
        <linearGradient id="wakeGrad" x1="32" y1="6" x2="32" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
          <stop offset="50%" stop-color="#7DD3FC" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
        </linearGradient>
      </defs>
    </svg>
  `;

  innerWrap.appendChild(rotator);
  return { root, rotator };
}

/**
 * Creates a sleek glossy dark-sapphire glassmorphism Port Chip for satellite maps.
 */
export function createGlossyPortChipDOM(
  label: string,
  accent: 'cyan' | 'gold' | 'emerald' = 'gold',
  onClick?: () => void
): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  if (onClick) {
    btn.onclick = (e) => {
      e.stopPropagation();
      onClick();
    };
  }
  const borderCol =
    accent === 'cyan'
      ? 'rgba(56, 189, 248, 0.85)'
      : accent === 'emerald'
      ? 'rgba(52, 211, 153, 0.85)'
      : 'rgba(251, 191, 36, 0.9)';
  const dotCol =
    accent === 'cyan' ? '#38BDF8' : accent === 'emerald' ? '#34D399' : '#FBBF24';

  btn.style.cssText = `
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 11px;
    border-radius: 9999px;
    background: linear-gradient(145deg, rgba(4, 15, 38, 0.92), rgba(8, 28, 68, 0.88));
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1.5px solid ${borderCol};
    color: #F8FAFC;
    font-family: 'Cairo', 'Plus Jakarta Sans', sans-serif;
    font-weight: 800;
    font-size: 11px;
    box-shadow: 0 10px 24px rgba(2, 8, 23, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.35);
    white-space: nowrap;
    cursor: pointer;
    transition: transform 0.2s ease;
  `;

  const dot = document.createElement('span');
  dot.style.cssText = `
    width: 7px;
    height: 7px;
    border-radius: 9999px;
    background: ${dotCol};
    box-shadow: 0 0 10px ${dotCol};
    flex-shrink: 0;
  `;
  const txt = document.createElement('span');
  txt.textContent = label;

  btn.appendChild(dot);
  btn.appendChild(txt);
  return btn;
}

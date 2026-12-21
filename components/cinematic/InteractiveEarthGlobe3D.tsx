'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  Compass,
  Globe2,
  Maximize2,
  Minimize2,
  Navigation,
  Pause,
  Play,
  Satellite,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';
import {
  LIVE_SATELLITE_MAP_STYLE,
  applySatelliteGlobeAtmosphere,
  createGlossyPortChipDOM,
  createRealisticShipMarkerDOM,
} from '@/lib/luminous-map-style';

export type ChinaHubId = 'NINGBO' | 'GUANGZHOU' | 'SHENZHEN';
export type DestCountryId = 'EG' | 'SA' | 'AE';

interface InteractiveEarthGlobe3DProps {
  activeWorld: 'FREIGHT' | 'MARKET';
  selectedCountry: DestCountryId;
  onSelectCountry?: (code: DestCountryId) => void;
  externalStage?: number;
  externalProgress?: number; // 0..1 smooth vessel sailing progress along real ocean route
  embedded?: boolean;
  fillParent?: boolean;
}

const CHINA_ORIGINS: Record<
  ChinaHubId,
  { lat: number; lng: number; ar: string; en: string; zh: string; portZoom: number }
> = {
  NINGBO: {
    lat: 29.938,
    lng: 121.844,
    ar: 'إيوو / نينغبو',
    en: 'Yiwu / Ningbo',
    zh: '义乌 / 宁波港',
    portZoom: 14.2,
  },
  GUANGZHOU: {
    lat: 22.668,
    lng: 113.665,
    ar: 'كوانزو نانشا',
    en: 'Guangzhou Nansha',
    zh: '广州南沙港',
    portZoom: 13.8,
  },
  SHENZHEN: {
    lat: 22.573,
    lng: 114.276,
    ar: 'شينزن يانتيان',
    en: 'Shenzhen Yantian',
    zh: '深圳盐田港',
    portZoom: 14.3,
  },
};

const DEST_VOYAGES: Record<
  DestCountryId,
  {
    nameAr: string;
    nameEn: string;
    portAr: string;
    portEn: string;
    transitAr: string;
    transitEn: string;
    lat: number;
    lng: number;
    portZoom: number;
    totalNM: number;
    seaWaypoints: Array<[number, number]>; // [lng, lat]
  }
> = {
  EG: {
    nameAr: 'مصر',
    nameEn: 'Egypt',
    portAr: 'السخنة / السويس / الإسكندرية',
    portEn: 'Sokhna / Suez / Alexandria',
    transitAr: '16–20 يوم بحري',
    transitEn: '16–20 Days',
    lat: 31.186,
    lng: 29.874,
    portZoom: 13.8,
    totalNM: 6180,
    seaWaypoints: [
      [122.3, 28.4],
      [119.8, 23.5],
      [114.2, 15.6],
      [106.8, 4.2],
      [103.85, 1.22], // Singapore / Malacca
      [98.2, 5.4],
      [88.0, 6.2],
      [80.2, 5.75], // Sri Lanka
      [66.0, 9.6],
      [51.4, 12.2],
      [43.33, 12.62], // Bab el-Mandeb
      [39.6, 18.8],
      [36.2, 24.5],
      [33.75, 27.9],
      [32.36, 29.66], // Ain Sokhna
      [32.55, 29.97], // Suez Canal
      [32.31, 31.26], // Port Said
      [29.874, 31.186], // Alexandria Port
    ],
  },
  SA: {
    nameAr: 'السعودية',
    nameEn: 'Saudi Arabia',
    portAr: 'ميناء جدة الإسلامي',
    portEn: 'Jeddah Islamic Port',
    transitAr: '14–18 يوم بحري',
    transitEn: '14–18 Days',
    lat: 21.467,
    lng: 39.156,
    portZoom: 13.9,
    totalNM: 5540,
    seaWaypoints: [
      [122.3, 28.4],
      [119.8, 23.5],
      [114.2, 15.6],
      [106.8, 4.2],
      [103.85, 1.22],
      [98.2, 5.4],
      [88.0, 6.2],
      [80.2, 5.75],
      [66.0, 9.6],
      [51.4, 12.2],
      [43.33, 12.62],
      [40.8, 16.8],
      [39.156, 21.467], // Jeddah Islamic Port
    ],
  },
  AE: {
    nameAr: 'الإمارات',
    nameEn: 'UAE',
    portAr: 'ميناء جبل علي - دبي',
    portEn: 'Jebel Ali Port, Dubai',
    transitAr: '12–15 يوم بحري',
    transitEn: '12–15 Days',
    lat: 24.996,
    lng: 55.058,
    portZoom: 13.7,
    totalNM: 4720,
    seaWaypoints: [
      [122.3, 28.4],
      [119.8, 23.5],
      [114.2, 15.6],
      [106.8, 4.2],
      [103.85, 1.22],
      [98.2, 5.4],
      [88.0, 6.2],
      [80.2, 5.75],
      [69.5, 12.8],
      [61.2, 20.8],
      [58.6, 24.4],
      [56.38, 26.48], // Strait of Hormuz
      [55.058, 24.996], // Jebel Ali Port
    ],
  },
};

function sampleRoute(
  coords: Array<[number, number]>,
  tRaw: number
): {
  lng: number;
  lat: number;
  bearingDeg: number;
  wakeCoords: Array<[number, number]>;
} {
  const t = Math.max(0, Math.min(1, tRaw));
  if (coords.length < 2) {
    return { lng: coords[0]?.[0] || 0, lat: coords[0]?.[1] || 0, bearingDeg: 0, wakeCoords: coords };
  }
  const segs: number[] = [];
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const len = Math.hypot(coords[i + 1][0] - coords[i][0], coords[i + 1][1] - coords[i][1]);
    segs.push(len);
    total += len;
  }
  const target = t * total;
  let acc = 0;
  const wake: Array<[number, number]> = [coords[0]];

  for (let i = 0; i < segs.length; i++) {
    const sLen = segs[i] || 0.0001;
    if (acc + sLen >= target || i === segs.length - 1) {
      const u = Math.max(0, Math.min(1, (target - acc) / sLen));
      const lng = coords[i][0] + (coords[i + 1][0] - coords[i][0]) * u;
      const lat = coords[i][1] + (coords[i + 1][1] - coords[i][1]) * u;
      wake.push([lng, lat]);

      const dLng = ((coords[i + 1][0] - coords[i][0]) * Math.PI) / 180;
      const lat1 = (coords[i][1] * Math.PI) / 180;
      const lat2 = (coords[i + 1][1] * Math.PI) / 180;
      const y = Math.sin(dLng) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
      const brng = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
      return { lng, lat, bearingDeg: brng, wakeCoords: wake };
    }
    acc += sLen;
    wake.push(coords[i + 1]);
  }
  const last = coords[coords.length - 1];
  return { lng: last[0], lat: last[1], bearingDeg: 270, wakeCoords: coords };
}

export default function InteractiveEarthGlobe3D({
  activeWorld,
  selectedCountry,
  onSelectCountry,
  externalStage,
  externalProgress,
  embedded = false,
  fillParent = false,
}: InteractiveEarthGlobe3DProps) {
  const { tx, lang } = useTranslation();
  const mapElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const shipMarkerRef = useRef<maplibregl.Marker | null>(null);
  const shipRotatorRef = useRef<HTMLDivElement | null>(null);
  const origChipMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destChipMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [selectedOrigin, setSelectedOrigin] = useState<ChinaHubId>('NINGBO');
  const [sailing, setSailing] = useState(false);
  const [voyageProgress, setVoyageProgress] = useState(0.38);
  const [viewCamera, setViewCamera] = useState<'GLOBE' | 'CHINA_SAT' | 'DEST_SAT'>('GLOBE');
  const [expandedInHero, setExpandedInHero] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const progressRef = useRef(0.38);

  const fullPolyline = useMemo<Array<[number, number]>>(() => {
    const orig = CHINA_ORIGINS[selectedOrigin];
    const dest = DEST_VOYAGES[selectedCountry];
    const wp = selectedOrigin === 'NINGBO' ? dest.seaWaypoints : dest.seaWaypoints.slice(2);
    return [[orig.lng, orig.lat], ...wp];
  }, [selectedOrigin, selectedCountry]);

  const shipState = useMemo(
    () => sampleRoute(fullPolyline, voyageProgress),
    [fullPolyline, voyageProgress]
  );

  // Initialize Live Satellite 3D Spherical Globe directly inside the Hero (with graceful WebGL fallback!)
  useEffect(() => {
    const el = mapElRef.current;
    if (!el) return;

    // Pre-check WebGL support so low-end mobiles / restricted browsers never render a blank white box
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        setWebglUnavailable(true);
        return;
      }
    } catch {
      setWebglUnavailable(true);
      return;
    }

    let map: maplibregl.Map;
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 520;
    try {
      map = new maplibregl.Map({
        container: el,
        style: LIVE_SATELLITE_MAP_STYLE,
        center: [75.5, 22.0],
        zoom: isNarrow ? 1.28 : 1.66,
        pitch: 20,
        bearing: 0,
        attributionControl: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    mapRef.current = map;

    map.on('style.load', () => {
      applySatelliteGlobeAtmosphere(map);

      // Planned Full Maritime Corridor (Glowing Cyan Dashed)
      map.addSource('hero-route-full', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: fullPolyline },
        },
      });

      map.addLayer({
        id: 'hero-route-full-dashed',
        type: 'line',
        source: 'hero-route-full',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#38BDF8',
          'line-width': 2.6,
          'line-dasharray': [2, 2],
          'line-opacity': 0.8,
        },
      });

      // Completed Wake Trail behind the Sailing Container Vessel (Luminous Gold + Electric Glow)
      map.addSource('hero-route-wake', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: shipState.wakeCoords },
        },
      });

      map.addLayer({
        id: 'hero-route-wake-glow',
        type: 'line',
        source: 'hero-route-wake',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': activeWorld === 'MARKET' ? '#10B981' : '#38BDF8',
          'line-width': 10,
          'line-opacity': 0.45,
          'line-blur': 4,
        },
      });

      map.addLayer({
        id: 'hero-route-wake-core',
        type: 'line',
        source: 'hero-route-wake',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': activeWorld === 'MARKET' ? '#34D399' : '#FBBF24',
          'line-width': 4,
          'line-opacity': 1,
        },
      });
    });

    // Mount Hyper-Detailed Top-Down 3D Container Ship Marker
    const { root: shipDom, rotator } = createRealisticShipMarkerDOM(() => {
      map.flyTo({
        center: [shipState.lng, shipState.lat],
        zoom: Math.max(map.getZoom(), 6.5),
        pitch: 52,
        duration: 1200,
      });
    });
    shipRotatorRef.current = rotator;
    shipMarkerRef.current = new maplibregl.Marker({ element: shipDom })
      .setLngLat([shipState.lng, shipState.lat])
      .addTo(map);

    return () => {
      shipMarkerRef.current?.remove();
      origChipMarkerRef.current?.remove();
      destChipMarkerRef.current?.remove();
      try {
        map.remove();
      } catch {}
      mapRef.current = null;
    };
  }, []);

  // Resize MapLibre smoothly when toggling expanded hero view
  useEffect(() => {
    const timer = setTimeout(() => {
      mapRef.current?.resize();
    }, 320);
    return () => clearTimeout(timer);
  }, [expandedInHero]);

  // Update Glossy Port Chips & Route GeoJSON whenever Origin China Port or Destination Country changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const orig = CHINA_ORIGINS[selectedOrigin];
    const dest = DEST_VOYAGES[selectedCountry];

    origChipMarkerRef.current?.remove();
    const origEl = createGlossyPortChipDOM(
      lang === 'ar' ? `ميناء ${orig.ar}` : orig.en,
      'cyan',
      () => flySatelliteToChinaPort()
    );
    origChipMarkerRef.current = new maplibregl.Marker({
      element: origEl,
      anchor: 'bottom-right',
      offset: [6, -6],
    })
      .setLngLat([orig.lng, orig.lat])
      .addTo(map);

    destChipMarkerRef.current?.remove();
    const shortDestAr =
      selectedCountry === 'EG' ? 'السخنة • الإسكندرية' : dest.portAr;
    const shortDestEn =
      selectedCountry === 'EG' ? 'Sokhna • Alexandria' : dest.portEn;
    const destEl = createGlossyPortChipDOM(
      lang === 'ar' ? `⚓ ${shortDestAr}` : `⚓ ${shortDestEn}`,
      'gold',
      () => flySatelliteToDestPort()
    );
    destChipMarkerRef.current = new maplibregl.Marker({
      element: destEl,
      anchor: 'bottom-left',
      offset: [-6, -6],
    })
      .setLngLat([dest.lng, dest.lat])
      .addTo(map);

    const fullSrc = map.getSource('hero-route-full') as maplibregl.GeoJSONSource | undefined;
    fullSrc?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: fullPolyline },
    });
  }, [selectedOrigin, selectedCountry, lang, fullPolyline]);

  // Sync Vessel Position, Heading Rotation & Golden Wake Line across the Live Satellite Ocean!
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    shipMarkerRef.current?.setLngLat([shipState.lng, shipState.lat]);
    if (shipRotatorRef.current) {
      shipRotatorRef.current.style.transform = `rotate(${shipState.bearingDeg}deg)`;
    }

    const wakeSrc = map.getSource('hero-route-wake') as maplibregl.GeoJSONSource | undefined;
    if (wakeSrc && shipState.wakeCoords.length >= 2) {
      wakeSrc.setData({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: shipState.wakeCoords },
      });
    }
  }, [shipState]);

  // Continuous "Sail Vessel to Egypt / Saudi / UAE" Engine directly on the Hero 3D Satellite Globe!
  useEffect(() => {
    if (!sailing) return;
    let raf = 0;
    let last = performance.now();

    if (progressRef.current >= 0.98 || progressRef.current === 0.38) {
      progressRef.current = 0;
      setVoyageProgress(0);
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const next = Math.min(1, progressRef.current + dt * 0.078); // ~12.8s full live satellite voyage!
      progressRef.current = next;
      setVoyageProgress(next);

      const pt = sampleRoute(fullPolyline, next);
      const map = mapRef.current;
      if (map) {
        // Zoom close to China port at departure, track across satellite ocean, and zoom right into Egypt/Saudi/UAE satellite docks on arrival!
        const z =
          next < 0.1
            ? 6.8 - next * 32
            : next > 0.86
            ? 3.6 + ((next - 0.86) / 0.14) * 9.6
            : 3.55;
        try {
          map.easeTo({
            center: [pt.lng, pt.lat],
            zoom: z,
            pitch: next > 0.86 ? 56 : 40,
            bearing: next > 0.86 ? -14 : 0,
            duration: 240,
            easing: (t) => t,
          });
        } catch {}
      }

      if (next >= 1) {
        setSailing(false);
        setViewCamera('DEST_SAT');
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [sailing, fullPolyline]);

  const flySatelliteToChinaPort = (hubOverride?: ChinaHubId) => {
    setSailing(false);
    const targetId = hubOverride || selectedOrigin;
    const orig = CHINA_ORIGINS[targetId];
    setViewCamera('CHINA_SAT');
    progressRef.current = 0.02;
    setVoyageProgress(0.02);
    mapRef.current?.flyTo({
      center: [orig.lng, orig.lat],
      zoom: orig.portZoom,
      pitch: 56,
      bearing: 18,
      duration: 1650,
    });
  };

  const flySatelliteToDestPort = (countryOverride?: DestCountryId) => {
    setSailing(false);
    const targetC = countryOverride || selectedCountry;
    const dest = DEST_VOYAGES[targetC];
    setViewCamera('DEST_SAT');
    progressRef.current = 1.0;
    setVoyageProgress(1.0);
    mapRef.current?.flyTo({
      center: [dest.lng, dest.lat],
      zoom: dest.portZoom,
      pitch: 56,
      bearing: -16,
      duration: 1650,
    });
  };

  const resetTo3DGlobeCorridor = () => {
    setSailing(false);
    setViewCamera('GLOBE');
    progressRef.current = 0.38;
    setVoyageProgress(0.38);
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 520;
    mapRef.current?.flyTo({
      center: [75.5, 22.0],
      zoom: isNarrow ? 1.28 : 1.66,
      pitch: 20,
      bearing: 0,
      duration: 1450,
    });
  };

  // Sync live satellite camera automatically when driven by the Unified Hero 5-Stage Voyage!
  // Uses discrete smooth flyTo between stages + top padding so port pins & globe stay clear below the overlaid Hero card!
  useEffect(() => {
    if (!externalStage || !mapRef.current) return;
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 640;
    const topPad = isNarrow ? 190 : 155;
    if (externalStage === 1 || externalStage === 2) {
      setSailing(false);
      const orig = CHINA_ORIGINS[selectedOrigin];
      setViewCamera('CHINA_SAT');
      mapRef.current.flyTo({
        center: [orig.lng, orig.lat],
        zoom: isNarrow ? 11.4 : 12.4,
        pitch: 46,
        bearing: 14,
        padding: { top: topPad, bottom: 80, left: 0, right: 0 },
        duration: 1200,
      });
    } else if (externalStage === 3) {
      setSailing(false);
      setViewCamera('GLOBE');
      mapRef.current.flyTo({
        center: [75.0, 21.5],
        zoom: isNarrow ? 1.24 : 1.72,
        pitch: 20,
        bearing: 0,
        padding: { top: topPad, bottom: 85, left: 0, right: 0 },
        duration: 1350,
      });
    } else if (externalStage === 4 || externalStage === 5) {
      setSailing(false);
      const dest = DEST_VOYAGES[selectedCountry];
      setViewCamera('DEST_SAT');
      mapRef.current.flyTo({
        center: [dest.lng, dest.lat],
        zoom: isNarrow ? 11.4 : 12.4,
        pitch: 48,
        bearing: -14,
        padding: { top: topPad, bottom: 80, left: 0, right: 0 },
        duration: 1350,
      });
    }
  }, [externalStage, selectedCountry, selectedOrigin]);

  // Continuously sail the ship & draw its glowing wake when driven by UnifiedHeroStage timeline!
  useEffect(() => {
    if (typeof externalProgress !== 'number') return;
    const clamped = Math.max(0, Math.min(1, externalProgress));
    progressRef.current = clamped;
    setVoyageProgress(clamped);
  }, [externalProgress]);

  const origMeta = CHINA_ORIGINS[selectedOrigin];
  const destMeta = DEST_VOYAGES[selectedCountry];

  return (
    <div className={`relative w-full ${fillParent ? 'h-full' : 'flex flex-col items-center space-y-2.5'} select-none`}>
      {/* Top Bar: hidden when embedded inside UnifiedHeroStage to eliminate duplicate controls! */}
      {!embedded && (
      <div className="relative z-20 w-full flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => setSailing((s) => !s)}
          className={`px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 shadow-xl ${
            sailing
              ? 'bg-rose-500 text-white animate-pulse'
              : 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 shadow-[0_0_24px_rgba(245,158,11,0.65)] hover:scale-105'
          }`}
        >
          {sailing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          <span>
            {sailing
              ? tx('إيقاف الإبحار الحي', 'Pause Sailing')
              : tx(
                  `أبحر بالسفينة إلى ${destMeta.nameAr}`,
                  `Sail Vessel to ${destMeta.nameEn}`
                )}
          </span>
        </button>

        {/* Direct Live Satellite Zoom Buttons (Compact & Desktop-first — mobile stays clean & calm!) */}
        <div className="hidden sm:flex rim-lit-capsule p-1 rounded-full items-center gap-1 text-[10px] sm:text-[11px]">
          <button
            type="button"
            onClick={resetTo3DGlobeCorridor}
            className={`px-2.5 py-1 rounded-full font-bold transition flex items-center gap-1 ${
              viewCamera === 'GLOBE'
                ? 'bg-sky-400 text-navy-950 font-black'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            <Globe2 className="w-3 h-3" />
            <span>{tx('الكرة 3D', '3D Globe')}</span>
          </button>

          <button
            type="button"
            onClick={() => flySatelliteToChinaPort()}
            className={`px-2.5 py-1 rounded-full font-bold transition flex items-center gap-1 ${
              viewCamera === 'CHINA_SAT'
                ? 'bg-sky-400 text-navy-950 font-black'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            <Satellite className="w-3 h-3 text-gold-300" />
            <span>{tx('زووم ميناء الصين', 'China Port Sat')}</span>
          </button>

          <button
            type="button"
            onClick={() => flySatelliteToDestPort()}
            className={`px-2.5 py-1 rounded-full font-bold transition flex items-center gap-1 ${
              viewCamera === 'DEST_SAT'
                ? 'bg-gold-400 text-navy-950 font-black'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            <Satellite className="w-3 h-3 text-sky-300" />
            <span>{tx(`زووم ميناء ${destMeta.nameAr}`, `${destMeta.nameEn} Port`)}</span>
          </button>
        </div>
      </div>
      )}

      {/* Main Hero 3D Spherical Live Satellite Globe Viewport */}
      <div
        className={`relative w-full transition-all duration-300 overflow-hidden bg-[radial-gradient(ellipse_at_center,_#0c336b_0%,_#061a3f_48%,_#030f26_100%)] ${
          fillParent
            ? 'h-full'
            : `rounded-[26px] sm:rounded-[30px] border border-sky-400/35 shadow-[0_24px_65px_rgba(1,6,18,0.88),inset_0_1px_1px_rgba(255,255,255,0.28)] ${
                embedded
                  ? 'h-[430px] sm:h-[470px]'
                  : expandedInHero
                  ? 'h-[470px] sm:h-[540px]'
                  : 'h-[340px] sm:h-[400px]'
              }`
        }`}
      >
        {webglUnavailable ? (
          <div className="relative w-full h-full flex items-center justify-center bg-[#020A1E] overflow-hidden">
            <img
              src="/assets/cinematic/earth-night-4k.jpg"
              alt="China to MENA Maritime Corridor"
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#020817]/90 via-[#03102B]/35 to-[#020817]/65" />
            <svg viewBox="0 0 400 220" className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <linearGradient id="fallbackArc" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#38BDF8" />
                  <stop offset="50%" stopColor="#FBBF24" />
                  <stop offset="100%" stopColor="#34D399" />
                </linearGradient>
              </defs>
              <path
                d="M 85 112 Q 200 45 315 100"
                fill="none"
                stroke="url(#fallbackArc)"
                strokeWidth="3"
                strokeDasharray="6 5"
              />
              <circle cx="85" cy="112" r="6" fill="#FBBF24" />
              <circle cx="315" cy="100" r="6" fill="#38BDF8" />
            </svg>
            <div className="relative z-10 flex items-center gap-3 px-4 py-2 rounded-full rim-lit-capsule text-xs font-black text-white shadow-2xl">
              <CountryFlag code="CN" className="w-5 h-3.5" />
              <span>{lang === 'ar' ? origMeta.ar : origMeta.en}</span>
              <span className="text-gold-400">➔</span>
              <CountryFlag code={selectedCountry} className="w-5 h-3.5" />
              <span className="text-gold-300">{lang === 'ar' ? destMeta.nameAr : destMeta.nameEn}</span>
            </div>
          </div>
        ) : (
          <div ref={mapElRef} dir="ltr" className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Top Bar Inside Globe: Live Satellite Badge + Sleek Top-Corner Zoom/Expand Controls (zero collision with equatorial ports!) */}
        <div className="pointer-events-none absolute top-2.5 inset-x-2.5 z-10 flex items-center justify-between gap-2">
          <div className="rim-lit-capsule px-2.5 py-1 rounded-full text-[10px] font-bold text-sky-100 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
            <span className="hidden sm:inline">
              {tx('قمر صناعي حي 3D • اسحب وكبّر للأرصفة', 'Live 3D Satellite • Drag & Zoom to Docks')}
            </span>
            <span className="sm:hidden">
              {tx('قمر صناعي حي 3D', 'Live 3D Satellite')}
            </span>
          </div>

          <div className="hidden sm:flex pointer-events-auto rim-lit-capsule p-1 rounded-full items-center gap-1">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn({ duration: 350 })}
              title={tx('تقريب القمر الصناعي', 'Zoom In Satellite')}
              className="p-1.5 rounded-full text-sky-100 hover:bg-white/10 hover:text-gold-300 transition"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut({ duration: 350 })}
              title={tx('تبعيد القمر الصناعي', 'Zoom Out Satellite')}
              className="p-1.5 rounded-full text-sky-100 hover:bg-white/10 hover:text-gold-300 transition"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setExpandedInHero((v) => !v)}
              title={tx('توسيع مساحة الكرة', 'Expand Globe Height')}
              className="p-1.5 rounded-full text-gold-300 hover:bg-gold-400 hover:text-navy-950 transition"
            >
              {expandedInHero ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Bottom-Overlay Origin China Ports Strip inside the Globe Frame (Hidden on narrow mobile for clean touch globe!) */}
        <div className="absolute bottom-2.5 inset-x-2.5 z-10 flex flex-wrap items-center justify-end sm:justify-between gap-1.5 pointer-events-none">
          <div className="hidden sm:flex pointer-events-auto rim-lit-capsule px-2 py-1 rounded-full items-center gap-1 text-[10px]">
            <CountryFlag code="CN" className="ms-1" />
            {(['NINGBO', 'GUANGZHOU', 'SHENZHEN'] as const).map((cid) => {
              const active = selectedOrigin === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => {
                    setSelectedOrigin(cid);
                    if (viewCamera === 'CHINA_SAT') flySatelliteToChinaPort(cid);
                  }}
                  className={`px-2.5 py-0.5 rounded-full font-bold transition ${
                    active ? 'bg-sky-400 text-navy-950 font-black' : 'text-slate-200 hover:text-white'
                  }`}
                >
                  {lang === 'ar' ? CHINA_ORIGINS[cid].ar : CHINA_ORIGINS[cid].en}
                </button>
              );
            })}
          </div>

          <div className="pointer-events-auto rim-lit-capsule px-2.5 py-1 rounded-full text-[10px] font-mono text-gold-300 font-bold ltr-num">
            {Math.round(destMeta.totalNM * voyageProgress)} / {destMeta.totalNM} NM
          </div>
        </div>
      </div>

      {/* Destination Country Switcher Chips below Hero Globe (hidden when embedded in UnifiedHeroStage) */}
      {!embedded && (
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-2">
        <div className="rim-lit-capsule p-1 rounded-full flex items-center gap-1.5 shadow-2xl">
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
                onClick={() => {
                  onSelectCountry?.(hub.code);
                  if (viewCamera === 'DEST_SAT') flySatelliteToDestPort(hub.code);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950 shadow-[0_0_20px_rgba(245,158,11,0.55)] font-black'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <CountryFlag code={hub.code} className="w-4 h-3" />
                <span>{hub.name}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden sm:flex px-3 py-1.5 rounded-full rim-lit-capsule text-[11px] font-bold text-sky-100 items-center gap-1.5">
          <Navigation className="w-3 h-3 text-gold-400" />
          <span>
            {lang === 'ar' ? origMeta.ar : origMeta.en} ➔{' '}
            <strong className="text-gold-300">{lang === 'ar' ? destMeta.portAr : destMeta.portEn}</strong>
          </span>
        </span>
      </div>
      )}
    </div>
  );
}

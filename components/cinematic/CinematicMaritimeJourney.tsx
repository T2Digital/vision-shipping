'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import {
  Anchor,
  ArrowUpRight,
  Compass,
  Film,
  Hand,
  MapPin,
  Navigation,
  Pause,
  Play,
  ShieldCheck,
  Ship,
  Truck,
  Warehouse,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { localizeLogisticsText } from '@/lib/three-cleanup';
import CountryFlag, { FlagCode } from '@/components/ui/CountryFlag';
import VesselOceanTwin3D from '@/components/three/VesselOceanTwin3D';
import { applyLuminousRoyalBlueMapStyle } from '@/lib/luminous-map-style';

interface CinematicMaritimeJourneyProps {
  selectedCountry: 'EG' | 'SA' | 'AE';
  onSelectCountry?: (c: 'EG' | 'SA' | 'AE') => void;
}

type ChinaOriginCode = 'NINGBO' | 'GUANGZHOU' | 'SHENZHEN';

const CHINA_REAL_HUBS: Record<
  ChinaOriginCode,
  {
    lng: number;
    lat: number;
    cityAr: string;
    cityEn: string;
    portAr: string;
    portEn: string;
    landmarkAr: string;
    landmarkEn: string;
  }
> = {
  NINGBO: {
    lng: 121.844,
    lat: 29.938,
    cityAr: 'إيوو & نينغبو',
    cityEn: 'Yiwu & Ningbo',
    portAr: 'ميناء نينغبو - تشوشان (رصيف بيلون)',
    portEn: 'Ningbo-Zhoushan Port (Beilun Berth)',
    landmarkAr: 'تجميع بضائع سوق الفوتيان العالمي بمدينة إيوو وشحنها لميناء نينغبو العميق',
    landmarkEn: 'Yiwu Futian International Trade City consolidation direct to Ningbo Beilun berths',
  },
  GUANGZHOU: {
    lng: 113.665,
    lat: 22.668,
    cityAr: 'كوانزو (نانشا)',
    cityEn: 'Guangzhou (Nansha)',
    portAr: 'ميناء كوانزو نانشا الدولي',
    portEn: 'Guangzhou Nansha Container Port',
    landmarkAr: 'منطقة بايون ومصانع دلتا نهر اللؤلؤ لمعدات الكافيهات والأثاث والآلات',
    landmarkEn: 'Baiyun Logistics Hub & Pearl River Delta machinery and commercial factories',
  },
  SHENZHEN: {
    lng: 114.276,
    lat: 22.573,
    cityAr: 'شينزن (يانتيان)',
    cityEn: 'Shenzhen (Yantian)',
    portAr: 'ميناء شينزن يانتيان العالمي',
    portEn: 'Shenzhen Yantian Mega Terminal',
    landmarkAr: 'عاصمة مصانع الطاقة الشمسية، بطاريات الليثيوم، والإلكترونيات الذكية',
    landmarkEn: 'Global manufacturing capital for hybrid solar inverters, LiFePO4 & smart electronics',
  },
};

const DEST_VOYAGES: Record<
  'EG' | 'SA' | 'AE',
  {
    nameAr: string;
    nameEn: string;
    arrivalPortAr: string;
    arrivalPortEn: string;
    finalHubAr: string;
    finalHubEn: string;
    totalMiles: number;
    seaWaypoints: Array<[number, number]>; // [lng, lat] along real water lanes!
  }
> = {
  EG: {
    nameAr: 'مصر',
    nameEn: 'Egypt',
    arrivalPortAr: 'ميناء العين السخنة ⬅ قناة السويس ⬅ ميناء الإسكندرية',
    arrivalPortEn: 'Ain Sokhna Port ➔ Suez Canal ➔ Alexandria Port',
    finalHubAr: 'تسليم بشاحنات الأسطول وبوسطة لمخازن القاهرة والعاشر من رمضان و6 أكتوبر',
    finalHubEn: 'Direct inland truck delivery to Cairo, 10th of Ramadan & 6th of October warehouses',
    totalMiles: 6180,
    seaWaypoints: [
      [122.3, 28.4], // East China Sea exit
      [119.8, 23.5], // Taiwan Strait
      [114.2, 15.6], // South China Sea
      [106.8, 4.2], // Natuna Sea
      [103.85, 1.22], // Singapore / Malacca Strait
      [98.2, 5.4], // Northern Malacca
      [88.0, 6.2], // Bay of Bengal South
      [80.2, 5.75], // South of Sri Lanka
      [66.0, 9.6], // Arabian Sea
      [51.4, 12.2], // Gulf of Aden Entrance
      [44.8, 12.1], // Aden Approach
      [43.33, 12.62], // Bab el-Mandeb Strait
      [39.6, 18.8], // Southern Red Sea
      [36.2, 24.5], // Northern Red Sea
      [33.75, 27.9], // Gulf of Suez
      [32.36, 29.66], // Ain Sokhna Port Berth!
      [32.55, 29.97], // Suez Canal South Entrance
      [32.31, 31.26], // Port Said Mediterranean Exit
      [29.88, 31.19], // Alexandria International Container Port, Egypt!
    ],
  },
  SA: {
    nameAr: 'السعودية',
    nameEn: 'Saudi Arabia',
    arrivalPortAr: 'ميناء جدة الإسلامي (محطة بوابة البحر الأحمر)',
    arrivalPortEn: 'Jeddah Islamic Port (Red Sea Gateway Terminal)',
    finalHubAr: 'فسح سابر فوري وشحن بري عبر سمسا وناقل لمستودعات جدة والرياض والدمام',
    finalHubEn: 'Fast SABER release & inland truck dispatch via SMSA/Naqel to Jeddah, Riyadh & Dammam',
    totalMiles: 5540,
    seaWaypoints: [
      [122.3, 28.4],
      [119.8, 23.5],
      [114.2, 15.6],
      [106.8, 4.2],
      [103.85, 1.22], // Singapore / Malacca
      [98.2, 5.4],
      [88.0, 6.2],
      [80.2, 5.75], // Sri Lanka
      [66.0, 9.6], // Arabian Sea
      [51.4, 12.2], // Gulf of Aden
      [44.8, 12.1],
      [43.33, 12.62], // Bab el-Mandeb
      [40.8, 16.8], // Red Sea
      [39.3, 20.1], // Jeddah Approach
      [39.156, 21.467], // Jeddah Islamic Port Berth, Saudi Arabia!
    ],
  },
  AE: {
    nameAr: 'الإمارات',
    nameEn: 'UAE',
    arrivalPortAr: 'ميناء جبل علي العالمي - دبي (DP World Jebel Ali)',
    arrivalPortEn: 'DP World Jebel Ali Mega Port — Dubai, UAE',
    finalHubAr: 'توصيل سريع خلال 24 ساعة عبر أرامكس وأسطول الإمارات لمخازن دبي والشارقة وأبوظبي',
    finalHubEn: '24-hour express inland delivery across Dubai, Sharjah & Abu Dhabi commercial hubs',
    totalMiles: 4720,
    seaWaypoints: [
      [122.3, 28.4],
      [119.8, 23.5],
      [114.2, 15.6],
      [106.8, 4.2],
      [103.85, 1.22], // Singapore / Malacca
      [98.2, 5.4],
      [88.0, 6.2],
      [80.2, 5.75], // Sri Lanka
      [69.5, 12.8], // Arabian Sea
      [61.2, 20.8], // Oman Sea Approach
      [58.6, 24.4], // Gulf of Oman
      [56.38, 26.48], // Strait of Hormuz
      [55.3, 25.45], // Arabian Gulf Dubai Approach
      [55.058, 24.996], // Jebel Ali Port Berth, Dubai, UAE!
    ],
  },
};

// Piecewise linear geographic interpolation + bearing computation along the real maritime polyline
function samplePolyline(
  coords: Array<[number, number]>,
  tRaw: number
): {
  lng: number;
  lat: number;
  bearingDeg: number;
  completedCoords: Array<[number, number]>;
} {
  const t = Math.max(0, Math.min(1, tRaw));
  if (coords.length < 2) {
    return { lng: coords[0]?.[0] || 0, lat: coords[0]?.[1] || 0, bearingDeg: 0, completedCoords: coords };
  }

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const dx = coords[i + 1][0] - coords[i][0];
    const dy = coords[i + 1][1] - coords[i][1];
    const len = Math.hypot(dx, dy);
    segLengths.push(len);
    totalLen += len;
  }

  const targetDist = t * totalLen;
  let acc = 0;
  const completed: Array<[number, number]> = [coords[0]];

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i] || 0.0001;
    if (acc + segLen >= targetDist || i === segLengths.length - 1) {
      const localU = Math.max(0, Math.min(1, (targetDist - acc) / segLen));
      const lng = coords[i][0] + (coords[i + 1][0] - coords[i][0]) * localU;
      const lat = coords[i][1] + (coords[i + 1][1] - coords[i][1]) * localU;
      completed.push([lng, lat]);

      const dLng = ((coords[i + 1][0] - coords[i][0]) * Math.PI) / 180;
      const lat1 = (coords[i][1] * Math.PI) / 180;
      const lat2 = (coords[i + 1][1] * Math.PI) / 180;
      const y = Math.sin(dLng) * Math.cos(lat2);
      const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
      const brng = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;

      return { lng, lat, bearingDeg: brng, completedCoords: completed };
    }
    acc += segLen;
    completed.push(coords[i + 1]);
  }

  const last = coords[coords.length - 1];
  return { lng: last[0], lat: last[1], bearingDeg: 270, completedCoords: coords };
}

export default function CinematicMaritimeJourney({
  selectedCountry,
  onSelectCountry,
}: CinematicMaritimeJourneyProps) {
  const { tx, lang } = useTranslation();
  const runwayRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const shipMarkerRef = useRef<maplibregl.Marker | null>(null);
  const shipArrowElRef = useRef<HTMLDivElement | null>(null);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);
  const destMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [chinaOrigin, setChinaOrigin] = useState<ChinaOriginCode>('NINGBO');
  const [mode, setMode] = useState<'SCROLL' | 'FREE_3D'>('SCROLL');
  const [showcaseTab, setShowcaseTab] = useState<'CINEMA_PHOTO' | 'VESSEL_3D'>('CINEMA_PHOTO');
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [progress, setProgress] = useState(0.0);
  const [activeAct, setActiveAct] = useState(1);
  const [shipInspectorOpen, setShipInspectorOpen] = useState(false);
  const [liveShipments, setLiveShipments] = useState<any[]>([]);

  const progressRef = useRef(0.0);
  const modeRef = useRef<'SCROLL' | 'FREE_3D'>('SCROLL');

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Build Full Sea Route Polyline starting at the EXACT chosen real Chinese port and ending at the EXACT destination port in Egypt/Saudi/UAE!
  const fullSeaPolyline = useMemo<Array<[number, number]>>(() => {
    const orig = CHINA_REAL_HUBS[chinaOrigin];
    const dest = DEST_VOYAGES[selectedCountry];
    const trimmedWaypoints =
      chinaOrigin === 'NINGBO' ? dest.seaWaypoints : dest.seaWaypoints.slice(2);
    return [[orig.lng, orig.lat], ...trimmedWaypoints];
  }, [chinaOrigin, selectedCountry]);

  const sampledShip = useMemo(
    () => samplePolyline(fullSeaPolyline, progress),
    [fullSeaPolyline, progress]
  );

  // Load real operational DB shipments for Click-on-Ship Telemetry Drawer
  useEffect(() => {
    Promise.all([
      fetch('/api/track/VS-2026-1001').then((r) => r.json()).catch(() => null),
      fetch('/api/track/VS-2026-1002').then((r) => r.json()).catch(() => null),
    ]).then(([s1, s2]) => {
      const list = [];
      if (s1?.success && s1.shipment) list.push(s1.shipment);
      if (s2?.success && s2.shipment) list.push(s2.shipment);
      setLiveShipments(list);
    });
  }, []);

  // Auto-Play Real Voyage Engine (Sails the ship smoothly from China 0% -> Egypt/Saudi/UAE 100%!)
  useEffect(() => {
    if (!autoPlaying) return;
    setMode('FREE_3D');
    let raf = 0;
    let last = performance.now();

    if (progressRef.current >= 0.99) {
      progressRef.current = 0;
      setProgress(0);
    }

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const next = Math.min(1, progressRef.current + dt * 0.072); // ~14s full voyage China -> MENA!
      progressRef.current = next;
      setProgress(next);
      setActiveAct(next < 0.16 ? 1 : next < 0.42 ? 2 : next < 0.68 ? 3 : next < 0.88 ? 4 : 5);

      if (next >= 1) {
        setAutoPlaying(false);
        return;
      }
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [autoPlaying]);

  // Initialize Real-World 3D MapLibre Globe & Luminous Maritime Corridor
  useEffect(() => {
    const el = mapContainerRef.current;
    if (!el) return;

    const orig = CHINA_REAL_HUBS[chinaOrigin];
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: el,
        style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        center: [orig.lng, orig.lat],
        zoom: 5.2,
        pitch: 54,
        bearing: -22,
        attributionControl: false,
      });
    } catch {
      return;
    }

    mapRef.current = map;

    map.on('style.load', () => {
      applyLuminousRoyalBlueMapStyle(map);

      // Full Planned Sea Route (Glowing Cyan Dashed Line)
      map.addSource('voyage-full', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: fullSeaPolyline },
        },
      });

      map.addLayer({
        id: 'voyage-full-line',
        type: 'line',
        source: 'voyage-full',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#38bdf8',
          'line-width': 3,
          'line-dasharray': [2, 2],
          'line-opacity': 0.75,
        },
      });

      // Completed Wake Trail behind the Moving Ship (Glowing Gold + Halo)
      map.addSource('voyage-wake', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: { type: 'LineString', coordinates: [fullSeaPolyline[0], fullSeaPolyline[0]] },
        },
      });

      map.addLayer({
        id: 'voyage-wake-halo',
        type: 'line',
        source: 'voyage-wake',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#38bdf8',
          'line-width': 11,
          'line-opacity': 0.38,
          'line-blur': 4,
        },
      });

      map.addLayer({
        id: 'voyage-wake-core',
        type: 'line',
        source: 'voyage-wake',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': '#f59e0b',
          'line-width': 4.5,
          'line-opacity': 1,
        },
      });
    });

    // Origin China Port Beacon
    const origBadge = document.createElement('div');
    origBadge.style.cssText = `
      padding: 5px 10px;
      border-radius: 999px;
      background: linear-gradient(135deg, #071F4A, #1649A0);
      color: #7DD3FC;
      border: 2px solid #38BDF8;
      font-weight: 900;
      font-size: 11px;
      box-shadow: 0 6px 18px rgba(7,31,74,0.65);
      white-space: nowrap;
    `;
    origBadge.textContent = '🇨🇳 CHINA PORT';
    originMarkerRef.current = new maplibregl.Marker({ element: origBadge })
      .setLngLat([orig.lng, orig.lat])
      .addTo(map);

    // Destination MENA Port Beacon
    const destEnd = fullSeaPolyline[fullSeaPolyline.length - 1];
    const destBadge = document.createElement('div');
    destBadge.style.cssText = `
      padding: 5px 10px;
      border-radius: 999px;
      background: linear-gradient(135deg, #071F4A, #1E5BC0);
      color: #FDE047;
      border: 2px solid #FBBF24;
      font-weight: 900;
      font-size: 11px;
      box-shadow: 0 6px 18px rgba(7,31,74,0.65);
      white-space: nowrap;
    `;
    destBadge.textContent = '⚓ ARRIVAL BERTH';
    destMarkerRef.current = new maplibregl.Marker({ element: destBadge })
      .setLngLat(destEnd)
      .addTo(map);

    // Live Moving 3D-Styled Container Vessel Marker on the Sea!
    const shipWrap = document.createElement('button');
    shipWrap.type = 'button';
    shipWrap.title = 'VISION MEGA VESSEL — Click for Real Shipments';
    shipWrap.onclick = () => setShipInspectorOpen(true);
    shipWrap.style.cssText = `
      width: 52px;
      height: 52px;
      border-radius: 999px;
      background: radial-gradient(circle, rgba(251,191,36,0.95) 0%, rgba(11,45,105,0.95) 72%);
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 0 28px rgba(251,191,36,0.9), 0 0 48px rgba(56,189,248,0.75);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    `;
    const innerShip = document.createElement('div');
    innerShip.innerHTML = `<svg viewBox="0 0 32 32" width="28" height="28" fill="none">
      <path d="M16 2 L24 12 L22 28 L10 28 L8 12 Z" fill="#071F4A" stroke="#FDE047" stroke-width="2"/>
      <rect x="11" y="13" width="10" height="4" rx="1" fill="#38BDF8"/>
      <rect x="11" y="18" width="10" height="4" rx="1" fill="#F59E0B"/>
      <rect x="12" y="23" width="8" height="3" rx="1" fill="#FFFFFF"/>
    </svg>`;
    shipWrap.appendChild(innerShip);
    shipArrowElRef.current = innerShip;

    shipMarkerRef.current = new maplibregl.Marker({ element: shipWrap })
      .setLngLat([orig.lng, orig.lat])
      .addTo(map);

    // Connect GSAP ScrollTrigger Scrubbing!
    gsap.registerPlugin(ScrollTrigger);
    let st: ScrollTrigger | null = null;
    if (runwayRef.current) {
      st = ScrollTrigger.create({
        trigger: runwayRef.current,
        start: 'top top+=72',
        end: 'bottom bottom',
        scrub: 0.5,
        onUpdate: (self) => {
          if (modeRef.current === 'SCROLL') {
            const p = self.progress;
            progressRef.current = p;
            setProgress(p);
            setActiveAct(p < 0.16 ? 1 : p < 0.42 ? 2 : p < 0.68 ? 3 : p < 0.88 ? 4 : 5);
          }
        },
      });
    }

    return () => {
      st?.kill();
      shipMarkerRef.current?.remove();
      originMarkerRef.current?.remove();
      destMarkerRef.current?.remove();
      try {
        map.remove();
      } catch {}
      mapRef.current = null;
    };
  }, []);

  // Update Polyline Sources & Origin/Destination Markers when China Hub or Destination Country changes!
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const orig = CHINA_REAL_HUBS[chinaOrigin];
    const destEnd = fullSeaPolyline[fullSeaPolyline.length - 1];

    originMarkerRef.current?.setLngLat([orig.lng, orig.lat]);
    destMarkerRef.current?.setLngLat(destEnd);

    const fullSrc = map.getSource('voyage-full') as maplibregl.GeoJSONSource | undefined;
    fullSrc?.setData({
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: fullSeaPolyline },
    });
  }, [chinaOrigin, selectedCountry, fullSeaPolyline]);

  // Move the Ship Physically Across the Sea & Track Camera Smoothly into Egypt / Saudi / UAE!
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    shipMarkerRef.current?.setLngLat([sampledShip.lng, sampledShip.lat]);
    if (shipArrowElRef.current) {
      shipArrowElRef.current.style.transform = `rotate(${sampledShip.bearingDeg}deg)`;
    }

    const wakeSrc = map.getSource('voyage-wake') as maplibregl.GeoJSONSource | undefined;
    if (wakeSrc && sampledShip.completedCoords.length >= 2) {
      wakeSrc.setData({
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: sampledShip.completedCoords },
      });
    }

    // Dynamic Zoom Level: High zoom at China Berth (0..12%) -> Wide Ocean Tracking (15..85%) -> High Zoom into Egypt/Saudi/UAE Port Berth (88..100%)!
    if (mode === 'SCROLL' || autoPlaying) {
      const dynamicZoom =
        progress < 0.12
          ? 6.4 - progress * 18 // Zoomed into Ningbo/Guangzhou/Shenzhen Port!
          : progress > 0.88
          ? 4.2 + ((progress - 0.88) / 0.12) * 3.8 // Zooms right into Ain Sokhna/Alexandria, Jeddah, or Jebel Ali!
          : 3.9;

      try {
        map.easeTo({
          center: [sampledShip.lng, sampledShip.lat],
          zoom: dynamicZoom,
          pitch: progress > 0.88 || progress < 0.12 ? 58 : 46,
          bearing: progress > 0.88 ? -12 : -18,
          padding: { top: 70, bottom: 150, left: 40, right: 40 },
          duration: 280,
          easing: (t) => t,
        });
      } catch {}
    }
  }, [sampledShip, progress, mode, autoPlaying]);

  const origHub = CHINA_REAL_HUBS[chinaOrigin];
  const destVoyage = DEST_VOYAGES[selectedCountry];
  const milesCovered = Math.round(destVoyage.totalMiles * progress);
  const milesRemaining = Math.max(0, destVoyage.totalMiles - milesCovered);
  const liveKnots = progress <= 0.03 || progress >= 0.98 ? '0.0' : '19.6';

  // Select photorealistic Nano Banana Cinema plate matching the live voyage phase!
  const activeCinemaImage =
    progress < 0.25
      ? '/assets/cinematic/china-ningbo-port.jpg'
      : progress < 0.84
      ? '/assets/cinematic/ocean-vessel-transit.jpg'
      : '/assets/cinematic/suez-mena-arrival.jpg';

  const acts = [
    {
      id: 1,
      pct: 0.04,
      code: '01 • CHINA PORT LOADING',
      title: tx(
        `التحميل الفعلي من ${origHub.portAr}`,
        `Live Container Loading at ${origHub.portEn}`
      ),
      desc: lang === 'ar' ? origHub.landmarkAr : origHub.landmarkEn,
    },
    {
      id: 2,
      pct: 0.3,
      code: '02 • SOUTH CHINA SEA & MALACCA',
      title: tx(
        'إبحار السفينة عبر بحر الصين الجنوبي ومضيق ملقا (سنغافورة)',
        'Sailing South China Sea & Strait of Malacca (Singapore)'
      ),
      desc: tx(
        'انطلاق السفينة المحملة بالحاويات في الممر الملاحي الدولي بسرعة 19.6 عقدة بحرية.',
        'Mega container vessel cruising at 19.6 knots along the international East-West shipping lane.'
      ),
    },
    {
      id: 3,
      pct: 0.56,
      code: '03 • INDIAN OCEAN TRANSIT',
      title: tx(
        'عبور المحيط الهندي جنوب سريلانكا باتجاه بحر العرب',
        'Crossing the Indian Ocean South of Sri Lanka to Arabian Sea'
      ),
      desc: tx(
        'رصد فضائي لحظي لإحداثيات السفينة وحالة الطقس البحري وسلامة الحاويات على السطح.',
        'Continuous satellite AIS vessel tracking, wave telemetry, and container seal monitoring.'
      ),
    },
    {
      id: 4,
      pct: 0.78,
      code:
        selectedCountry === 'AE'
          ? '04 • GULF OF OMAN & HORMUZ'
          : '04 • BAB EL-MANDEB & RED SEA',
      title:
        selectedCountry === 'AE'
          ? tx('دخول بحر عُمان وعبور مضيق هرمز نحو الخليج العربي', 'Entering Gulf of Oman & Strait of Hormuz')
          : tx('دخول خليج عدن وعبور مضيق باب المندب والبحر الأحمر', 'Transiting Gulf of Aden, Bab el-Mandeb & Red Sea'),
      desc: tx(
        'مراجعة رقم التسجيل الجمركي المسبق (ACID / SABER) آلياً قبل رسو السفينة لتجنب أي أرضيات.',
        'Automated pre-arrival customs verification (ACID / SABER) ahead of terminal berthing.'
      ),
    },
    {
      id: 5,
      pct: 1.0,
      code: '05 • ARRIVAL & WAREHOUSE TRUCK',
      title: tx(
        `وصول السفينة فعلياً إلى ${destVoyage.arrivalPortAr}`,
        `Confirmed Berthing at ${destVoyage.arrivalPortEn}`
      ),
      desc: lang === 'ar' ? destVoyage.finalHubAr : destVoyage.finalHubEn,
    },
  ];

  const currentAct = acts.find((a) => a.id === activeAct) || acts[0];

  const jumpToStage = (actId: number, targetPct: number) => {
    setAutoPlaying(false);
    setActiveAct(actId);
    progressRef.current = targetPct;
    setProgress(targetPct);

    const pt = samplePolyline(fullSeaPolyline, targetPct);
    mapRef.current?.flyTo({
      center: [pt.lng, pt.lat],
      zoom: targetPct < 0.12 || targetPct > 0.88 ? 6.6 : 4.0,
      pitch: 55,
      duration: 1100,
    });

    if (mode === 'SCROLL' && runwayRef.current) {
      const rect = runwayRef.current.getBoundingClientRect();
      const scrollTop = window.scrollY + rect.top;
      const scrollable = runwayRef.current.offsetHeight - window.innerHeight;
      window.scrollTo({ top: scrollTop + scrollable * targetPct, behavior: 'smooth' });
    }
  };

  return (
    <section ref={runwayRef} className="relative h-[265vh] sm:h-[305vh]">
      <div className="sticky top-[74px] sm:top-[86px] h-[calc(100vh-6rem)] min-h-[520px] max-h-[780px] max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex flex-col">
        <div className="relative flex-1 rounded-[32px] overflow-hidden border-2 border-sky-400/50 shadow-[0_26px_75px_rgba(7,35,92,0.55),0_0_35px_rgba(56,189,248,0.22)] bg-[#082964]">
          {/* 1. Full-Bleed Real-World 3D Ocean & Ports MapLibre Globe Engine */}
          <div ref={mapContainerRef} className="w-full h-full" />

          {/* Top Luminous Command Bar: Auto-Sail Play + Scroll/Free-3D + Real China Hubs + Destination Country */}
          <div className="absolute top-3 inset-x-3 sm:top-4 sm:inset-x-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              {/* 1-Click Live Voyage Auto-Sail Button! */}
              <button
                type="button"
                onClick={() => setAutoPlaying((p) => !p)}
                className={`px-4 py-2 rounded-2xl text-xs font-black transition-all flex items-center gap-1.5 shadow-lg ${
                  autoPlaying
                    ? 'bg-rose-500 text-white animate-pulse'
                    : 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950 shadow-[0_0_22px_rgba(245,158,11,0.65)] hover:scale-105'
                }`}
              >
                {autoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>
                  {autoPlaying
                    ? tx('إيقاف الإبحار التلقائي', 'Pause Live Voyage')
                    : tx(
                        `أبحر بالسفينة الآن إلى ${destVoyage.nameAr}`,
                        `Sail Vessel Now to ${destVoyage.nameEn}`
                      )}
                </span>
              </button>

              {/* Dual Mode Switcher */}
              <div className="rim-lit-capsule p-1 rounded-2xl hidden sm:flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlaying(false);
                    setMode('SCROLL');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition flex items-center gap-1 ${
                    mode === 'SCROLL' ? 'bg-sky-400 text-navy-950' : 'text-sky-100 hover:text-white'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>{tx('تزامن الـ Scroll', 'Scroll Sync')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('FREE_3D')}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition flex items-center gap-1 ${
                    mode === 'FREE_3D' ? 'bg-sky-400 text-navy-950' : 'text-sky-100 hover:text-white'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                  <span>{tx('تحكم حر 3D', 'Free 3D Map')}</span>
                </button>
              </div>
            </div>

            {/* Real China Origin Port + Destination Country Selectors */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
              <div className="rim-lit-capsule p-1 rounded-2xl flex items-center gap-1 text-[11px]">
                <CountryFlag code="CN" className="ms-1.5" />
                {(['NINGBO', 'GUANGZHOU', 'SHENZHEN'] as const).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setChinaOrigin(cid)}
                    className={`px-2.5 py-1 rounded-xl font-bold transition ${
                      chinaOrigin === cid
                        ? 'bg-sky-400 text-navy-950 font-black'
                        : 'text-sky-100 hover:text-white'
                    }`}
                  >
                    {lang === 'ar' ? CHINA_REAL_HUBS[cid].cityAr : CHINA_REAL_HUBS[cid].cityEn}
                  </button>
                ))}
              </div>

              <div className="rim-lit-capsule p-1 rounded-2xl flex items-center gap-1 text-[11px]">
                {(['EG', 'SA', 'AE'] as const).map((dc) => (
                  <button
                    key={dc}
                    type="button"
                    onClick={() => onSelectCountry?.(dc)}
                    className={`px-2.5 py-1 rounded-xl font-bold transition flex items-center gap-1 ${
                      selectedCountry === dc
                        ? 'bg-gold-400 text-navy-950 font-black'
                        : 'text-sky-100 hover:text-white'
                    }`}
                  >
                    <CountryFlag code={dc as FlagCode} />
                    <span>{lang === 'ar' ? DEST_VOYAGES[dc].nameAr : DEST_VOYAGES[dc].nameEn}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Floating Photorealistic Cinema & 3D Vessel Digital Twin Gallery Card! */}
          <div className="hidden md:flex flex-col absolute top-16 end-4 z-10 w-[340px] lg:w-[375px] rim-lit-capsule rounded-3xl overflow-hidden shadow-2xl">
            <div className="px-3.5 py-2 bg-[#082862]/90 border-b border-sky-400/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowcaseTab('CINEMA_PHOTO')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                    showcaseTab === 'CINEMA_PHOTO'
                      ? 'bg-gold-400 text-navy-950'
                      : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  {tx('معرض السينما الواقعي', 'Real Cinema View')}
                </button>
                <button
                  type="button"
                  onClick={() => setShowcaseTab('VESSEL_3D')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-black transition ${
                    showcaseTab === 'VESSEL_3D'
                      ? 'bg-sky-400 text-navy-950'
                      : 'text-sky-100 hover:bg-white/10'
                  }`}
                >
                  {tx('التوأم الرقمي للسفينة 3D', '3D Ship Digital Twin')}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShipInspectorOpen(true)}
                className="text-[10px] font-black text-emerald-300 hover:underline flex items-center gap-1"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                {tx('شحنات حية', 'Live DB')}
              </button>
            </div>

            {showcaseTab === 'CINEMA_PHOTO' ? (
              <div className="relative h-48 overflow-hidden bg-[#071F4A]">
                <img
                  src={activeCinemaImage}
                  alt={currentAct.title}
                  className="w-full h-full object-cover transition-all duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#061A3E] via-transparent to-transparent" />
                <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between text-[11px] font-bold text-white">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#071F4A]/85 border border-sky-300/40 text-gold-300">
                    {progress < 0.25
                      ? lang === 'ar'
                        ? origHub.portAr
                        : origHub.portEn
                      : progress < 0.84
                      ? tx('الممر البحري الدولي المفتوح', 'High-Seas International Lane')
                      : lang === 'ar'
                      ? destVoyage.arrivalPortAr
                      : destVoyage.arrivalPortEn}
                  </span>
                  <span className="font-mono text-sky-200 bg-[#071F4A]/85 px-2 py-0.5 rounded-full ltr-num">
                    {liveKnots} KTS
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-2 bg-[#071F4A]">
                <VesselOceanTwin3D
                  currentStageIndex={Math.max(1, Math.min(11, Math.round(1 + progress * 10)))}
                  vesselName="COSCO / VISION GEMINI"
                  trackingNumber="VS-2026-1001"
                  shippingMode="FCL / LCL"
                />
              </div>
            )}

            {/* Live Distance & GPS Telemetry Bar */}
            <div className="px-4 py-2.5 bg-[#061C44]/95 grid grid-cols-3 gap-2 text-center text-[10px]">
              <div>
                <span className="text-sky-300 block">{tx('المسافة المقطوعة', 'Sailed')}</span>
                <strong className="font-mono text-white text-xs ltr-num">{milesCovered} NM</strong>
              </div>
              <div className="border-x border-sky-400/20">
                <span className="text-sky-300 block">{tx('المتبقي للوصول', 'Remaining')}</span>
                <strong className="font-mono text-gold-300 text-xs ltr-num">{milesRemaining} NM</strong>
              </div>
              <div>
                <span className="text-sky-300 block">{tx('إحداثيات السفينة', 'Ship GPS')}</span>
                <strong className="font-mono text-emerald-300 text-[10px] ltr-num">
                  {sampledShip.lat.toFixed(1)}°N {sampledShip.lng.toFixed(1)}°E
                </strong>
              </div>
            </div>
          </div>

          {/* Bottom Interactive 5-Station Real Voyage Scrubber & Story Card */}
          <div className="absolute bottom-3 inset-x-3 sm:bottom-4 sm:inset-x-4 z-20 flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3 pointer-events-none">
            {/* Active Real Location Narrative Card */}
            <div className="pointer-events-auto rim-lit-capsule rounded-3xl p-4 sm:p-5 max-w-xl space-y-1.5 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full bg-gold-400/20 border border-gold-400/50 text-gold-300 ltr-num">
                  {currentAct.code}
                </span>
                <button
                  type="button"
                  onClick={() => setShipInspectorOpen(true)}
                  className="text-[11px] font-black text-emerald-300 hover:text-emerald-200 flex items-center gap-1"
                >
                  <Ship className="w-3.5 h-3.5" />
                  <span>{tx('افحص شحنات حقيقية على السفينة', 'Inspect Real Shipments')}</span>
                </button>
              </div>
              <h3 className="text-sm sm:text-lg font-black text-white leading-snug">
                {currentAct.title}
              </h3>
              <p className="text-xs text-sky-100/90 leading-relaxed">{currentAct.desc}</p>
            </div>

            {/* 5 Real Geographic Stations + Continuous Voyage Slider */}
            <div className="pointer-events-auto rim-lit-capsule rounded-3xl p-3 space-y-2.5 lg:w-[450px] text-white">
              <div className="grid grid-cols-5 gap-1.5">
                {acts.map((act) => {
                  const isCurr = activeAct === act.id;
                  const isDone = progress >= act.pct - 0.03;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => jumpToStage(act.id, act.pct)}
                      className={`py-2 px-1 rounded-xl text-center transition-all ${
                        isCurr
                          ? 'bg-gradient-to-r from-gold-400 to-amber-400 text-navy-950 font-black shadow-md scale-105'
                          : isDone
                          ? 'bg-sky-400/25 border border-sky-300/40 text-white font-bold'
                          : 'bg-white/10 text-sky-200 hover:bg-white/20'
                      }`}
                    >
                      <span className="block font-mono text-[10px] ltr-num">0{act.id}</span>
                      <span className="block text-[9px] truncate mt-0.5">
                        {act.id === 1
                          ? tx('ميناء الصين', 'China')
                          : act.id === 2
                          ? tx('مضيق ملقا', 'Malacca')
                          : act.id === 3
                          ? tx('المحيط الهندي', 'Indian Oc.')
                          : act.id === 4
                          ? selectedCountry === 'AE'
                            ? tx('هرمز', 'Hormuz')
                            : tx('باب المندب', 'Red Sea')
                          : lang === 'ar'
                          ? destVoyage.nameAr
                          : destVoyage.nameEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 px-1" dir="ltr">
                <Ship className="w-4 h-4 text-gold-300 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(progress * 100)}
                  onChange={(e) => {
                    setAutoPlaying(false);
                    const val = Number(e.target.value) / 100;
                    if (mode !== 'FREE_3D') setMode('FREE_3D');
                    progressRef.current = val;
                    setProgress(val);
                    setActiveAct(val < 0.16 ? 1 : val < 0.42 ? 2 : val < 0.68 ? 3 : val < 0.88 ? 4 : 5);
                    const pt = samplePolyline(fullSeaPolyline, val);
                    mapRef.current?.easeTo({
                      center: [pt.lng, pt.lat],
                      zoom: val < 0.12 || val > 0.88 ? 6.5 : 4.0,
                      duration: 180,
                    });
                  }}
                  aria-label="Sea Voyage Progress Slider"
                  className="w-full accent-amber-400 h-2 bg-sky-950 rounded-lg cursor-pointer"
                />
                <span className="font-mono text-[11px] text-gold-300 font-black w-10 text-right ltr-num">
                  {Math.round(progress * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* REAL OPERATIONAL DB SHIPMENTS DRAWER */}
          {shipInspectorOpen && (
            <div
              onClick={() => setShipInspectorOpen(false)}
              className="absolute inset-0 z-30 bg-[#05183C]/80 backdrop-blur-md flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="rim-lit-capsule rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 border-2 border-sky-300/50 shadow-2xl text-white"
              >
                <div className="flex items-start justify-between gap-3 border-b border-sky-300/20 pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 text-[10px] font-black">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {tx(
                        'بيانات تشغيلية حقيقية من قاعدة البيانات (Live DB)',
                        'Verified Operational DB Shipments'
                      )}
                    </span>
                    <h4 className="text-lg font-black mt-1.5">
                      {tx('الشحنات الفعلية المسجلة حالياً على الخط الملاحي', 'Active Live Shipments on This Corridor')}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShipInspectorOpen(false)}
                    className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-2.5">
                  {liveShipments.map((sh) => (
                    <div
                      key={sh.id}
                      className="p-3.5 rounded-2xl bg-[#071F4A]/90 border border-sky-300/30 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-sm text-gold-300 ltr-num">
                            {sh.trackingNumber}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 font-mono ltr-num">
                            Stage {sh.currentStageIndex}/11
                          </span>
                        </div>
                        <div className="text-xs text-white font-bold truncate">
                          {sh.vesselName || 'COSCO SHIPPING GEMINI'} •{' '}
                          <span className="font-mono text-sky-200 ltr-num">{sh.containerNumber}</span>
                        </div>
                        <div className="text-[11px] text-sky-200/80 truncate">
                          {localizeLogisticsText(sh.supplierCity, lang, 'general')} ➔{' '}
                          {localizeLogisticsText(sh.destinationPort, lang, 'general')}
                        </div>
                      </div>

                      <Link
                        href={`/track?number=${sh.trackingNumber}`}
                        className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs shrink-0 flex items-center gap-1 shadow-md"
                      >
                        <span>{tx('تتبع حي', 'Track Live')}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

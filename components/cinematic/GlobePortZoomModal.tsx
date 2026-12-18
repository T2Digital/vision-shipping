'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { applyLuminousRoyalBlueMapStyle } from '@/lib/luminous-map-style';
import Link from 'next/link';
import {
  Anchor,
  ArrowUpRight,
  Compass,
  Globe2,
  MapPin,
  Maximize2,
  Navigation,
  Ship,
  Warehouse,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene } from '@/lib/three-cleanup';
import CountryFlag from '@/components/ui/CountryFlag';
import type { ChinaHubId, DestCountryId } from './InteractiveEarthGlobe3D';

interface GlobePortZoomModalProps {
  open: boolean;
  onClose: () => void;
  initialOrigin: ChinaHubId;
  initialCountry: DestCountryId;
  onChangeOrigin: (o: ChinaHubId) => void;
  onChangeCountry: (c: DestCountryId) => void;
}

const REAL_CHINA_PORTS: Record<
  ChinaHubId,
  {
    lat: number;
    lng: number;
    zoom: number;
    bearing: number;
    nameAr: string;
    nameEn: string;
    berthAr: string;
    berthEn: string;
    warehouseAr: string;
    warehouseEn: string;
    teu: string;
    image: string;
  }
> = {
  NINGBO: {
    lat: 29.938,
    lng: 121.844,
    zoom: 12.2,
    bearing: 25,
    nameAr: 'ميناء نينغبو - تشوشان الدولي & مدينة إيوو (Ningbo-Zhoushan & Yiwu)',
    nameEn: 'Ningbo-Zhoushan Deepwater Port & Yiwu Hub',
    berthAr: 'رصيف بيلون للحاويات العملاقة (Beilun Phase IV) — بوابة بضائع سوق إيوو',
    berthEn: 'Beilun Mega Container Terminal Phase IV — Primary Yiwu Export Gateway',
    warehouseAr: 'مستودع فيجن للتجميع والفحص: المنطقة اللوجستية شارع تشوتشو - بجوار سوق الفوتيان (إيوو)',
    warehouseEn: 'VISION Consolidation Hub: Chouzhou North Logistics Park, Yiwu',
    teu: '35.3M TEU / Yr (#1 Global)',
    image: '/assets/cinematic/china-ningbo-port.jpg',
  },
  GUANGZHOU: {
    lat: 22.668,
    lng: 113.665,
    zoom: 12.3,
    bearing: -18,
    nameAr: 'ميناء كوانزو نانشا الدولي للحاويات (Guangzhou Nansha Port)',
    nameEn: 'Guangzhou Nansha International Container Terminal',
    berthAr: 'محطة نانشا للمياه العميقة — نهر اللؤلؤ لمصانع الآلات والأثاث ومعدات الكافيهات',
    berthEn: 'Nansha Deepwater Berth — Pearl River Delta Machinery & HoReCa Hub',
    warehouseAr: 'مستودع فيجن كوانزو: منطقة بايون الصناعية للشحن الدولي (Baiyun District)',
    warehouseEn: 'VISION Guangzhou Hub: Baiyun International Freight Park',
    teu: '25.4M TEU / Yr',
    image: '/assets/cinematic/china-ningbo-port.jpg',
  },
  SHENZHEN: {
    lat: 22.573,
    lng: 114.276,
    zoom: 12.6,
    bearing: 12,
    nameAr: 'ميناء شينزن يانتيان العالمي (Shenzhen Yantian Port)',
    nameEn: 'Shenzhen Yantian International Container Terminal (YICT)',
    berthAr: 'أرصفة يانتيان الذكية — المركز الأول عالمياً لشحن الطاقة الشمسية والليثيوم والإلكترونيات',
    berthEn: 'Yantian Mega-Vessel Berths — #1 Global Solar, LiFePO4 & Smart Tech Hub',
    warehouseAr: 'مستودع فيجن شينزن: منطقة لونغ غانغ اللوجستية قرب يانتيان (Longgang Hub)',
    warehouseEn: 'VISION Shenzhen Hub: Longgang Export Consolidation Zone',
    teu: '30.0M TEU / Yr',
    image: '/assets/cinematic/china-ningbo-port.jpg',
  },
};

const REAL_DEST_PORTS: Record<
  DestCountryId,
  {
    lat: number;
    lng: number;
    zoom: number;
    bearing: number;
    nameAr: string;
    nameEn: string;
    berthAr: string;
    berthEn: string;
    inlandAr: string;
    inlandEn: string;
    subPorts: Array<{ id: string; ar: string; en: string; lat: number; lng: number; zoom: number }>;
    image: string;
  }
> = {
  EG: {
    lat: 29.664,
    lng: 32.357,
    zoom: 12.4,
    bearing: -20,
    nameAr: 'ميناء العين السخنة / الإسكندرية وقناة السويس - مصر',
    nameEn: 'Ain Sokhna, Suez Canal & Alexandria Ports — Egypt',
    berthAr: 'محطة حاويات السخنة (البحر الأحمر) ومحطة تحيا مصر بميناء الإسكندرية',
    berthEn: 'Ain Sokhna Red Sea Terminal & Alexandria Tahya Misr Container Berth',
    inlandAr: 'ربط بري مباشر لمخازن القاهرة، العاشر من رمضان، 6 أكتوبر، والمحافظات',
    inlandEn: 'Direct inland dispatch to Cairo, 10th of Ramadan & 6th of October warehouses',
    subPorts: [
      { id: 'SOKHNA', ar: 'ميناء العين السخنة', en: 'Ain Sokhna Port', lat: 29.664, lng: 32.357, zoom: 12.6 },
      { id: 'ALEX', ar: 'ميناء الإسكندرية', en: 'Alexandria Port', lat: 31.186, lng: 29.874, zoom: 13.0 },
      { id: 'SUEZ', ar: 'مجرى قناة السويس', en: 'Suez Canal', lat: 30.585, lng: 32.268, zoom: 11.8 },
    ],
    image: '/assets/cinematic/suez-mena-arrival.jpg',
  },
  SA: {
    lat: 21.467,
    lng: 39.156,
    zoom: 12.5,
    bearing: 15,
    nameAr: 'ميناء جدة الإسلامي & ميناء الدمام - السعودية',
    nameEn: 'Jeddah Islamic Port & King Abdulaziz Port Dammam — KSA',
    berthAr: 'محطة بوابة البحر الأحمر للحاويات بميناء جدة الإسلامي (RSGT)',
    berthEn: 'Red Sea Gateway Terminal (RSGT) at Jeddah Islamic Port',
    inlandAr: 'تخليص سابر وفسح سريع مع شحن بري لمستودعات جدة والرياض والدمام',
    inlandEn: 'Fast SABER clearance & inland pallet transport to Riyadh, Jeddah & Dammam',
    subPorts: [
      { id: 'JEDDAH', ar: 'ميناء جدة الإسلامي', en: 'Jeddah Islamic Port', lat: 21.467, lng: 39.156, zoom: 12.6 },
      { id: 'DAMMAM', ar: 'ميناء الملك عبدالعزيز بالدمام', en: 'Dammam Port', lat: 26.495, lng: 50.198, zoom: 12.4 },
    ],
    image: '/assets/cinematic/suez-mena-arrival.jpg',
  },
  AE: {
    lat: 24.996,
    lng: 55.058,
    zoom: 12.3,
    bearing: -32,
    nameAr: 'ميناء جبل علي العالمي - دبي، الإمارات (Jebel Ali Port)',
    nameEn: 'DP World Jebel Ali Mega Container Port — Dubai, UAE',
    berthAr: 'أرصفة جبل علي العملاقة (T1 / T2 / T3) — أكبر ميناء محوري في الشرق الأوسط',
    berthEn: 'Jebel Ali Terminals T1–T3 — Largest Deepwater Hub in the Middle East',
    inlandAr: 'توصيل خلال 24 ساعة لكافة مستودعات دبي، الشارقة، وأبوظبي',
    inlandEn: '24-hour express warehouse delivery across Dubai, Abu Dhabi & Sharjah',
    subPorts: [
      { id: 'JEBEL_ALI', ar: 'ميناء جبل علي - دبي', en: 'Jebel Ali Port, Dubai', lat: 24.996, lng: 55.058, zoom: 12.3 },
      { id: 'KHALIFA', ar: 'ميناء خليفة - أبوظبي', en: 'Khalifa Port, Abu Dhabi', lat: 24.805, lng: 54.648, zoom: 12.4 },
    ],
    image: '/assets/cinematic/suez-mena-arrival.jpg',
  },
};

function latLngToVec3(lat: number, lng: number, r: number): THREE.Vector3 {
  const phi = ((lng + 180) * Math.PI) / 180;
  const theta = ((90 - lat) * Math.PI) / 180;
  return new THREE.Vector3(
    -r * Math.cos(phi) * Math.sin(theta),
    r * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

export default function GlobePortZoomModal({
  open,
  onClose,
  initialOrigin,
  initialCountry,
  onChangeOrigin,
  onChangeCountry,
}: GlobePortZoomModalProps) {
  const { tx, lang } = useTranslation();
  const globeMountRef = useRef<HTMLDivElement>(null);
  const mapMountRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);

  const [focusTarget, setFocusTarget] = useState<'CORRIDOR' | 'CHINA_PORT' | 'DEST_PORT'>('CHINA_PORT');
  const [subPortCoords, setSubPortCoords] = useState<{ lat: number; lng: number; zoom: number } | null>(null);
  const [camDistance, setCamDistance] = useState(2.75);

  const camDistRef = useRef(2.75);
  const targetAnglesRef = useRef({ rotX: 0.42, rotY: -3.68 });

  const chinaPort = REAL_CHINA_PORTS[initialOrigin];
  const destPort = REAL_DEST_PORTS[initialCountry];

  useEffect(() => {
    setSubPortCoords(null);
  }, [initialCountry, initialOrigin]);

  // Compute exact 3D Earth rotation & zoom distance for selected target!
  useEffect(() => {
    if (focusTarget === 'CHINA_PORT') {
      targetAnglesRef.current = {
        rotX: (chinaPort.lat * Math.PI) / 180 * 0.88,
        rotY: -Math.PI / 2 - (chinaPort.lng * Math.PI) / 180,
      };
      camDistRef.current = 2.45;
      setCamDistance(2.45);
    } else if (focusTarget === 'DEST_PORT') {
      const lat = subPortCoords?.lat ?? destPort.lat;
      const lng = subPortCoords?.lng ?? destPort.lng;
      targetAnglesRef.current = {
        rotX: (lat * Math.PI) / 180 * 0.88,
        rotY: -Math.PI / 2 - (lng * Math.PI) / 180,
      };
      camDistRef.current = 2.45;
      setCamDistance(2.45);
    } else {
      targetAnglesRef.current = {
        rotX: 0.28,
        rotY: -Math.PI / 2 - (74 * Math.PI) / 180,
      };
      camDistRef.current = 3.85;
      setCamDistance(3.85);
    }
  }, [focusTarget, chinaPort.lat, chinaPort.lng, destPort.lat, destPort.lng, subPortCoords]);

  // Escape key handler
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // 1. Mount High-Detail Zoomable 3D Earth Globe
  useEffect(() => {
    if (!open) return;
    const el = globeMountRef.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }

    const w = el.clientWidth || 560;
    const h = el.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    camera.position.set(0, 0, camDistRef.current);

    scene.add(new THREE.AmbientLight(0x93c5fd, 1.55));
    const sun = new THREE.DirectionalLight(0xfff3c4, 2.1);
    sun.position.set(5, 3, 6);
    scene.add(sun);

    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = targetAnglesRef.current.rotX;
    globeGroup.rotation.y = targetAnglesRef.current.rotY;
    scene.add(globeGroup);

    const R = 1.32;
    const earthMat = new THREE.MeshStandardMaterial({
      color: 0x164e9f,
      emissive: new THREE.Color(0xffd275),
      emissiveIntensity: 0.82,
      roughness: 0.35,
      metalness: 0.15,
    });
    const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 88, 88), earthMat);
    globeGroup.add(earth);

    new THREE.TextureLoader().load('/assets/cinematic/earth-night-4k.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      earthMat.color.setHex(0xffffff);
      earthMat.map = tex;
      earthMat.emissiveMap = tex;
      earthMat.needsUpdate = true;
    });

    // Luminous Sapphire Atmosphere Rim
    const atmos = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.11, 48, 48),
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexShader: `
          varying vec3 vN;
          varying vec3 vP;
          void main() {
            vN = normalize(normalMatrix * normal);
            vP = normalize((modelViewMatrix * vec4(position,1.0)).xyz);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
          }
        `,
        fragmentShader: `
          varying vec3 vN;
          varying vec3 vP;
          void main() {
            float rim = pow(0.76 + dot(vN, vP), 2.6);
            gl_FragColor = vec4(0.22, 0.74, 0.98, rim * 0.85);
          }
        `,
      })
    );
    scene.add(atmos);

    // Route & Port Beacons
    const markersGroup = new THREE.Group();
    globeGroup.add(markersGroup);

    const origPos = latLngToVec3(chinaPort.lat, chinaPort.lng, R * 1.008);
    const dLat = subPortCoords?.lat ?? destPort.lat;
    const dLng = subPortCoords?.lng ?? destPort.lng;
    const destPos = latLngToVec3(dLat, dLng, R * 1.008);

    [
      { pos: origPos, hex: 0x38bdf8 },
      { pos: destPos, hex: 0xfbbf24 },
    ].forEach(({ pos, hex }) => {
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 16, 16),
        new THREE.MeshBasicMaterial({ color: hex })
      );
      pin.position.copy(pos);
      markersGroup.add(pin);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.048, 0.082, 32),
        new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      halo.position.copy(pos.clone().multiplyScalar(1.004));
      halo.lookAt(pos.clone().multiplyScalar(2));
      markersGroup.add(halo);
    });

    // Sea Route Spline
    const seaWaypoints: Array<[number, number]> =
      initialCountry === 'AE'
        ? [
            [chinaPort.lat, chinaPort.lng],
            [14.5, 114.0],
            [1.3, 103.8],
            [6.2, 79.8],
            [24.2, 58.2],
            [dLat, dLng],
          ]
        : [
            [chinaPort.lat, chinaPort.lng],
            [14.5, 114.0],
            [1.3, 103.8],
            [5.8, 80.2],
            [12.6, 43.3],
            [dLat, dLng],
          ];

    const curve = new THREE.CatmullRomCurve3(
      seaWaypoints.map(([la, ln], i) =>
        latLngToVec3(la, ln, R * (1.012 + Math.sin((i / (seaWaypoints.length - 1)) * Math.PI) * 0.06))
      )
    );
    markersGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 84, 0.011, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      )
    );

    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    markersGroup.add(pulse);

    // Drag & Wheel Zoom
    let dragging = false;
    let px = 0;
    let py = 0;
    let manualOverrideUntil = 0;

    const dom = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      px = e.clientX;
      py = e.clientY;
      manualOverrideUntil = performance.now() + 5000;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      globeGroup.rotation.y += (e.clientX - px) * 0.0055;
      globeGroup.rotation.x = Math.max(-1.1, Math.min(1.1, globeGroup.rotation.x + (e.clientY - py) * 0.0045));
      px = e.clientX;
      py = e.clientY;
      manualOverrideUntil = performance.now() + 5000;
    };
    const onUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDistRef.current = Math.max(1.95, Math.min(4.6, camDistRef.current + e.deltaY * 0.0018));
      setCamDistance(Number(camDistRef.current.toFixed(2)));
    };

    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const sec = Math.max(0, (now - t0) * 0.001);

      if (!dragging && now > manualOverrideUntil) {
        globeGroup.rotation.x += (targetAnglesRef.current.rotX - globeGroup.rotation.x) * 0.055;
        globeGroup.rotation.y += (targetAnglesRef.current.rotY - globeGroup.rotation.y) * 0.055;
      }
      camera.position.z += (camDistRef.current - camera.position.z) * 0.08;

      const u = Math.max(0, Math.min(0.9999, (sec * 0.22) % 1));
      pulse.position.copy(curve.getPointAt(u));
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dom.removeEventListener('wheel', onWheel);
      disposeThreeScene(scene, renderer);
    };
  }, [open, initialOrigin, initialCountry, subPortCoords]);

  // 2. Mount Real-World High-Zoom MapLibre GL Port Berth View (Shows exact docks in China & MENA!)
  useEffect(() => {
    if (!open || !mapMountRef.current) return;

    const targetLat =
      focusTarget === 'CHINA_PORT' ? chinaPort.lat : subPortCoords?.lat ?? destPort.lat;
    const targetLng =
      focusTarget === 'CHINA_PORT' ? chinaPort.lng : subPortCoords?.lng ?? destPort.lng;
    const targetZoom =
      focusTarget === 'CORRIDOR'
        ? 2.6
        : focusTarget === 'CHINA_PORT'
        ? chinaPort.zoom
        : subPortCoords?.zoom ?? destPort.zoom;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: mapMountRef.current,
        style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        center: [targetLng, targetLat],
        zoom: targetZoom,
        pitch: 54,
        bearing: focusTarget === 'CHINA_PORT' ? chinaPort.bearing : destPort.bearing,
        attributionControl: false,
      });
      map.on('style.load', () => {
        applyLuminousRoyalBlueMapStyle(map);
      });
    } catch {
      return;
    }

    mapInstanceRef.current = map;

    const el = document.createElement('div');
    el.style.cssText = `
      padding: 6px 10px;
      border-radius: 999px;
      background: linear-gradient(135deg, #071F4A, #1649A0);
      color: #FDE047;
      border: 2px solid #FBBF24;
      font-weight: 900;
      font-size: 11px;
      box-shadow: 0 8px 22px rgba(7, 31, 74, 0.7);
      white-space: nowrap;
    `;
    el.textContent = '⚓ VISION TERMINAL';
    markerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat([targetLng, targetLat])
      .addTo(map);

    return () => {
      markerRef.current?.remove();
      try {
        map.remove();
      } catch {}
      mapInstanceRef.current = null;
    };
  }, [open]);

  // Fly MapLibre smoothly whenever user switches China Port / Destination Port / Sub-Port!
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    if (focusTarget === 'CORRIDOR') {
      map.flyTo({ center: [76.0, 21.0], zoom: 2.5, pitch: 25, bearing: 0, duration: 1400 });
      return;
    }
    const lat = focusTarget === 'CHINA_PORT' ? chinaPort.lat : subPortCoords?.lat ?? destPort.lat;
    const lng = focusTarget === 'CHINA_PORT' ? chinaPort.lng : subPortCoords?.lng ?? destPort.lng;
    const zoom =
      focusTarget === 'CHINA_PORT' ? chinaPort.zoom : subPortCoords?.zoom ?? destPort.zoom;

    markerRef.current?.setLngLat([lng, lat]);
    map.flyTo({
      center: [lng, lat],
      zoom,
      pitch: 56,
      bearing: focusTarget === 'CHINA_PORT' ? chinaPort.bearing : destPort.bearing,
      duration: 1450,
    });
  }, [focusTarget, initialOrigin, initialCountry, subPortCoords, chinaPort, destPort]);

  if (!open || typeof document === 'undefined') return null;

  const activePortTitle =
    focusTarget === 'CHINA_PORT'
      ? lang === 'ar'
        ? chinaPort.nameAr
        : chinaPort.nameEn
      : lang === 'ar'
      ? destPort.nameAr
      : destPort.nameEn;

  const activeBerthDesc =
    focusTarget === 'CHINA_PORT'
      ? lang === 'ar'
        ? chinaPort.berthAr
        : chinaPort.berthEn
      : lang === 'ar'
      ? destPort.berthAr
      : destPort.berthEn;

  const activeLogisticsDesc =
    focusTarget === 'CHINA_PORT'
      ? lang === 'ar'
        ? chinaPort.warehouseAr
        : chinaPort.warehouseEn
      : lang === 'ar'
      ? destPort.inlandAr
      : destPort.inlandEn;

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 !mt-0 z-[130] bg-[#041432]/85 backdrop-blur-xl flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="aurora-hero-bg text-white w-full max-w-7xl rounded-[32px] border-2 border-sky-400/45 shadow-[0_30px_90px_rgba(3,16,45,0.9)] overflow-hidden flex flex-col max-h-[94vh]"
      >
        {/* Top Command Header */}
        <div className="luminous-blue-bar px-4 sm:px-7 py-3.5 border-b flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-sky-400/20 border border-sky-300/40 flex items-center justify-center text-gold-300">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-lg font-black text-white">
                {tx(
                  'مستكشف الكرة الأرضية وزووم الموانئ الواقعية (الصين ⬅ الشرق الأوسط)',
                  'Full-Screen 3D Globe & Real-World Port Terminal Zoom'
                )}
              </h2>
              <p className="text-[11px] text-sky-200">
                {tx(
                  'كبّر الكرة بالماوس أو اختر أي ميناء بالأسفل للتحليق المباشر فوق أرصفة الحاويات الحقيقية',
                  'Scroll wheel to zoom the 3D Earth or select any port below to fly directly onto its real container berths'
                )}
              </p>
            </div>
          </div>

          {/* 3 Direct Camera Zoom Targets */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFocusTarget('CHINA_PORT')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
                focusTarget === 'CHINA_PORT'
                  ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-navy-950 shadow-lg'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <CountryFlag code="CN" />
              <span>{tx('زووم ميناء الصين', 'Zoom China Port')}</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusTarget('DEST_PORT')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
                focusTarget === 'DEST_PORT'
                  ? 'bg-gradient-to-r from-gold-400 to-amber-400 text-navy-950 shadow-lg'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              <CountryFlag code={initialCountry} />
              <span>{tx('زووم ميناء الوصول هنا', 'Zoom Destination Port')}</span>
            </button>

            <button
              type="button"
              onClick={() => setFocusTarget('CORRIDOR')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition ${
                focusTarget === 'CORRIDOR'
                  ? 'bg-emerald-400 text-navy-950 shadow-lg'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              {tx('الممر البحري الكامل', 'Full Sea Corridor')}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/80 text-white transition ms-1"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Split Interactive Workspace: Left = Large Zoomable 3D Earth | Right = Real GIS Port Berths & Visuals */}
        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Col 1: Expanded Zoomable 3D Earth */}
          <div className="lg:col-span-6 rim-lit-capsule rounded-3xl p-4 flex flex-col justify-between relative min-h-[380px] sm:min-h-[470px]">
            {/* China & Destination Selectors */}
            <div className="flex flex-wrap items-center justify-between gap-2 z-10">
              <div className="flex items-center gap-1 bg-[#061A3E]/85 p-1 rounded-xl border border-sky-400/30 text-[11px]">
                {(['NINGBO', 'GUANGZHOU', 'SHENZHEN'] as const).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      onChangeOrigin(cid);
                      setFocusTarget('CHINA_PORT');
                    }}
                    className={`px-2.5 py-1 rounded-lg font-bold transition ${
                      initialOrigin === cid
                        ? 'bg-sky-400 text-navy-950 font-black'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    {cid === 'NINGBO'
                      ? tx('إيوو / نينغبو', 'Yiwu/Ningbo')
                      : cid === 'GUANGZHOU'
                      ? tx('كوانزو', 'Guangzhou')
                      : tx('شينزن', 'Shenzhen')}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 bg-[#061A3E]/85 p-1 rounded-xl border border-gold-400/30 text-[11px]">
                {(['EG', 'SA', 'AE'] as const).map((dc) => (
                  <button
                    key={dc}
                    type="button"
                    onClick={() => {
                      onChangeCountry(dc);
                      setFocusTarget('DEST_PORT');
                    }}
                    className={`px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1 ${
                      initialCountry === dc
                        ? 'bg-gold-400 text-navy-950 font-black'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <CountryFlag code={dc} />
                    <span>
                      {dc === 'EG' ? tx('مصر', 'EG') : dc === 'SA' ? tx('السعودية', 'SA') : tx('الإمارات', 'AE')}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3D Zoomable Earth Viewport */}
            <div
              ref={globeMountRef}
              className="w-full h-[300px] sm:h-[370px] cursor-grab active:cursor-grabbing my-auto"
            />

            {/* Manual Zoom + / - Controls */}
            <div className="flex items-center justify-between gap-2 z-10">
              <span className="text-[11px] text-sky-200 font-bold">
                {tx('اسحب للتدوير • عجلة الماوس للتكبير', 'Drag to rotate • Scroll wheel to zoom')}
              </span>
              <div className="flex items-center gap-1.5" dir="ltr">
                <button
                  type="button"
                  onClick={() => {
                    camDistRef.current = Math.max(1.95, camDistRef.current - 0.35);
                    setCamDistance(Number(camDistRef.current.toFixed(2)));
                  }}
                  className="p-2 rounded-xl bg-sky-400/20 hover:bg-sky-400 hover:text-navy-950 border border-sky-300/40 text-white transition"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <span className="text-[11px] font-mono text-gold-300 px-2 ltr-num">
                  {Math.round((4.6 / camDistance) * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    camDistRef.current = Math.min(4.5, camDistRef.current + 0.35);
                    setCamDistance(Number(camDistRef.current.toFixed(2)));
                  }}
                  className="p-2 rounded-xl bg-sky-400/20 hover:bg-sky-400 hover:text-navy-950 border border-sky-300/40 text-white transition"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Col 2: Real Geographic Port Terminal Map (MapLibre GL High-Zoom) + Real Terminal Data */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            {/* Live High-Zoom GIS Map of the Actual Port Docks! */}
            <div className="rim-lit-capsule rounded-3xl overflow-hidden border border-sky-300/40 relative">
              <div className="px-4 py-2.5 bg-[#07204D]/90 border-b border-sky-400/25 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-gold-300 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-sky-300" />
                  {tx('الخريطة الجغرافية الحقيقية لأرصفة الميناء:', 'Live Real-World Port Berth Map:')}
                </span>

                {focusTarget === 'DEST_PORT' && (
                  <div className="flex items-center gap-1 flex-wrap">
                    {destPort.subPorts.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => setSubPortCoords({ lat: sp.lat, lng: sp.lng, zoom: sp.zoom })}
                        className="px-2.5 py-0.5 rounded-lg bg-sky-400/20 hover:bg-gold-400 hover:text-navy-950 text-[10px] font-bold text-sky-100 border border-sky-300/30 transition"
                      >
                        {lang === 'ar' ? sp.ar : sp.en}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div ref={mapMountRef} className="w-full h-[240px] sm:h-[265px]" />
            </div>

            {/* Real Port & Vision Consolidation Warehouse Card */}
            <div className="rim-lit-card rounded-3xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-mono font-black text-sky-300 uppercase">
                    {focusTarget === 'CHINA_PORT'
                      ? 'CHINA EXPORT MEGA-TERMINAL'
                      : 'MENA DESTINATION CONTAINER PORT'}
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-white mt-0.5">
                    {activePortTitle}
                  </h3>
                </div>
                {focusTarget === 'CHINA_PORT' && (
                  <span className="px-2.5 py-1 rounded-xl bg-gold-400/20 border border-gold-400/40 text-gold-300 font-mono text-[10px] font-black shrink-0 ltr-num">
                    {chinaPort.teu}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[#061B42]/80 border border-sky-400/25 space-y-1">
                  <span className="text-[10px] text-sky-300 font-bold flex items-center gap-1">
                    <Anchor className="w-3.5 h-3.5 text-gold-400" />
                    {tx('رصيف ومحطة الحاويات المعتمدة', 'Official Container Berth')}
                  </span>
                  <p className="text-slate-100 font-semibold leading-relaxed">{activeBerthDesc}</p>
                </div>

                <div className="p-3 rounded-2xl bg-[#061B42]/80 border border-emerald-400/25 space-y-1">
                  <span className="text-[10px] text-emerald-300 font-bold flex items-center gap-1">
                    <Warehouse className="w-3.5 h-3.5 text-emerald-400" />
                    {tx('المستودع والربط اللوجستي المباشر', 'Warehouse & Inland Link')}
                  </span>
                  <p className="text-slate-100 font-semibold leading-relaxed">{activeLogisticsDesc}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-mono text-sky-200 ltr-num">
                  GPS:{' '}
                  {(focusTarget === 'CHINA_PORT'
                    ? chinaPort.lat
                    : subPortCoords?.lat ?? destPort.lat
                  ).toFixed(3)}
                  °N,{' '}
                  {(focusTarget === 'CHINA_PORT'
                    ? chinaPort.lng
                    : subPortCoords?.lng ?? destPort.lng
                  ).toFixed(3)}
                  °E
                </span>

                <Link
                  href={`/quote?country=${initialCountry}`}
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs flex items-center gap-1.5 shadow-lg"
                >
                  <span>{tx('اطلب تسعير شحنة على هذا الخط', 'Quote Shipment on This Route')}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

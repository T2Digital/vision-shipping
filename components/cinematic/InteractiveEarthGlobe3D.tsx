'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Anchor, Compass, Hand, Maximize2, Navigation, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene } from '@/lib/three-cleanup';
import CountryFlag from '@/components/ui/CountryFlag';
import GlobePortZoomModal from './GlobePortZoomModal';

export type ChinaHubId = 'NINGBO' | 'GUANGZHOU' | 'SHENZHEN';
export type DestCountryId = 'EG' | 'SA' | 'AE';

interface InteractiveEarthGlobe3DProps {
  activeWorld: 'FREIGHT' | 'MARKET';
  selectedCountry: DestCountryId;
  onSelectCountry?: (code: DestCountryId) => void;
}

const CHINA_ORIGINS: Record<
  ChinaHubId,
  { lat: number; lng: number; ar: string; en: string; zh: string }
> = {
  NINGBO: {
    lat: 29.868,
    lng: 121.544,
    ar: 'إيوو / نينغبو',
    en: 'Yiwu / Ningbo',
    zh: '义乌 / 宁波港',
  },
  GUANGZHOU: {
    lat: 23.129,
    lng: 113.264,
    ar: 'كوانزو',
    en: 'Guangzhou',
    zh: '广州港',
  },
  SHENZHEN: {
    lat: 22.543,
    lng: 114.057,
    ar: 'شينزن',
    en: 'Shenzhen',
    zh: '深圳盐田港',
  },
};

const DEST_HUBS: Record<
  DestCountryId,
  {
    lat: number;
    lng: number;
    portAr: string;
    portEn: string;
    transitAr: string;
    transitEn: string;
    focusLng: number;
    waypoints: Array<[number, number]>;
  }
> = {
  EG: {
    lat: 29.966,
    lng: 32.55,
    portAr: 'ميناء السخنة / الإسكندرية',
    portEn: 'Sokhna / Alexandria Port',
    transitAr: '16–20 يوم بحري',
    transitEn: '16–20 Days Transit',
    focusLng: 72,
    waypoints: [
      [14.5, 114.0], // South China Sea
      [1.3, 103.8], // Strait of Malacca
      [5.8, 80.2], // South of Sri Lanka
      [11.8, 51.5], // Gulf of Aden
      [12.6, 43.3], // Bab el-Mandeb
      [21.5, 38.0], // Red Sea
      [29.966, 32.55], // Suez / Sokhna
    ],
  },
  SA: {
    lat: 21.485,
    lng: 39.192,
    portAr: 'ميناء جدة الإسلامي',
    portEn: 'Jeddah Islamic Port',
    transitAr: '14–18 يوم بحري',
    transitEn: '14–18 Days Transit',
    focusLng: 75,
    waypoints: [
      [14.5, 114.0],
      [1.3, 103.8],
      [5.8, 80.2],
      [11.8, 51.5],
      [12.6, 43.3],
      [21.485, 39.192], // Jeddah
    ],
  },
  AE: {
    lat: 25.011,
    lng: 55.061,
    portAr: 'ميناء جبل علي - دبي',
    portEn: 'Jebel Ali Port, Dubai',
    transitAr: '12–15 يوم بحري',
    transitEn: '12–15 Days Transit',
    focusLng: 82,
    waypoints: [
      [14.5, 114.0],
      [1.3, 103.8],
      [6.2, 79.8],
      [16.5, 63.0], // Arabian Sea
      [24.2, 58.2], // Gulf of Oman
      [26.3, 56.3], // Strait of Hormuz
      [25.011, 55.061], // Jebel Ali
    ],
  },
};

function latLngToSphere(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = ((lng + 180) * Math.PI) / 180;
  const theta = ((90 - lat) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.cos(phi) * Math.sin(theta),
    radius * Math.cos(theta),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

export default function InteractiveEarthGlobe3D({
  activeWorld,
  selectedCountry,
  onSelectCountry,
}: InteractiveEarthGlobe3DProps) {
  const { tx, lang } = useTranslation();
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedOrigin, setSelectedOrigin] = useState<ChinaHubId>('NINGBO');
  const [isGrabbing, setIsGrabbing] = useState(false);
  const [webglOk, setWebglOk] = useState(true);
  const [zoomModalOpen, setZoomModalOpen] = useState(false);
  const camDistRef = useRef<number>(4.25);

  const originRef = useRef<ChinaHubId>(selectedOrigin);
  const destRef = useRef<DestCountryId>(selectedCountry);
  const worldRef = useRef(activeWorld);
  const rebuildRouteRef = useRef<(() => void) | null>(null);
  const targetRotYRef = useRef<number>(-Math.PI / 2 - (72 * Math.PI) / 180);

  useEffect(() => {
    originRef.current = selectedOrigin;
    destRef.current = selectedCountry;
    worldRef.current = activeWorld;
    const focusLng = DEST_HUBS[selectedCountry].focusLng;
    targetRotYRef.current = -Math.PI / 2 - (focusLng * Math.PI) / 180;
    rebuildRouteRef.current?.();
  }, [selectedOrigin, selectedCountry, activeWorld]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglOk(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.85));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.22, camDistRef.current);
    camera.lookAt(0, 0, 0);

    // Rich Dual Maritime Lighting (Moonlight Cyan + Warm City/Port Gold)
    scene.add(new THREE.AmbientLight(0x8bb8ff, 1.35));
    const keyLight = new THREE.DirectionalLight(0xfff1c9, 1.85);
    keyLight.position.set(4, 3, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    rimLight.position.set(-5, 2, -3);
    scene.add(rimLight);

    // Master Globe Group (rotates smoothly + responds to user drag in X and Y!)
    const globeGroup = new THREE.Group();
    globeGroup.rotation.x = 0.22;
    globeGroup.rotation.y = targetRotYRef.current;
    scene.add(globeGroup);

    const RADIUS = 1.36;
    const segs = isMobile ? 48 : 80;

    // Instant Procedural Royal-Blue Fallback Texture while 4K Night-Lights loads
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = 512;
    fallbackCanvas.height = 256;
    const fCtx = fallbackCanvas.getContext('2d');
    if (fCtx) {
      const grad = fCtx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#071b3d');
      grad.addColorStop(0.5, '#0a2756');
      grad.addColorStop(1, '#05142e');
      fCtx.fillStyle = grad;
      fCtx.fillRect(0, 0, 512, 256);
    }
    const fallbackTex = new THREE.CanvasTexture(fallbackCanvas);
    fallbackTex.colorSpace = THREE.SRGBColorSpace;

    const earthMat = new THREE.MeshStandardMaterial({
      map: fallbackTex,
      emissiveMap: fallbackTex,
      emissive: new THREE.Color(0xffd275),
      emissiveIntensity: 0.72,
      roughness: 0.38,
      metalness: 0.18,
    });

    const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, segs, segs), earthMat);
    globeGroup.add(earthMesh);

    // Load Bespoke Nano Banana 4K Night-Lights & Cyan Coastline Texture
    const texLoader = new THREE.TextureLoader();
    texLoader.load('/assets/cinematic/earth-night-4k.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      earthMat.map = tex;
      earthMat.emissiveMap = tex;
      earthMat.needsUpdate = true;
    });

    // Subtle Holographic Geodesic Wireframe Veil
    const wireMesh = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.004, 32, 20),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.055,
      })
    );
    globeGroup.add(wireMesh);

    // Custom GLSL Fresnel Glass & Atmosphere Halo Shader (Reacts to Drag Kinetic Energy!)
    const atmosphereMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColorInner: { value: new THREE.Color(0x38bdf8) },
        uColorOuter: { value: new THREE.Color(0xf59e0b) },
        uEnergy: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPositionNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPositionNormal = normalize((modelViewMatrix * vec4(position, 1.0)).xyz);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.04);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorInner;
        uniform vec3 uColorOuter;
        uniform float uEnergy;
        varying vec3 vNormal;
        varying vec3 vPositionNormal;
        void main() {
          float rim = pow(0.76 + dot(vNormal, vPositionNormal), 2.8);
          vec3 col = mix(uColorInner, uColorOuter, uEnergy * 0.45);
          gl_FragColor = vec4(col, rim * (0.78 + uEnergy * 0.35));
        }
      `,
    });
    const atmosphereMesh = new THREE.Mesh(
      new THREE.SphereGeometry(RADIUS * 1.13, 48, 48),
      atmosphereMat
    );
    scene.add(atmosphereMesh);

    // Tilted Orbital Trade Halo Ring
    const orbitalRing = new THREE.Mesh(
      new THREE.TorusGeometry(RADIUS * 1.24, 0.005, 12, 96),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.25,
      })
    );
    orbitalRing.rotation.x = Math.PI * 0.41;
    orbitalRing.rotation.y = 0.25;
    scene.add(orbitalRing);

    // Dynamic Route & Beacons Group inside globeGroup
    const routeGroup = new THREE.Group();
    globeGroup.add(routeGroup);

    let activeCurve: THREE.CatmullRomCurve3 | null = null;
    let vesselPulseMesh: THREE.Mesh | null = null;
    let pulseTrailMeshes: THREE.Mesh[] = [];
    let routeTubeMat: THREE.MeshBasicMaterial | null = null;
    let routeGlowMat: THREE.MeshBasicMaterial | null = null;
    let pulseRings: THREE.Mesh[] = [];

    const buildActiveCorridor = () => {
      // Clean previous route geometries
      while (routeGroup.children.length > 0) {
        const child: any = routeGroup.children[0];
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m: any) => m.dispose?.());
        }
        routeGroup.remove(child);
      }
      pulseRings = [];
      pulseTrailMeshes = [];

      const orig = CHINA_ORIGINS[originRef.current];
      const dest = DEST_HUBS[destRef.current];
      const isMarket = worldRef.current === 'MARKET';
      const primaryHex = isMarket ? 0x34d399 : 0xfbbf24;
      const secondaryHex = 0x38bdf8;

      // Render All 3 China Port Nodes + All 3 MENA Port Nodes
      Object.entries(CHINA_ORIGINS).forEach(([id, hub]) => {
        const isSelected = id === originRef.current;
        const pos = latLngToSphere(hub.lat, hub.lng, RADIUS * 1.008);
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(isSelected ? 0.036 : 0.02, 16, 16),
          new THREE.MeshBasicMaterial({ color: isSelected ? 0xffffff : 0x7dd3fc })
        );
        dot.position.copy(pos);
        routeGroup.add(dot);

        if (isSelected) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.045, 0.072, 28),
            new THREE.MeshBasicMaterial({
              color: secondaryHex,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.9,
            })
          );
          ring.position.copy(pos.clone().multiplyScalar(1.004));
          ring.lookAt(pos.clone().multiplyScalar(2));
          routeGroup.add(ring);
          pulseRings.push(ring);
        }
      });

      Object.entries(DEST_HUBS).forEach(([id, hub]) => {
        const isSelected = id === destRef.current;
        const pos = latLngToSphere(hub.lat, hub.lng, RADIUS * 1.008);
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(isSelected ? 0.042 : 0.022, 16, 16),
          new THREE.MeshBasicMaterial({ color: isSelected ? primaryHex : 0x94a3b8 })
        );
        dot.position.copy(pos);
        routeGroup.add(dot);

        if (isSelected) {
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.052, 0.086, 28),
            new THREE.MeshBasicMaterial({
              color: primaryHex,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.95,
            })
          );
          ring.position.copy(pos.clone().multiplyScalar(1.005));
          ring.lookAt(pos.clone().multiplyScalar(2));
          routeGroup.add(ring);
          pulseRings.push(ring);
        }
      });

      // Build Realistic Sea Corridor Curve (Elevated gently off ocean surface so it never clips land)
      const rawLatLngs: Array<[number, number]> = [[orig.lat, orig.lng], ...dest.waypoints];
      const curvePoints = rawLatLngs.map(([lat, lng], idx) => {
        const t = idx / (rawLatLngs.length - 1);
        const arch = Math.sin(t * Math.PI) * 0.085;
        return latLngToSphere(lat, lng, RADIUS * (1.012 + arch));
      });

      activeCurve = new THREE.CatmullRomCurve3(curvePoints, false, 'catmullrom', 0.35);

      // Core Bright Gold/Emerald Shipping Tube
      routeTubeMat = new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.95,
      });
      const coreTube = new THREE.Mesh(
        new THREE.TubeGeometry(activeCurve, 84, 0.011, 8, false),
        routeTubeMat
      );
      routeGroup.add(coreTube);

      // Outer Additive Cyan/Gold Halo Tube (Reacts to Globe Motion!)
      routeGlowMat = new THREE.MeshBasicMaterial({
        color: isMarket ? 0x10b981 : 0x38bdf8,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
      });
      const haloTube = new THREE.Mesh(
        new THREE.TubeGeometry(activeCurve, 84, 0.028, 8, false),
        routeGlowMat
      );
      routeGroup.add(haloTube);

      // High-Arc Express Air/Data Trade Filaments (for extra cinematic depth like the reference)
      const midLat = (orig.lat + dest.lat) * 0.5 + 10;
      const midLng = (orig.lng + dest.lng) * 0.5;
      const highArc = new THREE.QuadraticBezierCurve3(
        latLngToSphere(orig.lat, orig.lng, RADIUS * 1.01),
        latLngToSphere(midLat, midLng, RADIUS * 1.32),
        latLngToSphere(dest.lat, dest.lng, RADIUS * 1.01)
      );
      const highArcLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(highArc.getPoints(56)),
        new THREE.LineBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0.38,
        })
      );
      routeGroup.add(highArcLine);

      // Animated Vessel Light Pulse + Comet Tail along the Sea Corridor
      vesselPulseMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 14, 14),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      routeGroup.add(vesselPulseMesh);

      for (let i = 1; i <= 5; i++) {
        const tail = new THREE.Mesh(
          new THREE.SphereGeometry(0.024 * (1 - i * 0.14), 10, 10),
          new THREE.MeshBasicMaterial({
            color: primaryHex,
            transparent: true,
            opacity: 0.78 - i * 0.13,
            blending: THREE.AdditiveBlending,
          })
        );
        routeGroup.add(tail);
        pulseTrailMeshes.push(tail);
      }
    };

    rebuildRouteRef.current = buildActiveCorridor;
    buildActiveCorridor();

    // Full Interactive Drag-to-Rotate in ANY Direction + Kinetic Illumination Boost
    let dragging = false;
    let prevX = 0;
    let prevY = 0;
    let velX = 0;
    let velY = 0;
    let kineticEnergy = 0;
    let lastUserDragAt = 0;

    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      setIsGrabbing(true);
      prevX = e.clientX;
      prevY = e.clientY;
      lastUserDragAt = performance.now();
      dom.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      velY = dx * 0.0065;
      velX = dy * 0.005;
      globeGroup.rotation.y += velY;
      globeGroup.rotation.x = Math.max(-0.85, Math.min(0.95, globeGroup.rotation.x + velX));
      kineticEnergy = Math.min(1.0, kineticEnergy + (Math.abs(dx) + Math.abs(dy)) * 0.018);
      lastUserDragAt = performance.now();
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      setIsGrabbing(false);
      try {
        dom.releasePointerCapture?.(e.pointerId);
      } catch {}
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const startTime = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const elapsed = Math.max(0, (now - startTime) * 0.001);

      if (!dragging) {
        // Apply rotational inertia after release, then smoothly orbit around active corridor
        velX *= 0.92;
        velY *= 0.92;
        globeGroup.rotation.y += velY;
        globeGroup.rotation.x = Math.max(-0.85, Math.min(0.95, globeGroup.rotation.x + velX));

        const idleSinceDrag = now - lastUserDragAt;
        if (idleSinceDrag > 2600) {
          // Continuous gentle rotation around axis + focus corridor breathing
          const desiredY = targetRotYRef.current + Math.sin(elapsed * 0.38) * 0.24;
          globeGroup.rotation.y += (desiredY - globeGroup.rotation.y) * 0.025;
          globeGroup.rotation.x += (0.22 - globeGroup.rotation.x) * 0.025;
        } else {
          globeGroup.rotation.y += 0.0015;
        }
      }

      kineticEnergy *= 0.94;
      camera.position.z += (camDistRef.current - camera.position.z) * 0.09;
      atmosphereMat.uniforms.uEnergy.value = kineticEnergy;
      orbitalRing.rotation.z = elapsed * 0.12;

      // Route illumination reacts to globe rotation & user interaction!
      if (routeGlowMat) {
        routeGlowMat.opacity = 0.32 + Math.sin(elapsed * 3.2) * 0.1 + kineticEnergy * 0.45;
      }
      if (routeTubeMat) {
        routeTubeMat.opacity = 0.88 + kineticEnergy * 0.12;
      }

      // Animate pulsing port rings
      pulseRings.forEach((ring, idx) => {
        const s = 1 + ((elapsed * 0.9 + idx * 0.5) % 1) * 0.85;
        ring.scale.set(s, s, 1);
        (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(
          0.12,
          1 - ((elapsed * 0.9 + idx * 0.5) % 1)
        );
      });

      // Sail the live cargo light pulse from China -> Destination along the 3D maritime spline
      if (activeCurve && vesselPulseMesh) {
        const speed = 0.22 + kineticEnergy * 0.25;
        const progress = Math.max(0, Math.min(0.9999, (((elapsed * speed) % 1) + 1) % 1));
        const pPos = activeCurve.getPointAt(progress);
        if (pPos) vesselPulseMesh.position.copy(pPos);
        pulseTrailMeshes.forEach((tail, idx) => {
          const tp = Math.max(
            0,
            Math.min(0.9999, (((progress - (idx + 1) * 0.022) % 1) + 1) % 1)
          );
          const tPos = activeCurve!.getPointAt(tp);
          if (tPos) tail.position.copy(tPos);
        });
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      fallbackTex.dispose();
      disposeThreeScene(scene, renderer);
    };
  }, []);

  const origMeta = CHINA_ORIGINS[selectedOrigin];
  const destMeta = DEST_HUBS[selectedCountry];

  return (
    <div className="relative w-full h-[380px] sm:h-[450px] lg:h-[490px] flex flex-col items-center justify-center select-none">
      {/* Dual Luminous Sapphire & Gold Backlight Halo */}
      <div
        className={`pointer-events-none absolute w-[290px] h-[290px] sm:w-[370px] sm:h-[370px] rounded-full blur-3xl opacity-45 transition-colors duration-700 ${
          activeWorld === 'MARKET'
            ? 'bg-gradient-to-tr from-sky-500 via-emerald-400 to-gold-400'
            : 'bg-gradient-to-tr from-blue-600 via-sky-400 to-gold-400'
        }`}
      />

      {/* Top Interactive Origin (China Ports) Pill Selector + Full-Screen Port Zoom Button */}
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-1.5 mb-1">
        <div className="rim-lit-capsule px-2.5 py-1.5 rounded-2xl flex items-center gap-1.5 text-[10px] sm:text-[11px]">
          <span className="text-gold-300 font-black flex items-center gap-1 px-1">
            <CountryFlag code="CN" />
            <span>{tx('ميناء الانطلاق:', 'China Origin:', '起运港:')}</span>
          </span>
          {(['NINGBO', 'GUANGZHOU', 'SHENZHEN'] as const).map((cid) => {
            const active = selectedOrigin === cid;
            const label =
              lang === 'en'
                ? CHINA_ORIGINS[cid].en
                : lang === 'zh'
                ? CHINA_ORIGINS[cid].zh
                : CHINA_ORIGINS[cid].ar;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => setSelectedOrigin(cid)}
                className={`px-2.5 py-1 rounded-xl font-bold transition-all ${
                  active
                    ? 'bg-sky-400 text-navy-950 font-black shadow-[0_0_14px_rgba(56,189,248,0.65)]'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setZoomModalOpen(true)}
          className="px-3 py-1.5 rounded-2xl bg-gradient-to-r from-gold-400 to-amber-500 hover:from-gold-300 hover:to-amber-400 text-navy-950 font-black text-[11px] shadow-[0_0_20px_rgba(245,158,11,0.5)] flex items-center gap-1.5 transition active:scale-95"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>{tx('تكبير الكرة وزووم الموانئ', 'Expand & Zoom Real Ports')}</span>
        </button>
      </div>

      {/* Main 3D Textured Glass Earth Canvas */}
      {webglOk ? (
        <div
          ref={mountRef}
          className={`w-full max-w-[430px] h-[300px] sm:h-[360px] relative z-10 ${
            isGrabbing ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            WebkitMaskImage:
              'radial-gradient(closest-side at center, black 82%, rgba(0,0,0,0.6) 93%, transparent 100%)',
            maskImage:
              'radial-gradient(closest-side at center, black 82%, rgba(0,0,0,0.6) 93%, transparent 100%)',
          }}
        />
      ) : (
        <div className="w-64 h-64 rounded-full bg-gradient-to-br from-sky-900 via-navy-950 to-black border-2 border-sky-400/50 shadow-2xl flex items-center justify-center text-center p-6">
          <div className="space-y-1">
            <Compass className="w-8 h-8 text-gold-400 mx-auto animate-spin" />
            <div className="text-xs font-black text-white">
              {lang === 'ar' ? origMeta.ar : origMeta.en} ➔{' '}
              {lang === 'ar' ? destMeta.portAr : destMeta.portEn}
            </div>
          </div>
        </div>
      )}

      {/* Live Active Route Telemetry Pill + Destination Country Switcher */}
      <div className="relative z-20 flex flex-col items-center gap-2 -mt-2">
        <div className="px-3.5 py-1 rounded-full bg-navy-950/85 backdrop-blur-md border border-sky-400/35 text-[10px] sm:text-[11px] text-sky-200 font-bold flex items-center gap-2 shadow-lg">
          <Navigation className="w-3 h-3 text-gold-400 animate-pulse shrink-0" />
          <span>
            {lang === 'ar' ? origMeta.ar : origMeta.en} ➔{' '}
            <strong className="text-gold-300">
              {lang === 'ar' ? destMeta.portAr : destMeta.portEn}
            </strong>{' '}
            • <span className="text-emerald-300">{lang === 'ar' ? destMeta.transitAr : destMeta.transitEn}</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-400 border-s border-white/15 ps-2">
            <Hand className="w-3 h-3 text-sky-400" />
            {tx('اسحب لتدوير الكرة 360°', 'Drag 360°')}
          </span>
        </div>

        {/* Interactive Destination Country Selector Pills */}
        <div className="rim-lit-capsule px-2.5 py-1.5 rounded-2xl flex items-center gap-1.5 shadow-2xl">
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
                onClick={() => onSelectCountry?.(hub.code)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-gold-400 via-amber-400 to-gold-500 text-navy-950 shadow-[0_0_20px_rgba(245,158,11,0.55)] scale-105 font-black'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                <CountryFlag code={hub.code} className="w-4 h-3" />
                <span>{hub.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      {/* Floating Quick + / - Zoom Pills on Hero Globe */}
      <div className="absolute end-2 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => {
            camDistRef.current = Math.max(2.45, camDistRef.current - 0.45);
          }}
          title={tx('تقريب الكرة', 'Zoom In Globe')}
          className="p-2 rounded-xl rim-lit-capsule text-sky-200 hover:text-gold-300 transition"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => {
            camDistRef.current = Math.min(4.8, camDistRef.current + 0.45);
          }}
          title={tx('تبعيد الكرة', 'Zoom Out Globe')}
          className="p-2 rounded-xl rim-lit-capsule text-sky-200 hover:text-gold-300 transition"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoomModalOpen(true)}
          title={tx('ملء الشاشة وزووم الموانئ', 'Full-Screen Port Zoom')}
          className="p-2 rounded-xl bg-gold-400 text-navy-950 font-black shadow-lg hover:bg-gold-300 transition"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Full-Screen 3D Globe & Real-World China/MENA Port Berth Zoom Theatre */}
      <GlobePortZoomModal
        open={zoomModalOpen}
        onClose={() => setZoomModalOpen(false)}
        initialOrigin={selectedOrigin}
        initialCountry={selectedCountry}
        onChangeOrigin={(o) => setSelectedOrigin(o)}
        onChangeCountry={(c) => onSelectCountry?.(c)}
      />
    </div>
  );
}

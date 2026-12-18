'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene } from '@/lib/three-cleanup';

interface TradeGlobe3DProps {
  activeWorld: 'FREIGHT' | 'MARKET';
  selectedCountry: 'EG' | 'SA' | 'AE';
  onSelectCountry?: (code: 'EG' | 'SA' | 'AE') => void;
}

// Geographical coordinates (Lat, Lng) for China Hubs and MENA Destinations
const HUBS = {
  YIWU: { lat: 29.3, lng: 120.07, label: 'إيوو / نينغبو 🇨🇳' },
  GUANGZHOU: { lat: 23.12, lng: 113.26, label: 'كوانزو / شينزن 🇨🇳' },
  EG: { lat: 30.8, lng: 30.8, label: 'مصر (السخنة / الإسكندرية) 🇪🇬' },
  SA: { lat: 21.5, lng: 39.2, label: 'السعودية (جدة / الدمام) 🇸🇦' },
  AE: { lat: 25.0, lng: 55.1, label: 'الإمارات (جبل علي - دبي) 🇦🇪' },
};

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

export default function TradeGlobe3D({
  activeWorld,
  selectedCountry,
  onSelectCountry,
}: TradeGlobe3DProps) {
  const { tx } = useTranslation();
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglReady, setWebglReady] = useState(true);
  const worldRef = useRef(activeWorld);
  const countryRef = useRef(selectedCountry);

  useEffect(() => {
    worldRef.current = activeWorld;
    countryRef.current = selectedCountry;
  }, [activeWorld, selectedCountry]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch {
      setWebglReady(false);
      return;
    }

    const width = container.clientWidth || 380;
    const height = container.clientHeight || 380;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglReady(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 5.4);

    // Ambient + Specular Directional Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const goldLight = new THREE.PointLight(0xfbbf24, 2.6, 20);
    goldLight.position.set(4, 3, 5);
    scene.add(goldLight);

    const cyanLight = new THREE.PointLight(0x38bdf8, 1.8, 20);
    cyanLight.position.set(-5, -2, 4);
    scene.add(cyanLight);

    // Root Rotating Group focused initially on Asia-MENA corridor (Longitude ~75°E, Latitude ~25°N)
    const globeGroup = new THREE.Group();
    globeGroup.rotation.y = -2.35;
    globeGroup.rotation.x = 0.35;
    scene.add(globeGroup);

    const RADIUS = 1.72;

    // 1. Deep Maritime Ocean Sphere
    const globeGeo = new THREE.SphereGeometry(RADIUS, 48, 48);
    const globeMat = new THREE.MeshPhongMaterial({
      color: 0x081932,
      emissive: 0x040d1c,
      specular: 0x1e40af,
      shininess: 35,
      transparent: true,
      opacity: 0.96,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    globeGroup.add(globeMesh);

    // 2. Holographic Latitude/Longitude Wireframe Grid
    const wireGeo = new THREE.SphereGeometry(RADIUS + 0.008, 28, 20);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    globeGroup.add(wireMesh);

    // 3. Outer Orbital Halo Ring
    const ringGeo = new THREE.RingGeometry(RADIUS + 0.25, RADIUS + 0.275, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });
    const orbitalRing = new THREE.Mesh(ringGeo, ringMat);
    orbitalRing.rotation.x = Math.PI / 2.3;
    orbitalRing.rotation.y = 0.3;
    scene.add(orbitalRing);

    // 4. Starfield / Trade Data Particles around Globe
    const starsCount = 160;
    const starPositions = new Float32Array(starsCount * 3);
    for (let i = 0; i < starsCount; i++) {
      const r = 2.4 + Math.random() * 1.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starsMat = new THREE.PointsMaterial({
      color: 0xfcd34d,
      size: 0.035,
      transparent: true,
      opacity: 0.65,
    });
    const starField = new THREE.Points(starsGeo, starsMat);
    scene.add(starField);

    // 5. Port Beacons (China Origins + EG, SA, AE Destinations)
    const beaconMeshes: Record<string, THREE.Mesh> = {};
    Object.entries(HUBS).forEach(([key, hub]) => {
      const pos = latLngToVector3(hub.lat, hub.lng, RADIUS + 0.02);
      const isChina = key === 'YIWU' || key === 'GUANGZHOU';
      const dotGeo = new THREE.SphereGeometry(isChina ? 0.055 : 0.065, 16, 16);
      const dotMat = new THREE.MeshBasicMaterial({
        color: isChina ? 0x38bdf8 : 0xfbbf24,
      });
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.copy(pos);
      globeGroup.add(dot);
      beaconMeshes[key] = dot;

      // Pulsing Halo Disk at Port
      const pulseGeo = new THREE.RingGeometry(0.07, 0.12, 24);
      const pulseMat = new THREE.MeshBasicMaterial({
        color: isChina ? 0x38bdf8 : 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6,
      });
      const pulse = new THREE.Mesh(pulseGeo, pulseMat);
      pulse.position.copy(pos);
      pulse.lookAt(pos.clone().multiplyScalar(2));
      globeGroup.add(pulse);
    });

    // 6. Glowing 3D Shipping & Sourcing Arcs from China -> EG, SA, AE + Moving Cargo Vessels
    interface TradeRouteArc {
      destKey: 'EG' | 'SA' | 'AE';
      curve: THREE.QuadraticBezierCurve3;
      lineMat: THREE.LineBasicMaterial;
      cargoShip: THREE.Mesh;
      progress: number;
      speed: number;
    }

    const routes: TradeRouteArc[] = [];
    const routePairs: Array<{ from: 'YIWU' | 'GUANGZHOU'; to: 'EG' | 'SA' | 'AE'; altitude: number; speed: number }> = [
      { from: 'YIWU', to: 'EG', altitude: 0.58, speed: 0.0038 },
      { from: 'GUANGZHOU', to: 'SA', altitude: 0.48, speed: 0.0044 },
      { from: 'GUANGZHOU', to: 'AE', altitude: 0.4, speed: 0.0052 },
      { from: 'YIWU', to: 'SA', altitude: 0.52, speed: 0.0033 },
    ];

    routePairs.forEach((pair, idx) => {
      const start = latLngToVector3(HUBS[pair.from].lat, HUBS[pair.from].lng, RADIUS + 0.02);
      const end = latLngToVector3(HUBS[pair.to].lat, HUBS[pair.to].lng, RADIUS + 0.02);
      const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + pair.altitude);

      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const points = curve.getPoints(56);
      const arcGeo = new THREE.BufferGeometry().setFromPoints(points);
      const lineMat = new THREE.LineBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.75,
      });
      const arcLine = new THREE.Line(arcGeo, lineMat);
      globeGroup.add(arcLine);

      // Glowing 3D Cargo Capsule / Vessel moving along the arc
      const shipGeo = new THREE.BoxGeometry(0.08, 0.045, 0.14);
      const shipMat = new THREE.MeshPhongMaterial({
        color: 0xfcd34d,
        emissive: 0xd97706,
        emissiveIntensity: 0.7,
      });
      const cargoShip = new THREE.Mesh(shipGeo, shipMat);
      globeGroup.add(cargoShip);

      routes.push({
        destKey: pair.to,
        curve,
        lineMat,
        cargoShip,
        progress: (idx * 0.27) % 1,
        speed: pair.speed,
      });
    });

    // Interactive Drag / Touch Rotation
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    let velocityY = 0.0018;

    const onPointerDown = (clientX: number, clientY: number) => {
      isDragging = true;
      prevX = clientX;
      prevY = clientY;
    };

    const onPointerMove = (clientX: number, clientY: number) => {
      if (!isDragging) return;
      const dx = clientX - prevX;
      const dy = clientY - prevY;
      globeGroup.rotation.y += dx * 0.006;
      globeGroup.rotation.x = Math.max(-0.5, Math.min(0.8, globeGroup.rotation.x + dy * 0.004));
      velocityY = dx * 0.0005;
      prevX = clientX;
      prevY = clientY;
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    const handleMouseDown = (e: MouseEvent) => onPointerDown(e.clientX, e.clientY);
    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    };

    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', onPointerUp);
    dom.addEventListener('touchstart', handleTouchStart, { passive: true });
    dom.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    // Animation Loop
    let frameId: number;
    let clock = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      clock += 0.02;

      // Gentle auto-oscillation around the China-MENA trade belt when not dragging
      if (!isDragging) {
        const targetY =
          countryRef.current === 'AE' ? -2.48 : countryRef.current === 'SA' ? -2.38 : -2.28;
        globeGroup.rotation.y += (targetY + Math.sin(clock * 0.45) * 0.18 - globeGroup.rotation.y) * 0.03 + velocityY * 0.1;
        velocityY *= 0.95;
      }

      // Shift Atmosphere Theme between FREIGHT (Deep Ocean Cyan/Gold) & MARKET (Emerald/Royal Gold)
      const isMarket = worldRef.current === 'MARKET';
      wireMat.color.setHex(isMarket ? 0x34d399 : 0xd4af37);
      orbitalRing.rotation.z += 0.003;
      starField.rotation.y -= 0.0008;

      // Animate Cargo Capsules along Bezier Trade Arcs
      routes.forEach((r) => {
        const isSelected = r.destKey === countryRef.current;
        r.lineMat.opacity = isSelected ? 0.95 : 0.28;
        r.lineMat.color.setHex(isSelected ? (isMarket ? 0x34d399 : 0xfcd34d) : 0x64748b);

        r.progress = (r.progress + (isSelected ? r.speed * 1.35 : r.speed * 0.7)) % 1;
        const pos = r.curve.getPointAt(r.progress);
        const nextPos = r.curve.getPointAt(Math.min(1, r.progress + 0.02));
        r.cargoShip.position.copy(pos);
        r.cargoShip.lookAt(nextPos);
        const scale = isSelected ? 1.25 : 0.75;
        r.cargoShip.scale.set(scale, scale, scale);
      });

      // Highlight selected country beacon
      (['EG', 'SA', 'AE'] as const).forEach((code) => {
        const mesh = beaconMeshes[code];
        if (mesh) {
          const s = code === countryRef.current ? 1.4 + Math.sin(clock * 3) * 0.2 : 0.9;
          mesh.scale.set(s, s, s);
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('webglcontextlost', handleContextLost);
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', onPointerUp);
      dom.removeEventListener('touchstart', handleTouchStart);
      dom.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', onPointerUp);
      disposeThreeScene(scene, renderer);
    };
  }, [webglReady]);

  // Resilient 2D-Canvas 3D Projection Fallback if WebGL is disabled/lost
  const fallbackCanvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (webglReady) return;
    const cvs = fallbackCanvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    let raf: number;
    let rot = -1.2;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const w = (cvs.width = cvs.clientWidth || 380);
      const h = (cvs.height = cvs.clientHeight || 380);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.36;
      rot += 0.008;

      const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      grad.addColorStop(0, '#102A54');
      grad.addColorStop(1, '#040B16');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(212,175,55,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // 3D Longitude meridians
      for (let i = 0; i < 6; i++) {
        const rx = Math.abs(Math.cos(rot + (i * Math.PI) / 6)) * r;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(2, rx), r, 0, 0, Math.PI * 2);
        ctx.strokeStyle = worldRef.current === 'MARKET' ? 'rgba(52,211,153,0.22)' : 'rgba(212,175,55,0.22)';
        ctx.stroke();
      }
      // Animated Shipping Arc China -> MENA
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.55, cy - r * 0.15);
      ctx.quadraticCurveTo(cx, cy - r * 0.85, cx - r * 0.45, cy - r * 0.2);
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [webglReady]);

  return (
    <div className="relative w-full h-[300px] sm:h-[380px] lg:h-[430px] select-none">
      {/* Interactive 3D Canvas Mount */}
      {webglReady ? (
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          title={tx('اسحب لتدوير الكرة الأرضية الملاحية ثلاثية الأبعاد', 'Drag to rotate interactive 3D Maritime Globe', '拖动旋转3D航运地球')}
        />
      ) : (
        <canvas
          ref={fallbackCanvasRef}
          className="w-full h-full block"
        />
      )}

      {/* Interactive Country Hub Pills Overlaid on 3D Scene */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-navy-950/85 backdrop-blur-xl px-2.5 py-1.5 rounded-2xl border border-gold-500/30 shadow-2xl">
        {(
          [
            { code: 'EG', flag: '🇪🇬', name: tx('مصر', 'Egypt', '埃及') },
            { code: 'SA', flag: '🇸🇦', name: tx('السعودية', 'Saudi Arabia', '沙特') },
            { code: 'AE', flag: '🇦🇪', name: tx('الإمارات', 'UAE', '阿联酋') },
          ] as const
        ).map((hub) => {
          const active = selectedCountry === hub.code;
          return (
            <button
              key={hub.code}
              type="button"
              onClick={() => onSelectCountry?.(hub.code)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950 shadow-md scale-105 font-black'
                  : 'text-slate-300 hover:text-white hover:bg-navy-800/70'
              }`}
            >
              <span>{hub.flag}</span>
              <span>{hub.name}</span>
            </button>
          );
        })}
      </div>

      {/* Top-right 3D Telemetry Tag */}
      <div className="absolute top-2 right-2 bg-navy-900/75 backdrop-blur-md border border-navy-700/80 px-2.5 py-1 rounded-xl text-[10px] text-slate-300 flex items-center gap-1.5 pointer-events-none">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
        <span>{tx('محاكاة 3D حية • اسحب للتدوير', 'Live 3D Globe • Drag to Rotate', '3D实时地球 • 拖动旋转')}</span>
      </div>
    </div>
  );
}

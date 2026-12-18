'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, RotateCw, Ship } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene } from '@/lib/three-cleanup';

interface VesselOceanTwin3DProps {
  currentStageIndex?: number;
  vesselName?: string;
  trackingNumber?: string;
  shippingMode?: string;
}

export default function VesselOceanTwin3D({
  currentStageIndex = 7,
  vesselName = 'COSCO SHIPPING GEMINI',
  trackingNumber = 'VS-2026-1001',
  shippingMode = 'FCL',
}: VesselOceanTwin3DProps) {
  const { tx } = useTranslation();
  const mountRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);
  const [webglOk, setWebglOk] = useState(true);
  const stageRef = useRef(currentStageIndex);

  useEffect(() => {
    stageRef.current = currentStageIndex;
  }, [currentStageIndex]);

  useEffect(() => {
    if (!webglOk) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'default' });
    } catch {
      setWebglOk(false);
      return;
    }

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 260;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (ev: Event) => {
      ev.preventDefault();
      setWebglOk(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(5.4, 2.6, 6.2);
    camera.lookAt(0, 0.25, 0);

    // Cinematic Maritime Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.9));

    const sunLight = new THREE.DirectionalLight(0xfef08a, 2.2);
    sunLight.position.set(6, 9, 5);
    scene.add(sunLight);

    const oceanRim = new THREE.PointLight(0x38bdf8, 1.9, 22);
    oceanRim.position.set(-5, 1.5, -4);
    scene.add(oceanRim);

    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    // 1. Dynamic 3D Ocean Surface Mesh
    const oceanGeo = new THREE.PlaneGeometry(18, 14, 36, 28);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshPhongMaterial({
      color: 0x071d3b,
      emissive: 0x030c1a,
      specular: 0x38bdf8,
      shininess: 65,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -0.55;
    scene.add(oceanMesh);

    // Subtle Golden Radar Ring around the Vessel
    const radarGeo = new THREE.RingGeometry(2.7, 2.75, 64);
    radarGeo.rotateX(-Math.PI / 2);
    const radarMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.45,
    });
    const radarRing = new THREE.Mesh(radarGeo, radarMat);
    radarRing.position.y = -0.46;
    worldGroup.add(radarRing);

    // 2. 3D Container Cargo Vessel Assembly
    const shipGroup = new THREE.Group();
    worldGroup.add(shipGroup);

    // Lower Dark Navy Hull
    const hullGeo = new THREE.BoxGeometry(4.2, 0.55, 1.18);
    const hullMat = new THREE.MeshPhongMaterial({
      color: 0x0b1d36,
      specular: 0x1e3a8a,
      shininess: 40,
    });
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.y = -0.18;
    shipGroup.add(hull);

    // Bow Wedge (Front Nose of Vessel)
    const bowGeo = new THREE.ConeGeometry(0.84, 1.15, 4);
    bowGeo.rotateZ(-Math.PI / 2);
    bowGeo.rotateX(Math.PI / 4);
    const bow = new THREE.Mesh(bowGeo, hullMat);
    bow.scale.set(1, 0.48, 1);
    bow.position.set(2.55, -0.14, 0);
    shipGroup.add(bow);

    // Crimson Waterline Stripe
    const stripeGeo = new THREE.BoxGeometry(4.24, 0.14, 1.21);
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xd4af37 });
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.y = -0.34;
    shipGroup.add(stripe);

    // White Command Bridge Tower (Stern)
    const bridgeMat = new THREE.MeshPhongMaterial({ color: 0xf8fafc, shininess: 50 });
    const bridgeTower = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.92, 0.96), bridgeMat);
    bridgeTower.position.set(-1.55, 0.52, 0);
    shipGroup.add(bridgeTower);

    const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 1.28), bridgeMat);
    bridgeWings.position.set(-1.45, 0.88, 0);
    shipGroup.add(bridgeWings);

    // Bridge Navigation Glass Window
    const glassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.09, 1.24), glassMat);
    bridgeGlass.position.set(-1.42, 0.9, 0);
    shipGroup.add(bridgeGlass);

    // Golden Funnel / Smokestack
    const funnel = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.45, 0.3),
      new THREE.MeshPhongMaterial({ color: 0xd4af37, emissive: 0x78350f })
    );
    funnel.position.set(-1.72, 1.12, 0);
    shipGroup.add(funnel);

    // 3. Stacked 3D Shipping Containers on Deck (Vision Gold, Royal Blue, Emerald, Amber)
    const containerColors = [0xd4af37, 0x0284c7, 0xf59e0b, 0x10b981, 0x1e40af];
    const cGeo = new THREE.BoxGeometry(0.58, 0.26, 0.32);
    for (let bay = 0; bay < 5; bay++) {
      for (let row = -1; row <= 1; row++) {
        const stackHeight = bay === 4 ? 2 : 3;
        for (let tier = 0; tier < stackHeight; tier++) {
          const cColor = containerColors[(bay + tier + Math.abs(row)) % containerColors.length];
          const cMat = new THREE.MeshPhongMaterial({
            color: cColor,
            shininess: 35,
          });
          const box = new THREE.Mesh(cGeo, cMat);
          box.position.set(-0.85 + bay * 0.64, 0.23 + tier * 0.27, row * 0.35);
          shipGroup.add(box);
        }
      }
    }

    // 4. Glowing Wake Foam Trail behind Stern
    const wakeCount = 36;
    const wakePositions = new Float32Array(wakeCount * 3);
    for (let i = 0; i < wakeCount; i++) {
      wakePositions[i * 3] = -2.2 - Math.random() * 2.8;
      wakePositions[i * 3 + 1] = -0.44;
      wakePositions[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    }
    const wakeGeo = new THREE.BufferGeometry();
    wakeGeo.setAttribute('position', new THREE.BufferAttribute(wakePositions, 3));
    const wakeMat = new THREE.PointsMaterial({
      color: 0xe0f2fe,
      size: 0.11,
      transparent: true,
      opacity: 0.65,
    });
    const wakePoints = new THREE.Points(wakeGeo, wakeMat);
    worldGroup.add(wakePoints);

    // Pointer Drag Orbit
    let isDragging = false;
    let prevX = 0;
    let orbitY = -0.42;

    const dom = renderer.domElement;
    const onDown = (x: number) => {
      isDragging = true;
      prevX = x;
    };
    const onMove = (x: number) => {
      if (!isDragging) return;
      orbitY += (x - prevX) * 0.008;
      prevX = x;
    };
    const onUp = () => {
      isDragging = false;
    };

    const mDown = (e: MouseEvent) => onDown(e.clientX);
    const mMove = (e: MouseEvent) => onMove(e.clientX);
    const tStart = (e: TouchEvent) => e.touches[0] && onDown(e.touches[0].clientX);
    const tMove = (e: TouchEvent) => e.touches[0] && onMove(e.touches[0].clientX);

    dom.addEventListener('mousedown', mDown);
    window.addEventListener('mousemove', mMove);
    window.addEventListener('mouseup', onUp);
    dom.addEventListener('touchstart', tStart, { passive: true });
    dom.addEventListener('touchmove', tMove, { passive: true });
    window.addEventListener('touchend', onUp);

    const oceanAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
    let frameId: number;
    let t = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const stg = stageRef.current || 1;
      const isSailing = stg >= 6 && stg < 8;
      const speedFactor = isSailing ? 1.5 : stg >= 11 ? 0.35 : 0.85;
      t += 0.03 * speedFactor;

      // Animate Ocean Waves
      for (let i = 0; i < oceanAttr.count; i++) {
        const ox = oceanAttr.getX(i);
        const oz = oceanAttr.getZ(i);
        const waveY = Math.sin(ox * 0.85 - t * 1.6) * 0.09 + Math.cos(oz * 1.1 + t) * 0.07;
        oceanAttr.setY(i, waveY);
      }
      oceanAttr.needsUpdate = true;

      // Realistic Vessel Pitch & Roll buoyancy
      shipGroup.position.y = Math.sin(t * 1.3) * 0.055;
      shipGroup.rotation.z = Math.sin(t * 1.1) * 0.025;
      shipGroup.rotation.x = Math.cos(t * 0.9) * 0.03;

      // Animate Wake Foam
      const wAttr = wakeGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < wakeCount; i++) {
        let wx = wAttr.getX(i) - 0.045 * speedFactor;
        if (wx < -5.2) wx = -2.15;
        wAttr.setX(i, wx);
      }
      wAttr.needsUpdate = true;

      if (!isDragging) {
        orbitY += 0.0022;
      }
      worldGroup.rotation.y = orbitY;
      radarRing.scale.setScalar(1 + Math.sin(t * 1.5) * 0.03);

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('webglcontextlost', onLost);
      dom.removeEventListener('mousedown', mDown);
      window.removeEventListener('mousemove', mMove);
      window.removeEventListener('mouseup', onUp);
      dom.removeEventListener('touchstart', tStart);
      dom.removeEventListener('touchmove', tMove);
      window.removeEventListener('touchend', onUp);
      disposeThreeScene(scene, renderer);
    };
  }, [webglOk]);

  // Animated 2D-Canvas 3D Ocean & Vessel Projection Fallback
  useEffect(() => {
    if (webglOk) return;
    const cvs = fallbackRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    let raf: number;
    let t = 0;
    const drawVessel = () => {
      raf = requestAnimationFrame(drawVessel);
      const w = (cvs.width = cvs.clientWidth || 480);
      const h = (cvs.height = cvs.clientHeight || 250);
      ctx.clearRect(0, 0, w, h);
      t += 0.035;
      const cx = w / 2;
      const cy = h * 0.58 + Math.sin(t) * 4;

      // 3D Ocean Wave Lines
      for (let row = 0; row < 5; row++) {
        ctx.beginPath();
        const yBase = h * 0.56 + row * 16;
        for (let x = 0; x <= w; x += 16) {
          const y = yBase + Math.sin(x * 0.025 - t * 1.4 + row) * 5;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(56, 189, 248, ${0.15 + row * 0.05})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 3D Cargo Ship Hull
      ctx.fillStyle = '#0B1D36';
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 125, cy - 8);
      ctx.lineTo(cx + 135, cy - 8);
      ctx.lineTo(cx + 108, cy + 20);
      ctx.lineTo(cx - 115, cy + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Bridge Tower
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(cx - 105, cy - 42, 26, 34);
      // Stacked 3D Containers
      const cols = ['#D4AF37', '#0284C7', '#10B981', '#F59E0B', '#38BDF8'];
      for (let b = 0; b < 5; b++) {
        for (let tier = 0; tier < 3; tier++) {
          ctx.fillStyle = cols[(b + tier) % cols.length];
          ctx.fillRect(cx - 65 + b * 34, cy - 18 - tier * 10, 30, 9);
        }
      }
    };
    drawVessel();
    return () => cancelAnimationFrame(raf);
  }, [webglOk]);

  const statusText =
    currentStageIndex < 6
      ? tx('تجهيز وفحص بالمستودعات الصينية', 'Consolidating at China Terminal', '中国仓库集货检验中')
      : currentStageIndex < 8
      ? tx('إبحار نشط في المياه الدولية (18.4 عقدة)', 'Active High-Seas Transit (18.4 kn)', '公海航行中 (18.4 节)')
      : currentStageIndex < 10
      ? tx('راسية بميناء الوصول والتخليص الجمركي', 'Berthed at Destination Port & Customs', '目的港靠泊清关中')
      : tx('تم التفريغ والشحن الداخلي للمستودع', 'Discharged & Final Domestic Delivery', '已卸货并国内派送');

  return (
    <div className="relative bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 rounded-3xl border border-gold-500/30 shadow-2xl overflow-hidden">
      {/* Top 3D Telemetry Bar */}
      <div className="absolute top-3 inset-x-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-navy-950/85 backdrop-blur-md border border-gold-500/35 px-3 py-1.5 rounded-xl flex items-center gap-2 text-xs">
          <Ship className="w-3.5 h-3.5 text-gold-400" />
          <span className="font-black text-white ltr-num">{vesselName || 'VISION CARRIER'}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gold-500/20 text-gold-300 font-mono ltr-num">
            {shippingMode}
          </span>
        </div>

        <div className="bg-navy-950/80 backdrop-blur-md border border-navy-700/80 px-2.5 py-1 rounded-xl text-[10px] text-slate-300 flex items-center gap-1.5">
          <RotateCw className="w-3 h-3 text-gold-400" />
          <span>{tx('توأم رقمي 3D • اسحب للتدوير 360°', '3D Digital Twin • Drag to Orbit 360°', '3D数字孪生 • 拖动旋转')}</span>
        </div>
      </div>

      {/* 3D WebGL Ocean & Cargo Ship Canvas */}
      {webglOk ? (
        <div
          ref={mountRef}
          className="w-full h-[230px] sm:h-[270px] cursor-grab active:cursor-grabbing"
          title={tx('اسحب لتدوير السفينة ثلاثية الأبعاد', 'Drag to rotate 3D cargo vessel')}
        />
      ) : (
        <canvas
          ref={fallbackRef}
          className="w-full h-[230px] sm:h-[270px] block"
        />
      )}

      {/* Bottom Live Naval Status Strip */}
      <div className="px-4 py-2.5 bg-navy-950/90 border-t border-navy-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2 text-emerald-300 font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{statusText}</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-400 font-mono text-[10px] ltr-num">
          <Compass className="w-3.5 h-3.5 text-gold-400" />
          <span>{trackingNumber} • STAGE {currentStageIndex}/11</span>
        </div>
      </div>
    </div>
  );
}

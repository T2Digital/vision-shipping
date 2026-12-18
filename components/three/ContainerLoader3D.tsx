'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Boxes, RotateCw, Sparkles } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene } from '@/lib/three-cleanup';

interface ContainerLoader3DProps {
  totalCBM: number;
  cartonCount?: number;
  weightKg?: number;
  preferredContainer?: '20ft' | '40ft' | '40HC';
}

const CONTAINER_SPECS = {
  '20ft': { label: 'حاوية 20 قدم', maxCBM: 28, maxKg: 22000, lengthRatio: 2.6, heightRatio: 1.15 },
  '40ft': { label: 'حاوية 40 قدم', maxCBM: 58, maxKg: 26500, lengthRatio: 4.2, heightRatio: 1.15 },
  '40HC': { label: 'حاوية 40 قدم High Cube', maxCBM: 68, maxKg: 26800, lengthRatio: 4.2, heightRatio: 1.32 },
};

export default function ContainerLoader3D({
  totalCBM,
  cartonCount = 40,
  weightKg = 1200,
  preferredContainer,
}: ContainerLoader3DProps) {
  const { tx } = useTranslation();
  const autoType: '20ft' | '40ft' | '40HC' =
    preferredContainer || (totalCBM <= 28 ? '20ft' : totalCBM <= 58 ? '40ft' : '40HC');
  const [selectedType, setSelectedType] = useState<'20ft' | '40ft' | '40HC'>(autoType);
  const [webglOk, setWebglOk] = useState(true);
  const mountRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ totalCBM, cartonCount, selectedType });

  useEffect(() => {
    if (preferredContainer) setSelectedType(preferredContainer);
    else if (totalCBM > 58 && selectedType !== '40HC') setSelectedType('40HC');
    else if (totalCBM > 28 && selectedType === '20ft') setSelectedType('40ft');
  }, [totalCBM, preferredContainer]);

  useEffect(() => {
    stateRef.current = { totalCBM, cartonCount, selectedType };
  }, [totalCBM, cartonCount, selectedType]);

  const spec = CONTAINER_SPECS[selectedType];
  const fillPercent = Math.min(100, Math.max(2, Math.round((totalCBM / spec.maxCBM) * 100)));
  const weightPercent = Math.min(100, Math.round(((weightKg || 0) / spec.maxKg) * 100));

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

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 250;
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
    camera.position.set(4.6, 2.7, 5.2);
    camera.lookAt(0, 0.2, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dirLight = new THREE.DirectionalLight(0xfef08a, 1.8);
    dirLight.position.set(5, 8, 6);
    scene.add(dirLight);

    const blueFill = new THREE.PointLight(0x38bdf8, 1.2, 15);
    blueFill.position.set(-4, 2, -3);
    scene.add(blueFill);

    // Dock Floor Grid
    const grid = new THREE.GridHelper(10, 20, 0xd4af37, 0x1e293b);
    grid.position.y = -0.75;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.25;
    scene.add(grid);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    let lastRenderedHash = '';

    const rebuildContainerGeometry = () => {
      const { totalCBM: cbm, selectedType: cType } = stateRef.current;
      const hash = `${cType}_${Math.round(cbm * 10)}`;
      if (hash === lastRenderedHash) return;
      lastRenderedHash = hash;

      while (rootGroup.children.length > 0) {
        rootGroup.remove(rootGroup.children[0]);
      }

      const cSpec = CONTAINER_SPECS[cType];
      const L = cSpec.lengthRatio;
      const W = 1.25;
      const H = cSpec.heightRatio;

      // 1. Translucent Maritime Container Shell
      const shellGeo = new THREE.BoxGeometry(L, H, W);
      const shellMat = new THREE.MeshPhongMaterial({
        color: 0x0e294b,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      });
      const shell = new THREE.Mesh(shellGeo, shellMat);
      shell.position.y = H / 2 - 0.72;
      rootGroup.add(shell);

      // 2. Crisp Gold Structural Edges
      const edgesGeo = new THREE.EdgesGeometry(shellGeo);
      const edgesMat = new THREE.LineBasicMaterial({
        color: 0xd4af37,
        transparent: true,
        opacity: 0.85,
      });
      const wireframe = new THREE.LineSegments(edgesGeo, edgesMat);
      wireframe.position.copy(shell.position);
      rootGroup.add(wireframe);

      // 3. Wooden Container Floor Deck
      const floorGeo = new THREE.BoxGeometry(L - 0.04, 0.05, W - 0.04);
      const floorMat = new THREE.MeshPhongMaterial({ color: 0x78350f });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.position.y = -0.7;
      rootGroup.add(floor);

      // 4. Dynamic 3D Stacked Cargo Boxes inside Container
      const ratio = Math.min(1, Math.max(0.02, cbm / cSpec.maxCBM));
      const colsX = cType === '20ft' ? 6 : 10;
      const colsZ = 3;
      const layersY = 3;
      const maxSlots = colsX * colsZ * layersY;
      const activeBoxes = Math.max(cbm > 0 ? 1 : 0, Math.round(ratio * maxSlots));

      const boxX = (L - 0.16) / colsX;
      const boxZ = (W - 0.14) / colsZ;
      const boxY = (H - 0.14) / layersY;

      const boxGeo = new THREE.BoxGeometry(boxX * 0.88, boxY * 0.88, boxZ * 0.88);
      const boxGoldMat = new THREE.MeshPhongMaterial({
        color: 0xd97706,
        emissive: 0x451a03,
        shininess: 30,
      });
      const boxAccentMat = new THREE.MeshPhongMaterial({
        color: 0xf59e0b,
        emissive: 0x78350f,
        shininess: 45,
      });

      let placed = 0;
      for (let ix = 0; ix < colsX && placed < activeBoxes; ix++) {
        for (let iy = 0; iy < layersY && placed < activeBoxes; iy++) {
          for (let iz = 0; iz < colsZ && placed < activeBoxes; iz++) {
            const box = new THREE.Mesh(boxGeo, (ix + iy + iz) % 2 === 0 ? boxGoldMat : boxAccentMat);
            box.position.set(
              -L / 2 + 0.08 + boxX * (ix + 0.5),
              -0.66 + boxY * (iy + 0.5),
              -W / 2 + 0.07 + boxZ * (iz + 0.5)
            );
            rootGroup.add(box);
            placed++;
          }
        }
      }
    };

    rebuildContainerGeometry();

    // Pointer Orbit Rotation
    let isDragging = false;
    let prevX = 0;
    let autoAngle = -0.35;

    const dom = renderer.domElement;
    const onDown = (x: number) => {
      isDragging = true;
      prevX = x;
    };
    const onMove = (x: number) => {
      if (!isDragging) return;
      autoAngle += (x - prevX) * 0.008;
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

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      rebuildContainerGeometry();
      if (!isDragging) {
        autoAngle += 0.0035;
      }
      rootGroup.rotation.y = autoAngle;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 250;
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

  // 2D-Canvas Isometric 3D Container Fallback if WebGL is unavailable
  useEffect(() => {
    if (webglOk) return;
    const cvs = fallbackRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    let raf: number;
    let angle = -0.35;
    const renderIso = () => {
      raf = requestAnimationFrame(renderIso);
      const w = (cvs.width = cvs.clientWidth || 360);
      const h = (cvs.height = cvs.clientHeight || 230);
      ctx.clearRect(0, 0, w, h);
      angle += 0.006;
      const cx = w / 2;
      const cy = h / 2 + 10;
      const L = stateRef.current.selectedType === '20ft' ? 90 : 130;
      const H = 56;
      const W = 52;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const proj = (x: number, y: number, z: number) => ({
        px: cx + (x * cos - z * sin),
        py: cy - y + (x * sin + z * cos) * 0.38,
      });
      const corners = [
        proj(-L, -H, -W), proj(L, -H, -W), proj(L, -H, W), proj(-L, -H, W),
        proj(-L, H, -W), proj(L, H, -W), proj(L, H, W), proj(-L, H, W),
      ];
      const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.6;
      edges.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(corners[a].px, corners[a].py);
        ctx.lineTo(corners[b].px, corners[b].py);
        ctx.stroke();
      });
    };
    renderIso();
    return () => cancelAnimationFrame(raf);
  }, [webglOk]);

  const smartAdvice =
    totalCBM < 14
      ? tx(
          'أنسب خيار اقتصادي لك: شحن جزئي مجمّع (LCL) — تدفع فقط على قدر حجم كراتينك!',
          'Best value option: LCL Consolidation — pay strictly for your exact carton CBM!',
          '最经济方案：LCL拼箱海运 — 仅按实际立方米付费！'
        )
      : totalCBM <= 28
      ? tx(
          'نصيحة التوفير: حجز حاوية 20 قدم كاملة أوفر وأسرع لبضاعتك الآن!',
          'Smart Savings: Booking a dedicated 20ft FCL container is faster & cheaper at this volume!',
          '省钱建议：当前体积预订20尺整柜更划算更快！'
        )
      : totalCBM <= 58
      ? tx(
          'حجم مثالي لحاوية 40 قدم قياسية (40ft Standard).',
          'Ideal volume for a 40ft Standard FCL Container (58 CBM max).',
          '非常适合40尺标准整柜 (40GP)。'
        )
      : tx(
          'نوصي بحاوية 40 قدم مرتفعة السقف (40ft High Cube - 68 CBM).',
          'Recommended: 40ft High Cube FCL Container (68 CBM capacity).',
          '推荐预订40尺高柜 (40HQ - 68立方米)。'
        );

  return (
    <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-4 sm:p-5 border border-navy-800 shadow-2xl space-y-3">
      {/* Header & Container Size Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gold-500/20 text-gold-400 flex items-center justify-center">
            <Boxes className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-black text-white block">
              {tx('محاكي تعبئة الحاوية ثلاثي الأبعاد 3D', '3D Container Load Simulator', '3D集装箱装柜模拟器')}
            </span>
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <RotateCw className="w-3 h-3 text-gold-400" />{' '}
              {tx('اسحب الحاوية لتدويرها 360°', 'Drag container to orbit 360°', '拖动360°旋转集装箱')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-navy-900 p-1 rounded-xl border border-navy-700 text-[11px] ltr-num">
          {(['20ft', '40ft', '40HC'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedType(type)}
              className={`px-2.5 py-1 rounded-lg font-bold transition ${
                selectedType === type
                  ? 'bg-gold-500 text-navy-950 font-black shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Viewport */}
      {webglOk ? (
        <div
          ref={mountRef}
          className="w-full h-[210px] sm:h-[240px] rounded-2xl bg-navy-950/70 border border-navy-800/90 cursor-grab active:cursor-grabbing overflow-hidden"
        />
      ) : (
        <canvas
          ref={fallbackRef}
          className="w-full h-[210px] sm:h-[240px] rounded-2xl bg-navy-950/70 border border-navy-800/90 block"
        />
      )}

      {/* Telemetry Bars */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="bg-navy-900/80 p-3 rounded-2xl border border-navy-800">
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">
              {tx(`امتلاء الحجم (${spec.maxCBM} م³)`, `Volume Fill (${spec.maxCBM} CBM)`, `体积装载率 (${spec.maxCBM} m³)`)}
            </span>
            <strong className="text-gold-400 font-mono ltr-num">{fillPercent}%</strong>
          </div>
          <div className="w-full h-2 bg-navy-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-gold-500 to-amber-300 rounded-full transition-all duration-500"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <div className="bg-navy-900/80 p-3 rounded-2xl border border-navy-800">
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-slate-400">
              {tx(`حمولة الوزن (${spec.maxKg / 1000} طن)`, `Payload (${spec.maxKg / 1000} Tons)`, `载重比例 (${spec.maxKg / 1000} 吨)`)}
            </span>
            <strong className="text-sky-400 font-mono ltr-num">{weightPercent}%</strong>
          </div>
          <div className="w-full h-2 bg-navy-950 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 rounded-full transition-all duration-500"
              style={{ width: `${weightPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Smart Logistics Advisor Banner */}
      <div className="p-3 rounded-2xl bg-gold-500/10 border border-gold-500/30 text-[11px] text-gold-300 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-gold-400 shrink-0" />
        <span className="font-semibold leading-relaxed">{smartAdvice}</span>
      </div>
    </div>
  );
}

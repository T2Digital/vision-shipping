'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, Compass, Eye, RotateCw, Ship } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene } from '@/lib/three-cleanup';

interface VesselOceanTwin3DProps {
  currentStageIndex?: number;
  vesselName?: string;
  trackingNumber?: string;
  shippingMode?: string;
}

type CamPreset = 'AERIAL' | 'BOW' | 'DECK' | 'BRIDGE';

const CAM_PRESETS: Record<CamPreset, { pos: [number, number, number]; look: [number, number, number] }> = {
  AERIAL: { pos: [7.8, 3.6, 8.2], look: [0.2, 0.4, 0] },
  BOW: { pos: [7.2, 1.5, 3.2], look: [2.2, 0.3, 0] },
  DECK: { pos: [1.8, 2.8, 5.2], look: [0.4, 0.7, 0] },
  BRIDGE: { pos: [-4.8, 2.6, 4.2], look: [-2.1, 1.1, 0] },
};

function makeRibbedContainerTexture(bg: string, fg: string, label: string) {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 192, 96);

  for (let x = 6; x < 186; x += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(x, 4, 2, 88);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 2, 4, 2, 88);
  }
  ctx.strokeStyle = fg;
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 188, 92);

  ctx.fillStyle = fg;
  ctx.font = '900 18px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 96, 55);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function VesselOceanTwin3D({
  currentStageIndex = 7,
  vesselName = 'COSCO SHIPPING GEMINI',
  trackingNumber = 'VS-2026-1001',
  shippingMode = 'FCL',
}: VesselOceanTwin3DProps) {
  const { tx } = useTranslation();
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState(true);
  const [preset, setPreset] = useState<CamPreset>('AERIAL');
  const stageRef = useRef(currentStageIndex);
  const presetTargetRef = useRef(CAM_PRESETS.AERIAL);
  const snapTimerRef = useRef<number>(0);

  useEffect(() => {
    stageRef.current = currentStageIndex;
  }, [currentStageIndex]);

  const selectPreset = (p: CamPreset) => {
    setPreset(p);
    presetTargetRef.current = CAM_PRESETS[p];
    snapTimerRef.current = performance.now() + 1400;
  };

  useEffect(() => {
    if (!webglOk) return;
    const container = mountRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const width = container.clientWidth || 560;
    const height = container.clientHeight || 310;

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

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.8));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 160);
    camera.position.set(...CAM_PRESETS.AERIAL.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 4.2;
    controls.maxDistance = 18;
    controls.target.set(...CAM_PRESETS.AERIAL.look);

    // Radiant Daylight / Golden-Hour Maritime Lighting (Bright & Crisp!)
    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x0c4a6e, 1.7));
    const sun = new THREE.DirectionalLight(0xfff7ed, 2.6);
    sun.position.set(12, 14, 10);
    scene.add(sun);

    const skyFill = new THREE.DirectionalLight(0x38bdf8, 1.35);
    skyFill.position.set(-10, 8, -8);
    scene.add(skyFill);

    // 1. Custom GLSL Luminous Ocean Shader with Specular Sun Glints & White Kelvin V-Wake!
    const oceanGeo = new THREE.PlaneGeometry(54, 42, isMobile ? 56 : 110, isMobile ? 44 : 88);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 1.0 },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uSpeed;
        varying vec3 vPos;
        varying float vH;
        void main() {
          vec3 p = position;
          float t = uTime * uSpeed;
          float h1 = sin(p.x * 0.9 - t * 2.2) * 0.085;
          float h2 = cos(p.z * 1.15 + t * 1.6) * 0.065;
          float h3 = sin((p.x * 1.6 + p.z * 1.3) - t * 2.8) * 0.032;
          p.y += h1 + h2 + h3;
          vH = h1 + h2 + h3;
          vPos = p;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vPos;
        varying float vH;
        void main() {
          vec3 deepBlue = vec3(0.035, 0.19, 0.46);
          vec3 turquoise = vec3(0.06, 0.48, 0.78);
          vec3 sunFoam = vec3(0.94, 0.98, 1.0);

          float crest = smoothstep(-0.14, 0.17, vH);
          vec3 col = mix(deepBlue, turquoise, crest);

          // Kelvin V-Shaped Bow Wake (originating at bow x = +4.1, z = 0)
          float dxBow = 4.15 - vPos.x;
          if (dxBow > 0.0 && dxBow < 14.0) {
            float halfSpread = 0.62 + dxBow * 0.24;
            float armDist = abs(abs(vPos.z) - halfSpread);
            float bowArmFoam = exp(-armDist * 4.5) * exp(-dxBow * 0.12);
            // Stern propeller wash (behind x = -3.9)
            float sternWash = (vPos.x < -3.7 && abs(vPos.z) < 0.75)
              ? exp(-abs(vPos.z) * 2.6) * exp((vPos.x + 3.7) * 0.18) * 0.85
              : 0.0;
            float noise = 0.72 + 0.28 * sin(vPos.x * 5.0 - uTime * 7.0 + vPos.z * 6.0);
            float foam = clamp((bowArmFoam * 0.85 + sternWash) * noise, 0.0, 1.0);
            col = mix(col, sunFoam, foam);
          }

          // Specular Horizon Shimmer
          float glint = pow(clamp(crest, 0.0, 1.0), 5.0) * 0.35;
          col += vec3(1.0, 0.93, 0.72) * glint;

          float edgeFade = 1.0 - smoothstep(14.0, 24.0, length(vPos.xz));
          gl_FragColor = vec4(col, 0.92 * edgeFade + 0.08);
        }
      `,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -0.42;
    scene.add(oceanMesh);

    // 2. High-Detail Sculpted Mega Container Ship Assembly (Oriented along +X bow, -X stern)
    const shipGroup = new THREE.Group();
    scene.add(shipGroup);

    // Extruded Curved Naval Hull
    const hullPlan = new THREE.Shape();
    hullPlan.moveTo(-3.9, -0.82);
    hullPlan.lineTo(2.4, -0.86);
    hullPlan.quadraticCurveTo(3.65, -0.72, 4.25, 0);
    hullPlan.quadraticCurveTo(3.65, 0.72, 2.4, 0.86);
    hullPlan.lineTo(-3.9, 0.82);
    hullPlan.quadraticCurveTo(-4.15, 0, -3.9, -0.82);

    const hullGeo = new THREE.ExtrudeGeometry(hullPlan, {
      depth: 0.78,
      bevelEnabled: true,
      bevelSize: 0.07,
      bevelThickness: 0.08,
      bevelSegments: 3,
    });
    hullGeo.rotateX(Math.PI / 2);

    const hullMat = new THREE.MeshStandardMaterial({
      color: 0x0c2d63,
      metalness: 0.42,
      roughness: 0.36,
    });
    const hullMesh = new THREE.Mesh(hullGeo, hullMat);
    hullMesh.position.y = 0.24;
    shipGroup.add(hullMesh);

    // Crimson Anti-Fouling Lower Hull + Bulbous Bow Nose!
    const redMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      roughness: 0.48,
      metalness: 0.2,
    });
    const redBelt = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.24, 1.66), redMat);
    redBelt.position.set(-0.05, -0.34, 0);
    shipGroup.add(redBelt);

    const bulbBow = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), redMat);
    bulbBow.scale.set(2.1, 0.75, 0.85);
    bulbBow.position.set(4.12, -0.36, 0);
    shipGroup.add(bulbBow);

    // Golden Plimsoll & Branded Hull Stripe
    const goldStripe = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.06, 1.77),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    goldStripe.position.set(-0.1, 0.12, 0);
    shipGroup.add(goldStripe);

    // Raised Forward Forecastle Breakwater & Bow Radar Mast
    const whiteSteelMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.3,
      metalness: 0.2,
    });
    const breakwater = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 1.48), whiteSteelMat);
    breakwater.position.set(3.22, 0.44, 0);
    shipGroup.add(breakwater);

    const bowMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.045, 1.05, 8),
      whiteSteelMat
    );
    bowMast.position.set(3.65, 0.82, 0);
    shipGroup.add(bowMast);

    // 3. 7 Full Bays of Corrugated PBR Containers + Lashing Bridges
    const tVision = makeRibbedContainerTexture('#d97706', '#fef3c7', 'VISION');
    const tCosco = makeRibbedContainerTexture('#1d4ed8', '#dbeafe', 'COSCO');
    const tMaersk = makeRibbedContainerTexture('#0284c7', '#e0f2fe', 'MAERSK');
    const tMsc = makeRibbedContainerTexture('#eab308', '#0f172a', 'MSC');
    const tEver = makeRibbedContainerTexture('#059669', '#d1fae5', 'ONE');
    const textures = [tVision, tCosco, tMaersk, tMsc, tEver];
    const cMats = textures.map(
      (map) => new THREE.MeshStandardMaterial({ map, metalness: 0.36, roughness: 0.42 })
    );

    const contGeo = new THREE.BoxGeometry(0.66, 0.25, 0.3);
    const lashingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.5 });

    for (let bay = 0; bay < 7; bay++) {
      const bx = -1.55 + bay * 0.72;
      // Skip Bay 1 center if Accommodation Tower sits at x = -2.35
      const maxTiers = bay === 6 ? 3 : 4;

      // Steel Lashing Bridge between container bays
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 1.56), lashingMat);
      lash.position.set(bx - 0.36, 0.52, 0);
      shipGroup.add(lash);

      for (let row = -2; row <= 2; row++) {
        for (let tier = 0; tier < maxTiers; tier++) {
          if (bay === 6 && Math.abs(row) === 2 && tier === 2) continue; // Taper forward bow stack realistically
          const mat = cMats[(bay * 3 + tier * 2 + Math.abs(row)) % cMats.length];
          const cMesh = new THREE.Mesh(contGeo, mat);
          cMesh.position.set(bx, 0.42 + tier * 0.255, row * 0.315);
          shipGroup.add(cMesh);
        }
      }
    }

    // 4. Multi-Story White Accommodation & Navigation Bridge Superstructure + Rotating Radar!
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(-2.55, 0.3, 0);
    shipGroup.add(bridgeGroup);

    const lowerBlock = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.05, 1.48), whiteSteelMat);
    lowerBlock.position.y = 0.52;
    bridgeGroup.add(lowerBlock);

    // Cabin Window Ribbons
    for (let floor = 0; floor < 3; floor++) {
      const winRow = new THREE.Mesh(
        new THREE.BoxGeometry(0.88, 0.05, 1.5),
        new THREE.MeshBasicMaterial({ color: 0x071f4a })
      );
      winRow.position.y = 0.35 + floor * 0.24;
      bridgeGroup.add(winRow);
    }

    // Wide Extending Port & Starboard Navigation Bridge Wings
    const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 1.88), whiteSteelMat);
    bridgeWings.position.set(0.12, 1.15, 0);
    bridgeGroup.add(bridgeWings);

    const bridgeGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.1, 1.84),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    bridgeGlass.position.set(0.13, 1.17, 0);
    bridgeGroup.add(bridgeGlass);

    // Orange Free-Fall Lifeboats on Port & Starboard Sides
    const lifeboatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.3 });
    [-0.78, 0.78].forEach((lz) => {
      const boat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.14), lifeboatMat);
      boat.position.set(-0.2, 0.65, lz);
      bridgeGroup.add(boat);
    });

    // Rotating Marine Radar Scanner + Twin Gold-Capped Funnel Stack
    const radarMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.05, 0.62, 8),
      whiteSteelMat
    );
    radarMast.position.set(0.12, 1.56, 0);
    bridgeGroup.add(radarMast);

    const radarScanner = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.05, 0.48),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    radarScanner.position.set(0.12, 1.88, 0);
    bridgeGroup.add(radarScanner);

    const funnel = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.68, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3 })
    );
    funnel.position.set(-0.62, 1.12, 0);
    bridgeGroup.add(funnel);

    const funnelCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.14, 0.54),
      new THREE.MeshStandardMaterial({ color: 0x071f4a })
    );
    funnelCap.position.set(-0.62, 1.5, 0);
    bridgeGroup.add(funnelCap);

    // Stop camera preset lerp immediately if user grabs OrbitControls
    const cancelPresetSnap = () => {
      snapTimerRef.current = 0;
    };
    renderer.domElement.addEventListener('pointerdown', cancelPresetSnap);

    let rafId = 0;
    const t0 = performance.now();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const sec = Math.max(0, (now - t0) * 0.001);
      const stg = stageRef.current || 7;
      const speed = stg >= 6 && stg < 8 ? 1.35 : stg >= 10 ? 0.35 : 0.85;

      oceanMat.uniforms.uTime.value = sec;
      oceanMat.uniforms.uSpeed.value = speed;

      // Realistic Hydrodynamic Buoyancy & Radar Spin
      shipGroup.position.y = Math.sin(sec * 1.45) * 0.04;
      shipGroup.rotation.z = Math.sin(sec * 1.1) * 0.014;
      shipGroup.rotation.x = Math.cos(sec * 0.95) * 0.018;
      radarScanner.rotation.y = sec * 3.8;

      if (now < snapTimerRef.current) {
        const tgt = presetTargetRef.current;
        camera.position.lerp(new THREE.Vector3(...tgt.pos), 0.08);
        controls.target.lerp(new THREE.Vector3(...tgt.look), 0.09);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 310;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      controls.dispose();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', cancelPresetSnap);
      textures.forEach((t) => t.dispose());
      disposeThreeScene(scene, renderer);
    };
  }, [webglOk]);

  const statusText =
    currentStageIndex < 6
      ? tx('تجهيز ورص الحاويات بميناء الصين', 'Container Stuffing at China Terminal', '中国港口装柜中')
      : currentStageIndex < 8
      ? tx('إبحار نشط في الممر الدولي (19.6 عقدة)', 'Active High-Seas Cruising (19.6 KTS)', '公海航行中 (19.6 节)')
      : currentStageIndex < 10
      ? tx('راسية بميناء الوصول والتخليص الجمركي', 'Berthed at Destination Port & Customs', '目的港靠泊清关中')
      : tx('تم التفريغ والشحن الداخلي للمستودع', 'Discharged & Final Domestic Delivery', '已卸货并国内派送');

  return (
    <div className="relative rounded-3xl border-2 border-sky-400/45 shadow-[0_22px_55px_rgba(7,34,86,0.5)] overflow-hidden bg-[#082A63]">
      {/* Photorealistic Luminous Maritime Sky & Horizon Dome Underlay */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-75"
        style={{ backgroundImage: "url('/assets/cinematic/ocean-sky-hdri.jpg')" }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#072254]/75 via-transparent to-[#07204E]/50" />

      {/* Top 3D Telemetry & Camera Angle Preset Switcher */}
      <div className="absolute top-3 inset-x-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto rim-lit-capsule px-3 py-1.5 rounded-2xl flex items-center gap-2 text-xs text-white">
          <Ship className="w-3.5 h-3.5 text-gold-300" />
          <span className="font-black ltr-num">{vesselName || 'VISION GEMINI'}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-gold-400/20 text-gold-300 font-mono ltr-num">
            {shippingMode}
          </span>
        </div>

        <div className="pointer-events-auto rim-lit-capsule p-1 rounded-2xl flex items-center gap-1 text-[10px]">
          <Camera className="w-3 h-3 text-sky-300 ms-1.5" />
          {(
            [
              { id: 'AERIAL', label: tx('جوي 3D', 'Aerial') },
              { id: 'BOW', label: tx('المقدمة', 'Bow') },
              { id: 'DECK', label: tx('الحاويات', 'Deck') },
              { id: 'BRIDGE', label: tx('برج القيادة', 'Bridge') },
            ] as const
          ).map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => selectPreset(cam.id)}
              className={`px-2 py-1 rounded-xl font-black transition ${
                preset === cam.id
                  ? 'bg-gold-400 text-navy-950 shadow'
                  : 'text-sky-100 hover:bg-white/10'
              }`}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D WebGL Luminous Ocean & Mega Cargo Ship Canvas */}
      {webglOk ? (
        <div
          ref={mountRef}
          className="relative z-[5] w-full h-[270px] sm:h-[330px] cursor-grab active:cursor-grabbing"
          title={tx('اسحب للتدوير 360° • عجلة الماوس للتكبير', 'Drag 360° • Scroll to Zoom')}
        />
      ) : (
        <div className="relative z-[5] w-full h-[270px] flex items-center justify-center text-white font-bold text-xs">
          {vesselName}
        </div>
      )}

      {/* Bottom Live Naval Status Strip */}
      <div className="relative z-10 px-4 py-2.5 luminous-blue-bar border-t flex flex-wrap items-center justify-between gap-2 text-[11px] text-white">
        <div className="flex items-center gap-2 text-emerald-300 font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{statusText}</span>
        </div>
        <div className="flex items-center gap-2 text-sky-100 font-mono text-[10px] ltr-num">
          <RotateCw className="w-3 h-3 text-gold-300" />
          <span>{tx('اسحب وقرّب 360°', 'Orbit & Zoom 360°')}</span>
          <span>•</span>
          <span>
            {trackingNumber} ({currentStageIndex}/11)
          </span>
        </div>
      </div>
    </div>
  );
}

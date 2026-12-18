'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import {
  ArrowUpRight,
  Film,
  Hand,
  Play,
  ShieldCheck,
  Ship,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene, localizeLogisticsText } from '@/lib/three-cleanup';
import CountryFlag, { FlagCode } from '@/components/ui/CountryFlag';

interface CinematicMaritimeJourneyProps {
  selectedCountry: 'EG' | 'SA' | 'AE';
  onSelectCountry?: (c: 'EG' | 'SA' | 'AE') => void;
}

const DEST_TERMINAL_LABELS: Record<'EG' | 'SA' | 'AE', { ar: string; en: string }> = {
  EG: {
    ar: 'ميناء السخنة / الإسكندرية - مصر',
    en: 'Ain Sokhna / Alexandria Port, Egypt',
  },
  SA: {
    ar: 'ميناء جدة الإسلامي - السعودية',
    en: 'Jeddah Islamic Port, KSA',
  },
  AE: {
    ar: 'ميناء جبل علي - دبي، الإمارات',
    en: 'DP World Jebel Ali Port, Dubai',
  },
};

function createCorrugatedContainerTexture(
  bgHex: string,
  accentHex: string,
  brandText: string
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 128);

  for (let x = 8; x < 248; x += 9) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, 5, 3, 118);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(x + 3, 5, 3, 118);
  }

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 122);

  ctx.fillStyle = accentHex;
  ctx.font = '900 24px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(brandText, 128, 68);
  ctx.font = '700 10px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText('45G1 • ISO HIGH CUBE', 128, 90);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;

  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 128;
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 128);
  for (let x = 8; x < 248; x += 9) {
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(x, 5, 4, 118);
    bctx.fillStyle = '#202020';
    bctx.fillRect(x + 4, 5, 4, 118);
  }
  const bump = new THREE.CanvasTexture(bc);

  return { map, bump };
}

function createTerminalAsphaltTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const ctx = c.getContext('2d')!;

  // Realistic port concrete/asphalt apron
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle concrete slab joints
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 1024; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Yellow berth safety hazard edge line (right side toward water)
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(472, 0, 14, 1024);

  // Crane rail tracks
  ctx.fillStyle = '#64748b';
  ctx.fillRect(300, 0, 6, 1024);
  ctx.fillRect(435, 0, 6, 1024);

  // Dual Truck Highway Lanes with white dashed divider & yellow curbs
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(150, 0, 115, 1024);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(150, -4, 115, 1032);

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.setLineDash([22, 18]);
  ctx.beginPath();
  ctx.moveTo(207, 0);
  ctx.lineTo(207, 1024);
  ctx.stroke();
  ctx.setLineDash([]);

  // Container stacking slot markings
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 2;
  for (let y = 60; y < 960; y += 110) {
    ctx.strokeRect(30, y, 95, 76);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBuildingWindowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f1f3d';
  ctx.fillRect(0, 0, 256, 128);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 10; col++) {
      const lit = (row + col * 3) % 4 !== 0;
      ctx.fillStyle = lit
        ? (row + col) % 2 === 0
          ? '#fde68a'
          : '#7dd3fc'
        : '#1e3a5f';
      ctx.fillRect(10 + col * 24, 14 + row * 27, 16, 16);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function CinematicMaritimeJourney({
  selectedCountry,
  onSelectCountry,
}: CinematicMaritimeJourneyProps) {
  const { tx, lang } = useTranslation();
  const runwayRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<'SCROLL' | 'FREE_3D'>('SCROLL');
  const [progress, setProgress] = useState(0.08);
  const [activeAct, setActiveAct] = useState(1);
  const [shipInspectorOpen, setShipInspectorOpen] = useState(false);
  const [liveShipments, setLiveShipments] = useState<any[]>([]);
  const [webglReady, setWebglReady] = useState(true);

  const progressRef = useRef(0.08);
  const modeRef = useRef<'SCROLL' | 'FREE_3D'>('SCROLL');

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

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

  // Build Full Realistic 3D Harbor Environment + Lattice STS Cranes + Sculpted Mega-Vessel + GSAP ScrollTrigger!
  useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const w = container.clientWidth || 1140;
    const h = container.clientHeight || 620;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.3 : 1.75));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x071d42, 0.0065);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.25, 320);
    camera.position.set(20, 11.5, 23);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.minDistance = 7.5;
    controls.maxDistance = 62;
    controls.target.set(-1, 2.5, 0);
    controls.enabled = false;

    const disposableTextures: THREE.Texture[] = [];

    // 1. 360° Realistic Maritime Sky Dome + Bright Blue-Hour Harbor Illumination (NO Dark Shadows!)
    const skyDomeMat = new THREE.MeshBasicMaterial({
      color: 0x1e4e8c,
      side: THREE.BackSide,
      fog: false,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 28), skyDomeMat);
    scene.add(skyDome);

    new THREE.TextureLoader().load('/assets/cinematic/ocean-sky-hdri.jpg', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      skyDomeMat.color.setHex(0x93c5fd);
      skyDomeMat.map = tex;
      skyDomeMat.needsUpdate = true;
      disposableTextures.push(tex);
    });

    scene.add(new THREE.HemisphereLight(0xbae6fd, 0x0f2952, 1.85));
    const keySunLight = new THREE.DirectionalLight(0xfff4d6, 2.35);
    keySunLight.position.set(24, 28, 18);
    scene.add(keySunLight);

    const terminalFillLight = new THREE.DirectionalLight(0x7dd3fc, 1.5);
    terminalFillLight.position.set(-22, 18, -12);
    scene.add(terminalFillLight);

    const quayFloodLight1 = new THREE.PointLight(0xfde68a, 4.2, 55);
    quayFloodLight1.position.set(-7, 15, -4);
    scene.add(quayFloodLight1);

    const quayFloodLight2 = new THREE.PointLight(0x38bdf8, 3.2, 60);
    quayFloodLight2.position.set(10, 9, 10);
    scene.add(quayFloodLight2);

    // 2. Custom GLSL Luminous Ocean Water with Foamy Kelvin Wake & Harbor Light Reflections
    const waterGeo = new THREE.PlaneGeometry(240, 240, isMobile ? 52 : 108, isMobile ? 52 : 108);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uShipZ: { value: 0 },
        uSailing: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vPos;
        varying float vWave;
        void main() {
          vec3 p = position;
          float w1 = sin(p.x * 0.36 + uTime * 1.6) * 0.13;
          float w2 = cos(p.z * 0.31 + uTime * 1.25) * 0.11;
          float w3 = sin((p.x + p.z) * 0.65 - uTime * 2.2) * 0.045;
          p.y += w1 + w2 + w3;
          vWave = w1 + w2 + w3;
          vPos = p;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uShipZ;
        uniform float uSailing;
        varying vec3 vPos;
        varying float vWave;
        void main() {
          vec3 deepSapphire = vec3(0.025, 0.13, 0.34);
          vec3 crestCyan = vec3(0.06, 0.39, 0.70);
          float crest = smoothstep(-0.2, 0.24, vWave);
          vec3 col = mix(deepSapphire, crestCyan, crest);

          // Warm Golden Quay Floodlight Reflections along Terminal Wall (x = -2.5)
          float quayDist = abs(vPos.x + 2.2);
          float quayGlow = exp(-quayDist * 0.16) * exp(-abs(vPos.z) * 0.03) * 0.38;
          col += vec3(0.98, 0.76, 0.24) * quayGlow * (0.6 + crest * 0.7);

          // Dynamic White Foaming Kelvin Bow V-Wake & Stern Wash behind Sailing Vessel (x = 2.1, bow at uShipZ + 11.5)
          if (uSailing > 0.02) {
            float dzBow = (uShipZ + 11.2) - vPos.z;
            if (dzBow > 0.0 && dzBow < 28.0) {
              float spread = 1.6 + dzBow * 0.22;
              float arm = abs(abs(vPos.x - 2.1) - spread);
              float bowFoam = exp(-arm * 2.4) * exp(-dzBow * 0.07);
              float sternWash = (vPos.z < uShipZ - 9.0 && abs(vPos.x - 2.1) < 1.8)
                ? exp(-abs(vPos.x - 2.1) * 1.2) * exp((vPos.z - (uShipZ - 9.0)) * 0.09)
                : 0.0;
              float shimmer = 0.72 + 0.28 * sin(vPos.z * 3.5 - uTime * 7.0 + vPos.x * 4.0);
              col = mix(col, vec3(0.93, 0.98, 1.0), clamp((bowFoam + sternWash) * shimmer * uSailing, 0.0, 0.92));
            }
          }

          gl_FragColor = vec4(col, 0.95);
        }
      `,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = -0.35;
    scene.add(waterMesh);

    // 3. REALISTIC SURROUNDING PORT ENVIRONMENT (Asphalt Apron, Warehouses, High-Mast Floodlights, Yard Stacks, Coastal Skyline, Buoys & Tugboat!)
    const envGroup = new THREE.Group();
    scene.add(envGroup);

    const asphaltTex = createTerminalAsphaltTexture();
    disposableTextures.push(asphaltTex);

    const quayBase = new THREE.Mesh(
      new THREE.BoxGeometry(18, 2.3, 72),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    quayBase.position.set(-11.6, 0.55, 4);
    envGroup.add(quayBase);

    const quayTopSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 72),
      new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.65, metalness: 0.1 })
    );
    quayTopSurface.rotation.x = -Math.PI / 2;
    quayTopSurface.position.set(-11.6, 1.71, 4);
    envGroup.add(quayTopSurface);

    // Fender Bumpers & Mooring Bollards along Quay Wall
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.5 });
    for (let bz = -24; bz <= 32; bz += 7) {
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.45, 10), bollardMat);
      bollard.position.set(-2.95, 1.92, bz);
      envGroup.add(bollard);
    }

    // Illuminated Logistics Warehouses & Port Control Tower along Landward Terminal Edge
    const bldgTex = createBuildingWindowTexture();
    disposableTextures.push(bldgTex);
    const warehouseMat = new THREE.MeshStandardMaterial({
      map: bldgTex,
      emissiveMap: bldgTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.45,
    });

    [-16, 2, 20].forEach((wz, idx) => {
      const wh = new THREE.Mesh(
        new THREE.BoxGeometry(4.6, idx === 1 ? 6.5 : 4.2, 13),
        warehouseMat
      );
      wh.position.set(-18.2, 1.7 + (idx === 1 ? 3.25 : 2.1), wz);
      envGroup.add(wh);

      const roofTrim = new THREE.Mesh(
        new THREE.BoxGeometry(4.75, 0.18, 13.15),
        new THREE.MeshBasicMaterial({ color: idx === 1 ? 0xfbbf24 : 0x38bdf8 })
      );
      roofTrim.position.set(-18.2, 1.7 + (idx === 1 ? 6.55 : 4.25), wz);
      envGroup.add(roofTrim);
    });

    // 5 High-Mast Stadium Port Floodlight Towers with Glowing Volumetric Cones!
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 });
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    [-20, -8, 4, 16, 28].forEach((lz) => {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 14, 8), poleMat);
      mast.position.set(-13.8, 8.7, lz);
      envGroup.add(mast);

      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.35, 1.6),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
      );
      head.position.set(-13.4, 15.7, lz);
      envGroup.add(head);

      const lightCone = new THREE.Mesh(new THREE.ConeGeometry(5.5, 14, 16, 1, true), coneMat);
      lightCone.position.set(-11.5, 8.7, lz);
      lightCone.rotation.z = -0.24;
      envGroup.add(lightCone);
    });

    // Distant Coastal Mountain Silhouette & Illuminated Harbor City Skyline across the Bay!
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x081e42, roughness: 0.95 });
    for (let i = 0; i < 7; i++) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(16 + (i % 3) * 6, 12 + (i % 2) * 5, 7), hillMat);
      hill.position.set(58 + (i % 2) * 8, 4.5, -55 + i * 20);
      hill.scale.set(1.2, 1, 2.2);
      envGroup.add(hill);
    }

    for (let i = 0; i < 18; i++) {
      const bh = 4 + ((i * 7) % 11);
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, bh, 2.6),
        warehouseMat
      );
      tower.position.set(46 + (i % 3) * 4, bh * 0.5 - 0.3, -42 + i * 5.2);
      envGroup.add(tower);
    }

    // Channel Navigation Buoys (Red Port & Green Starboard Blinking Sea Beacons)
    const buoys: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const bz = 18 + i * 10;
      const redBuoy = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      redBuoy.position.set(-0.9, 0.05, bz);
      envGroup.add(redBuoy);
      buoys.push(redBuoy);

      const greenBuoy = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      greenBuoy.position.set(6.8, 0.05, bz);
      envGroup.add(greenBuoy);
      buoys.push(greenBuoy);
    }

    // Corrugated PBR Container Materials
    const texVision = createCorrugatedContainerTexture('#d97706', '#fef3c7', 'VISION');
    const texMaersk = createCorrugatedContainerTexture('#0284c7', '#e0f2fe', 'MAERSK');
    const texCosco = createCorrugatedContainerTexture('#1d4ed8', '#dbeafe', 'COSCO');
    const texMsc = createCorrugatedContainerTexture('#ca8a04', '#0f172a', 'MSC');
    const texOne = createCorrugatedContainerTexture('#059669', '#d1fae5', 'ONE');
    [texVision, texMaersk, texCosco, texMsc, texOne].forEach((t) =>
      disposableTextures.push(t.map, t.bump)
    );

    const makeMat = (t: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }) =>
      new THREE.MeshStandardMaterial({
        map: t.map,
        bumpMap: t.bump,
        bumpScale: 0.045,
        metalness: 0.38,
        roughness: 0.42,
      });

    const matVision = makeMat(texVision);
    const matMaersk = makeMat(texMaersk);
    const matCosco = makeMat(texCosco);
    const matMsc = makeMat(texMsc);
    const matOne = makeMat(texOne);
    const contMats = [matVision, matMaersk, matCosco, matMsc, matOne];
    const contGeo = new THREE.BoxGeometry(1.12, 1.02, 2.48);

    // Rich Stepped Container Stacking Blocks in the Terminal Yard
    for (let block = 0; block < 7; block++) {
      for (let col = 0; col < 2; col++) {
        const tiers = (block + col) % 3 === 0 ? 3 : 2;
        for (let tier = 0; tier < tiers; tier++) {
          const yc = new THREE.Mesh(contGeo, contMats[(block + col + tier) % contMats.length]);
          yc.position.set(-14.6 - col * 1.28, 2.24 + tier * 1.04, -18 + block * 6.4);
          envGroup.add(yc);
        }
      }
    }

    // 4. Three Detailed Lattice-Truss STS Ship-to-Shore Gantry Cranes!
    const buildLatticeGantryCrane = (zPos: number) => {
      const crane = new THREE.Group();
      crane.position.set(-5.3, 1.7, zPos);

      const cyanSteel = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        metalness: 0.52,
        roughness: 0.32,
      });
      const amberSteel = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.48,
        roughness: 0.34,
      });
      const cableMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });

      // 4 Slim Lattice Portal Legs + Cross X-Bracing Struts
      const legCoords = [
        [-1.85, -1.65],
        [1.85, -1.65],
        [-1.85, 1.65],
        [1.85, 1.65],
      ];
      legCoords.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 9.0, 0.24), cyanSteel);
        leg.position.set(lx, 4.5, lz);
        crane.add(leg);
      });

      // Horizontal Portal Tie Beams & Diagonal Braces (Open realistic lattice — NOT solid walls!)
      [3.2, 6.2, 8.8].forEach((hy) => {
        [-1.65, 1.65].forEach((lz) => {
          const tie = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.18), cyanSteel);
          tie.position.set(0, hy, lz);
          crane.add(tie);
        });
        [-1.85, 1.85].forEach((lx) => {
          const sideTie = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 3.4), cyanSteel);
          sideTie.position.set(lx, hy, 0);
          crane.add(sideTie);
        });
      });

      // Diagonal Bracing Bars
      [-1.65, 1.65].forEach((lz) => {
        const diag = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.12), amberSteel);
        diag.position.set(0, 4.7, lz);
        diag.rotation.z = 0.62;
        crane.add(diag);
      });

      // Upper Machinery Cabin (compact & glazed)
      const machHouse = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 2.2), cyanSteel);
      machHouse.position.set(-0.5, 9.35, 0);
      crane.add(machHouse);

      // Tall Open A-Frame Apex Tower & Suspension Forestay Rods
      [-1.1, 1.1].forEach((lz) => {
        const aLeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.6, 8), cyanSteel);
        aLeg1.position.set(0.3, 11.7, lz * 0.65);
        aLeg1.rotation.x = lz > 0 ? -0.08 : 0.08;
        crane.add(aLeg1);
      });

      const redStrobe = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      redStrobe.position.set(0.3, 14.6, 0);
      crane.add(redStrobe);

      // Cantilevered Ocean Boom (Twin parallel lattice girders + suspension cables!)
      const boomPivot = new THREE.Group();
      boomPivot.position.set(1.3, 8.9, 0);
      crane.add(boomPivot);

      [-0.78, 0.78].forEach((bz) => {
        const girder = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.34, 0.24), amberSteel);
        girder.position.set(3.8, 0, bz);
        boomPivot.add(girder);
      });
      for (let gx = -2; gx <= 9.5; gx += 1.6) {
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 1.6), amberSteel);
        cross.position.set(gx, 0, 0);
        boomPivot.add(cross);
      }

      // Forestay Cable from Apex to Boom Tip
      const stayCable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 10.2, 6), cableMat);
      stayCable.position.set(4.2, 2.7, 0);
      stayCable.rotation.z = -1.04;
      boomPivot.add(stayCable);

      // Moving Trolley + Glazed Steel Operator Cab + 4 Thin Steel Wire Ropes + Hydraulic Spreader
      const trolley = new THREE.Group();
      trolley.position.set(-1.1, -0.22, 0);
      boomPivot.add(trolley);

      const darkSteelMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.6,
        roughness: 0.35,
      });
      const wireRopeMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.75,
        roughness: 0.25,
      });

      const trolleyFrame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.28, 1.72), darkSteelMat);
      trolley.add(trolleyFrame);

      const trolleyRailTrim = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 1.76), cyanSteel);
      trolleyRailTrim.position.y = 0.16;
      trolley.add(trolleyRailTrim);

      const opCabFrame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.54), darkSteelMat);
      opCabFrame.position.set(-0.28, -0.32, 0.52);
      trolley.add(opCabFrame);

      const opCabGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.24, 0.56),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0x0284c7),
          emissiveIntensity: 0.45,
          roughness: 0.15,
        })
      );
      opCabGlass.position.set(-0.28, -0.33, 0.52);
      trolley.add(opCabGlass);

      // 4 Thin Steel Hoist Wire Ropes (unit length 1.0 centered at y=0, scaled dynamically by cableLen)
      const cables = new THREE.Group();
      [
        [-0.44, -0.92],
        [0.44, -0.92],
        [-0.44, 0.92],
        [0.44, 0.92],
      ].forEach(([rx, rz]) => {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 6), wireRopeMat);
        rope.position.set(rx, 0, rz);
        cables.add(rope);
      });
      cables.position.set(0, -0.9, 0);
      cables.scale.y = 1.8;
      trolley.add(cables);

      // Detailed Yellow/Charcoal Hydraulic Telescopic Container Spreader with 4 Twistlock Corner Castings
      const spreader = new THREE.Group();
      const spreaderMainBeam = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 2.46), amberSteel);
      spreader.add(spreaderMainBeam);
      const spreaderCenterGear = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.68), darkSteelMat);
      spreaderCenterGear.position.y = 0.12;
      spreader.add(spreaderCenterGear);
      [
        [-0.52, -1.16],
        [0.52, -1.16],
        [-0.52, 1.16],
        [0.52, 1.16],
      ].forEach(([tx, tz]) => {
        const cornerLock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.18), darkSteelMat);
        cornerLock.position.set(tx, -0.04, tz);
        spreader.add(cornerLock);
      });
      spreader.position.set(0, -1.8, 0);
      trolley.add(spreader);

      envGroup.add(crane);
      return { crane, boomPivot, trolley, cables, spreader };
    };

    const mainCrane = buildLatticeGantryCrane(-1.2);
    const destCrane = buildLatticeGantryCrane(7.6);
    destCrane.trolley.position.x = 1.4;
    destCrane.cables.scale.y = 1.4;
    destCrane.cables.position.y = -0.7;
    destCrane.spreader.position.y = -1.4;
    const rearCrane = buildLatticeGantryCrane(-10.2);
    rearCrane.trolley.position.x = 1.1;
    rearCrane.cables.scale.y = 1.4;
    rearCrane.cables.position.y = -0.7;
    rearCrane.spreader.position.y = -1.4;

    // 5. Sculpted Harbor Escort Tugboat bobbing near the bow!
    const tugGroup = new THREE.Group();
    tugGroup.position.set(6.8, -0.12, 9.5);
    scene.add(tugGroup);
    const tugRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.25 });
    const tugDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const tugHullBody = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.58, 2.4), tugRedMat);
    tugGroup.add(tugHullBody);
    const tugBowRound = new THREE.Mesh(new THREE.CylinderGeometry(0.77, 0.68, 0.58, 16), tugRedMat);
    tugBowRound.position.set(0, 0, 1.2);
    tugGroup.add(tugBowRound);
    const tugFender = new THREE.Mesh(new THREE.TorusGeometry(0.79, 0.09, 8, 18), tugDarkMat);
    tugFender.rotation.x = Math.PI / 2;
    tugFender.position.set(0, 0.14, 1.18);
    tugGroup.add(tugFender);
    const tugDeckHouse = new THREE.Mesh(
      new THREE.BoxGeometry(1.12, 0.62, 1.25),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    tugDeckHouse.position.set(0, 0.58, 0.15);
    tugGroup.add(tugDeckHouse);
    const tugWheelhouse = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.42, 0.82),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.4, roughness: 0.2 })
    );
    tugWheelhouse.position.set(0, 1.05, 0.28);
    tugGroup.add(tugWheelhouse);
    const tugMast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.9, 6), tugDarkMat);
    tugMast.position.set(0, 1.65, 0.15);
    tugGroup.add(tugMast);

    // 6. Sculpted Realistic 3D Mega Container Ship ("VISION SHIPPING GEMINI")
    const shipGroup = new THREE.Group();
    shipGroup.position.set(2.1, 0.1, 0);
    scene.add(shipGroup);

    const hullShape = new THREE.Shape();
    hullShape.moveTo(-2.55, -10.8);
    hullShape.lineTo(2.55, -10.8);
    hullShape.lineTo(2.65, 7.2);
    hullShape.quadraticCurveTo(2.35, 11.4, 0, 13.6);
    hullShape.quadraticCurveTo(-2.35, 11.4, -2.65, 7.2);
    hullShape.closePath();

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 2.35,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.18,
      bevelThickness: 0.2,
    });
    hullGeo.rotateX(Math.PI / 2);

    const hullMesh = new THREE.Mesh(
      hullGeo,
      new THREE.MeshStandardMaterial({
        color: 0x0b2a5b,
        metalness: 0.45,
        roughness: 0.36,
      })
    );
    hullMesh.position.y = 2.05;
    hullMesh.userData = { isShip: true };
    shipGroup.add(hullMesh);

    // Crimson Waterline & Bulbous Bow Prow
    const redAntiFoulMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.5 });
    const waterline = new THREE.Mesh(new THREE.BoxGeometry(5.32, 0.5, 22.0), redAntiFoulMat);
    waterline.position.set(0, -0.08, 0.6);
    shipGroup.add(waterline);

    const bulbousNose = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 14), redAntiFoulMat);
    bulbousNose.scale.set(0.95, 0.72, 2.2);
    bulbousNose.position.set(0, -0.18, 13.5);
    shipGroup.add(bulbousNose);

    const goldStripe = new THREE.Mesh(
      new THREE.BoxGeometry(5.42, 0.16, 20.4),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    goldStripe.position.set(0, 1.6, 0.4);
    shipGroup.add(goldStripe);

    // Forward White Forecastle Breakwater & Bow Mast
    const whiteSuperMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.18,
    });
    const bowShield = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.85, 0.45), whiteSuperMat);
    bowShield.position.set(0, 2.55, 10.6);
    shipGroup.add(bowShield);

    const bowRadarPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.13, 2.8, 8),
      whiteSuperMat
    );
    bowRadarPole.position.set(0, 3.6, 12.1);
    shipGroup.add(bowRadarPole);

    // Sculpted Multi-Tier White Accommodation Tower & Swept Navigation Bridge Wings
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(0, 2.15, -6.8);
    shipGroup.add(bridgeGroup);

    const accomLower = new THREE.Mesh(new THREE.BoxGeometry(4.45, 1.65, 2.6), whiteSuperMat);
    accomLower.position.y = 0.82;
    accomLower.userData = { isShip: true };
    bridgeGroup.add(accomLower);

    const accomUpper = new THREE.Mesh(new THREE.BoxGeometry(3.95, 1.55, 2.15), whiteSuperMat);
    accomUpper.position.set(0, 2.38, 0.12);
    accomUpper.userData = { isShip: true };
    bridgeGroup.add(accomUpper);

    // Subtle Dark-Sapphire Porthole Window Strips across 4 Decks
    const portholeMat = new THREE.MeshStandardMaterial({
      color: 0x0c2d6b,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });
    [0.52, 1.15].forEach((wy) => {
      const wRow = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.13, 2.64), portholeMat);
      wRow.position.y = wy;
      bridgeGroup.add(wRow);
    });
    [1.95, 2.58].forEach((wy) => {
      const wRow = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.13, 2.2), portholeMat);
      wRow.position.set(0, wy, 0.12);
      bridgeGroup.add(wRow);
    });

    // Wide Cantilevered Port & Starboard Navigation Bridge Wings + Visor Roof
    const bridgeWings = new THREE.Mesh(new THREE.BoxGeometry(5.85, 0.58, 1.32), whiteSuperMat);
    bridgeWings.position.set(0, 3.38, 0.42);
    bridgeGroup.add(bridgeWings);

    const bridgeVisorRoof = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.12, 1.5), whiteSuperMat);
    bridgeVisorRoof.position.set(0, 3.7, 0.46);
    bridgeGroup.add(bridgeVisorRoof);

    const bridgeWindowsMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.72,
    });
    const bridgeGlass = new THREE.Mesh(
      new THREE.BoxGeometry(5.76, 0.28, 1.38),
      bridgeWindowsMat
    );
    bridgeGlass.position.set(0, 3.42, 0.44);
    bridgeGroup.add(bridgeGlass);

    // Orange Free-Fall Lifeboats & Twin-Pipe Navy/Gold Funnel Casing + Mast Rigging
    const boatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
    [-2.35, 2.35].forEach((bx) => {
      const lb = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 6, 10), boatMat);
      lb.rotation.x = Math.PI / 2;
      lb.position.set(bx, 1.82, -0.25);
      bridgeGroup.add(lb);
    });

    const funnelStack = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.65, 1.38),
      new THREE.MeshStandardMaterial({ color: 0x0b2a5b, roughness: 0.35, metalness: 0.35 })
    );
    funnelStack.position.set(0, 3.75, -0.92);
    bridgeGroup.add(funnelStack);

    const funnelGoldBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.32, 1.42),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5, roughness: 0.3 })
    );
    funnelGoldBand.position.set(0, 4.18, -0.92);
    bridgeGroup.add(funnelGoldBand);

    [-0.24, 0.24].forEach((px) => {
      const exhaustPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.45, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6 })
      );
      exhaustPipe.position.set(px, 4.72, -0.92);
      bridgeGroup.add(exhaustPipe);
    });

    const radarMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.12, 1.15, 8),
      whiteSuperMat
    );
    radarMast.position.set(0, 4.25, 0.42);
    bridgeGroup.add(radarMast);

    const radarSpinner = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.1, 0.16),
      new THREE.MeshBasicMaterial({ color: 0xfde047 })
    );
    radarSpinner.position.set(0, 4.84, 0.42);
    bridgeGroup.add(radarSpinner);

    const shipFloodLight = new THREE.PointLight(0xfef08a, 0.4, 34);
    shipFloodLight.position.set(0, 8.2, -2.5);
    shipGroup.add(shipFloodLight);

    // Base Multi-Bay Stacked Containers on Ship Deck (4 Columns × 5 Bays × 2 Tiers)
    const colOffsets = [-1.86, -0.62, 0.62, 1.86];
    for (let bz = -1; bz <= 3; bz++) {
      if (bz === 0) {
        // Leave top slot on Bay 0 ready for the 4 Hero Crane-Loaded Containers!
        colOffsets.forEach((cx, ci) => {
          const base = new THREE.Mesh(contGeo, contMats[(ci + 2) % contMats.length]);
          base.position.set(cx, 2.68, -1.2);
          base.userData = { isShip: true };
          shipGroup.add(base);
        });
        continue;
      }
      for (let tier = 0; tier < 2; tier++) {
        colOffsets.forEach((cx, ci) => {
          const deckCont = new THREE.Mesh(
            contGeo,
            contMats[Math.abs(bz + tier + ci) % contMats.length]
          );
          deckCont.position.set(cx, 2.68 + tier * 1.04, -1.2 + bz * 2.75);
          deckCont.userData = { isShip: true };
          shipGroup.add(deckCont);
        });
      }
    }

    // 4 Animated Hero Containers Hoisted by the Lattice STS Crane onto the Ship!
    const heroContainers = [
      {
        mesh: new THREE.Mesh(contGeo, matVision),
        dockPos: new THREE.Vector3(-7.4, 2.24, -1.2),
        deckLocalPos: new THREE.Vector3(-1.86, 3.73, -1.2),
      },
      {
        mesh: new THREE.Mesh(contGeo, matMaersk),
        dockPos: new THREE.Vector3(-8.8, 2.24, -1.2),
        deckLocalPos: new THREE.Vector3(-0.62, 3.73, -1.2),
      },
      {
        mesh: new THREE.Mesh(contGeo, matCosco),
        dockPos: new THREE.Vector3(-7.4, 3.28, -1.2),
        deckLocalPos: new THREE.Vector3(0.62, 3.73, -1.2),
      },
      {
        mesh: new THREE.Mesh(contGeo, matMsc),
        dockPos: new THREE.Vector3(-8.8, 3.28, -1.2),
        deckLocalPos: new THREE.Vector3(1.86, 3.73, -1.2),
      },
    ];
    heroContainers.forEach((hc) => {
      hc.mesh.position.copy(hc.dockPos);
      hc.mesh.userData = { isShip: true };
      scene.add(hc.mesh);
    });

    // Fleet of Articulated White Freight Trucks on the Terminal Highway + Act 5 Dispatch Truck!
    const makeSemiTruck = (zPos: number, withCargo: boolean) => {
      const tg = new THREE.Group();
      tg.position.set(-7.6, 1.72, zPos);

      const cabMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.28, 1.38, 1.55),
        whiteSuperMat
      );
      cabMesh.position.set(0, 0.85, 2.25);
      tg.add(cabMesh);

      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.45, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      windshield.position.set(0, 1.12, 3.04);
      tg.add(windshield);

      const chassis = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.24, 3.5),
        new THREE.MeshStandardMaterial({ color: 0x334155 })
      );
      chassis.position.set(0, 0.36, -0.05);
      tg.add(chassis);

      const cargoBox = new THREE.Mesh(contGeo, matVision);
      cargoBox.position.set(0, 1.0, -0.05);
      cargoBox.visible = withCargo;
      tg.add(cargoBox);

      scene.add(tg);
      return { tg, cargoBox };
    };

    makeSemiTruck(-12.5, true);
    makeSemiTruck(-19.5, true);
    const deliveryTruck = makeSemiTruck(7.6, false);
    const truckHeadlight = new THREE.PointLight(0xfef08a, 0, 14);
    truckHeadlight.position.set(0, 0.9, 3.4);
    deliveryTruck.tg.add(truckHeadlight);

    // Raycaster: Click on 3D Vessel opens Real DB Shipments Inspector
    const raycaster = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let downXY = { x: 0, y: 0 };

    const onDomDown = (e: PointerEvent) => {
      downXY = { x: e.clientX, y: e.clientY };
    };
    const onDomUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downXY.x, e.clientY - downXY.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, camera);
      if (raycaster.intersectObjects(shipGroup.children, true).length > 0) {
        setShipInspectorOpen(true);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDomDown);
    renderer.domElement.addEventListener('pointerup', onDomUp);

    // GSAP ScrollTrigger Scrubbing across the 5 Container-Loading & Departure Acts!
    gsap.registerPlugin(ScrollTrigger);
    let stInstance: ScrollTrigger | null = null;
    if (runwayRef.current) {
      stInstance = ScrollTrigger.create({
        trigger: runwayRef.current,
        start: 'top top+=74',
        end: 'bottom bottom',
        scrub: 0.6,
        onUpdate: (self) => {
          if (modeRef.current === 'SCROLL') {
            const p = self.progress;
            progressRef.current = p;
            setProgress(p);
            setActiveAct(p < 0.16 ? 1 : p < 0.5 ? 2 : p < 0.68 ? 3 : p < 0.86 ? 4 : 5);
          }
        },
      });
    }

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 1040;
      const nh = container.clientHeight || 580;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let smoothP = progressRef.current;
    let rafId = 0;
    const t0 = performance.now();

    const applySceneStage = (p: number, sec: number) => {
      // Natural Vessel & Tugboat Buoyancy + Radar Spin
      shipGroup.rotation.z = Math.sin(sec * 1.35) * 0.012;
      shipGroup.rotation.x = Math.cos(sec * 1.05) * 0.008;
      radarSpinner.rotation.y = sec * 3.5;

      tugGroup.position.y = -0.15 + Math.sin(sec * 2.0) * 0.06;
      tugGroup.rotation.z = Math.cos(sec * 1.7) * 0.03;

      // Blinking Channel Buoys
      const blink = Math.sin(sec * 4.2) > 0 ? 1 : 0.35;
      buoys.forEach((b) => {
        b.scale.setScalar(0.85 + blink * 0.25);
      });

      // STAGE 2 (0.14 .. 0.50): Lattice STS Gantry Crane Hoisting & Stacking all 4 Hero Containers!
      const loadPhase = THREE.MathUtils.clamp((p - 0.12) / 0.38, 0, 1);
      const perCont = loadPhase * heroContainers.length;

      let trolleyX = -2.1;
      let cableLen = 2.5;

      heroContainers.forEach((hc, idx) => {
        const localT = THREE.MathUtils.clamp(perCont - idx, 0, 1);
        const shipWorldSlot = hc.deckLocalPos.clone().add(shipGroup.position);

        if (localT <= 0) {
          hc.mesh.position.copy(hc.dockPos);
          hc.mesh.rotation.set(0, 0, 0);
        } else if (localT >= 1) {
          hc.mesh.position.copy(shipWorldSlot);
          hc.mesh.rotation.copy(shipGroup.rotation);
        } else {
          const liftY = 7.45;
          if (localT < 0.28) {
            const u = localT / 0.28;
            hc.mesh.position.set(
              hc.dockPos.x,
              THREE.MathUtils.lerp(hc.dockPos.y, liftY, u),
              hc.dockPos.z
            );
          } else if (localT < 0.74) {
            const u = (localT - 0.28) / 0.46;
            hc.mesh.position.set(
              THREE.MathUtils.lerp(hc.dockPos.x, shipWorldSlot.x, u),
              liftY,
              THREE.MathUtils.lerp(hc.dockPos.z, shipWorldSlot.z, u)
            );
          } else {
            const u = (localT - 0.74) / 0.26;
            hc.mesh.position.set(
              shipWorldSlot.x,
              THREE.MathUtils.lerp(liftY, shipWorldSlot.y, u),
              shipWorldSlot.z
            );
          }
          trolleyX = hc.mesh.position.x - (-5.3 + 1.3);
          // Trolley world Y = 1.7 + 8.9 - 0.22 = 10.38; top of container = hc.mesh.position.y + 0.52 -> spreader kisses container top cleanly!
          cableLen = Math.max(1.05, 10.38 - (hc.mesh.position.y + 0.58));
        }
      });

      if (loadPhase > 0 && loadPhase < 1) {
        mainCrane.trolley.position.x = trolleyX;
        mainCrane.cables.scale.y = cableLen;
        mainCrane.cables.position.y = -cableLen * 0.5;
        mainCrane.spreader.position.y = -cableLen;
      } else {
        mainCrane.trolley.position.x = loadPhase >= 1 ? 1.8 : -2.1;
        mainCrane.cables.scale.y = 1.5;
        mainCrane.cables.position.y = -0.75;
        mainCrane.spreader.position.y = -1.5;
      }

      // STAGE 3 (0.50 .. 0.68): Vessel Systems & Floodlights Ignite + Boom Raises!
      const sysPower = THREE.MathUtils.clamp((p - 0.46) / 0.1, 0, 1);
      shipFloodLight.intensity = 0.6 + sysPower * 5.2;
      bridgeWindowsMat.opacity = 0.45 + sysPower * 0.55;

      // STAGE 4 (0.56 .. 0.86): Departure & Open-Channel Sailing with Foamy Kelvin Wake!
      const sailT =
        p < 0.86
          ? THREE.MathUtils.clamp((p - 0.56) / 0.3, 0, 1)
          : THREE.MathUtils.clamp(1 - (p - 0.86) / 0.08, 0, 1);

      mainCrane.boomPivot.rotation.z = Math.sin(sailT * Math.PI) * 0.48;
      const shipZ = sailT * 30;
      shipGroup.position.z = shipZ;
      tugGroup.position.z = 9.5 + sailT * 20;

      waterMat.uniforms.uShipZ.value = shipZ;
      waterMat.uniforms.uSailing.value = p >= 0.55 && p < 0.88 ? 1.0 : 0.0;

      // STAGE 5 (0.86 .. 1.00): Arrival at Destination Terminal & Delivery Semi-Truck Dispatch!
      const arrT = THREE.MathUtils.clamp((p - 0.87) / 0.12, 0, 1);
      deliveryTruck.cargoBox.visible = arrT > 0.16;
      truckHeadlight.intensity = arrT > 0.22 ? 4.2 : 0;
      deliveryTruck.tg.position.z = 7.6 + Math.max(0, arrT - 0.32) * 22;

      // Smooth Cinematic Camera Choreography across all 5 Harbor Environments
      controls.enabled = modeRef.current === 'FREE_3D';
      if (modeRef.current === 'SCROLL') {
        const camPos = new THREE.Vector3();
        const camLook = new THREE.Vector3();

        if (p < 0.16) {
          // Stage 1: Wide Sweeping Harbor, Warehouses, Floodlight Towers & Yard
          const u = p / 0.16;
          camPos.set(
            THREE.MathUtils.lerp(22, 14.5, u),
            THREE.MathUtils.lerp(12.5, 9.0, u),
            THREE.MathUtils.lerp(24, 15.5, u)
          );
          camLook.set(-3.5, 3.2, -1.0);
        } else if (p < 0.5) {
          // Stage 2: Crisp Close-Up on Lattice STS Gantry Crane Stuffing Containers onto Vessel!
          const u = (p - 0.16) / 0.34;
          camPos.set(
            THREE.MathUtils.lerp(14.5, 9.6, u),
            THREE.MathUtils.lerp(9.0, 6.8, u),
            THREE.MathUtils.lerp(15.5, 11.2, u)
          );
          camLook.set(-1.6, 4.1, -1.2);
        } else if (p < 0.68) {
          // Stage 3: Vessel Bridge Ignition, Tugboat & Raised Crane Boom
          const u = (p - 0.5) / 0.18;
          camPos.set(
            THREE.MathUtils.lerp(9.6, 12.2, u),
            THREE.MathUtils.lerp(6.8, 7.4, u),
            shipZ + THREE.MathUtils.lerp(11.2, 16.5, u)
          );
          camLook.set(1.8, 3.4, shipZ + 1.0);
        } else if (p < 0.86) {
          // Stage 4: Dynamic Bow-Quarter Tracking Shot as Vessel Cruises Past Channel Buoys & Coastal Skyline!
          const u = (p - 0.68) / 0.18;
          camPos.set(
            THREE.MathUtils.lerp(12.2, 14.0, u),
            THREE.MathUtils.lerp(7.4, 6.2, u),
            shipZ + THREE.MathUtils.lerp(16.5, 18.5, u)
          );
          camLook.set(2.1, 2.5, shipZ + 2.5);
        } else {
          // Stage 5: Destination Quay Unloading & Lit Highway Semi-Truck Departure
          const u = (p - 0.86) / 0.14;
          camPos.set(
            THREE.MathUtils.lerp(11.0, 6.5, u),
            THREE.MathUtils.lerp(7.2, 5.4, u),
            THREE.MathUtils.lerp(18.5, 22.0, u)
          );
          camLook.set(-4.5, 2.4, 9.0 + u * 8.0);
        }

        camera.position.lerp(camPos, 0.12);
        controls.target.lerp(camLook, 0.14);
        camera.lookAt(controls.target);
      } else {
        controls.update();
      }
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const sec = Math.max(0, (now - t0) * 0.001);
      waterMat.uniforms.uTime.value = sec;

      smoothP += (progressRef.current - smoothP) * 0.14;
      applySceneStage(smoothP, sec);
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      stInstance?.kill();
      controls.dispose();
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onDomDown);
      renderer.domElement.removeEventListener('pointerup', onDomUp);
      disposableTextures.forEach((t) => t.dispose());
      disposeThreeScene(scene, renderer);
    };
  }, []);

  const destLabel = DEST_TERMINAL_LABELS[selectedCountry];

  const acts = [
    {
      id: 1,
      pct: 0.06,
      badge: '01 • PORT CONSOLIDATION YARD',
      title: tx('مستودع وساحة فرز الحاويات بميناء الصين', 'China Terminal Consolidation & Inspection Yard'),
      desc: tx(
        'وصول الشاحنات من مصانع إيوو وكوانزو وشينزن إلى ساحة الميناء المضاءة تحت أبراج الفحص.',
        'Factory trucks arrive at our floodlit terminal yard for CBM verification and container sealing.'
      ),
    },
    {
      id: 2,
      pct: 0.34,
      badge: '02 • GANTRY CRANE LOADING',
      title: tx('تعبئة ورصّ الحاويات بالرافعات العملاقة على السفينة', 'STS Gantry Cranes Loading Containers onto Vessel'),
      desc: tx(
        'رافعات الرصيف الشبكية ترفع الحاويات بالكابلات الفولاذية وترصّها بإحكام داخل عنابر السفينة.',
        'Articulated lattice STS gantry cranes hoist and lock corrugated containers into cellular deck bays.'
      ),
    },
    {
      id: 3,
      pct: 0.56,
      badge: '03 • VESSEL IGNITION & TUGBOAT',
      title: tx('إضاءة برج القيادة ومرافقة القاطرات البحرية', 'Bridge Systems Ignition & Harbor Tugboat Escort'),
      desc: tx(
        'تشغيل رادار وكشافات السفينة ورفع ذراع الرافعة مع مرافقة القاطرة البحرية لفك الرسو بأمان.',
        'Navigation radar and floodlights ignite as the crane boom raises and the harbor tugboat escorts.'
      ),
    },
    {
      id: 4,
      pct: 0.76,
      badge: '04 • CHANNEL & OPEN-SEA SAILING',
      title: tx('الإبحار عبر الممر الملاحي والمحيط المفتوح', 'Deep-Water Channel Departure & Ocean Transit'),
      desc: tx(
        'انطلاق السفينة بكامل حمولتها بين عوامات الملاحة المضيئة وشق الأمواج نحو الشرق الأوسط.',
        'Cruising past illuminated channel buoys with foaming Kelvin bow wake toward Middle East ports.'
      ),
    },
    {
      id: 5,
      pct: 0.96,
      badge: '05 • PORT UNLOADING & DOORSTEP TRUCK',
      title: tx(
        `التفريغ في ${destLabel.ar} وانطلاق شاحنة مخزنك`,
        `Unloading at ${destLabel.en} & Warehouse Truck Dispatch`
      ),
      desc: tx(
        'استلام الحاوية بعد الإفراج الجمركي وتحميلها مباشرة على شاحنة الأسطول المتجهة لباب مخزنك.',
        'Direct customs release onto our articulated delivery truck departing down the terminal highway.'
      ),
    },
  ];

  const currentActObj = acts.find((a) => a.id === activeAct) || acts[0];

  const jumpToAct = (actNum: number, targetPct: number) => {
    setActiveAct(actNum);
    progressRef.current = targetPct;
    setProgress(targetPct);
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
        <div className="relative flex-1 rounded-[32px] overflow-hidden border border-sky-400/35 shadow-[0_30px_85px_rgba(1,6,18,0.9),inset_0_1px_1px_rgba(255,255,255,0.28)] bg-[#041128]">
          {/* Top Bar: Scroll Sync vs Free 3D Orbit + Destination Port + Live DB Shipments */}
          <div className="absolute top-3.5 inset-x-3.5 sm:top-4 sm:inset-x-5 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto rim-lit-capsule p-1 rounded-full flex items-center gap-1 shadow-2xl">
              <button
                type="button"
                onClick={() => setMode('SCROLL')}
                className={`px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-black transition-all flex items-center gap-1.5 ${
                  mode === 'SCROLL'
                    ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 shadow-md'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>{tx('تعبئة الحاويات بالـ Scroll', 'Scroll Container Stuffing')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('FREE_3D')}
                className={`px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-black transition-all flex items-center gap-1.5 ${
                  mode === 'FREE_3D'
                    ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-navy-950 shadow-md'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
                <span>{tx('تحكم حر 360° بالميناء', 'Free 360° Harbor Orbit')}</span>
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
              <div className="hidden md:flex items-center gap-1 rim-lit-capsule p-1 rounded-full">
                {(['EG', 'SA', 'AE'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onSelectCountry?.(code)}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition flex items-center gap-1.5 ${
                      selectedCountry === code
                        ? 'bg-gold-400 text-navy-950 font-black'
                        : 'text-slate-200 hover:text-white'
                    }`}
                  >
                    <CountryFlag code={code as FlagCode} />
                    <span>
                      {code === 'EG'
                        ? tx('مصر', 'Egypt')
                        : code === 'SA'
                        ? tx('السعودية', 'Saudi')
                        : tx('الإمارات', 'UAE')}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShipInspectorOpen(true)}
                className="px-4 py-1.5 rounded-full rim-lit-capsule border-emerald-400/50 text-emerald-300 hover:bg-emerald-400 hover:text-navy-950 text-[11px] sm:text-xs font-black transition flex items-center gap-1.5 shadow-lg"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <Ship className="w-3.5 h-3.5" />
                <span>{tx('شحنات حقيقية على السفينة', 'Live Vessel Cargo')}</span>
              </button>
            </div>
          </div>

          {/* 3D WebGL Realistic Harbor, Lattice Cranes, Warehouses, Floodlights & Mega-Ship Viewport */}
          {webglReady ? (
            <div
              ref={canvasWrapRef}
              className={`w-full h-full relative z-10 ${
                mode === 'FREE_3D' ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gold-300 text-sm font-bold">
              3D Harbor Simulation Ready
            </div>
          )}

          {/* Bottom 5-Stage Container Loading Story & Scrubber */}
          <div className="absolute bottom-3.5 inset-x-3.5 sm:bottom-4 sm:inset-x-5 z-20 flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3 pointer-events-none">
            <div className="pointer-events-auto rim-lit-capsule rounded-3xl p-4 sm:p-5 max-w-xl space-y-1.5 text-white">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-black px-3 py-0.5 rounded-full bg-gold-400/20 border border-gold-400/40 text-gold-300 ltr-num">
                  {currentActObj.badge}
                </span>
                <span className="text-[10px] text-sky-300 font-bold">
                  {mode === 'FREE_3D'
                    ? tx('اسحب بالماوس للدوران والتقريب 360° حول الرصيف والسفينة', 'Drag & Zoom 360° Around Cranes & Ship')
                    : tx('انزل بالـ Scroll لمشاهدة الرافعات ترصّ الحاويات وتبحر بالسفينة', 'Scroll to hoist containers & launch vessel')}
                </span>
              </div>
              <h3 className="text-sm sm:text-lg font-black text-white leading-snug">
                {currentActObj.title}
              </h3>
              <p className="text-xs text-slate-200/90 leading-relaxed">{currentActObj.desc}</p>
            </div>

            <div className="pointer-events-auto rim-lit-capsule rounded-3xl p-3 space-y-2.5 lg:w-[440px] text-white">
              <div className="grid grid-cols-5 gap-1.5">
                {acts.map((act) => {
                  const isCurr = activeAct === act.id;
                  const isPassed = progress >= act.pct - 0.03;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => jumpToAct(act.id, act.pct)}
                      className={`py-2 px-1 rounded-2xl text-center transition-all ${
                        isCurr
                          ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black shadow-md scale-105'
                          : isPassed
                          ? 'bg-sky-400/20 border border-sky-400/35 text-sky-100 font-bold'
                          : 'bg-white/5 text-slate-300 hover:text-white'
                      }`}
                    >
                      <span className="block font-mono text-[10px] ltr-num">0{act.id}</span>
                      <span className="block text-[9px] truncate mt-0.5">
                        {act.id === 1
                          ? tx('ساحة الميناء', 'Yard')
                          : act.id === 2
                          ? tx('تعبئة الرافعة', 'Loading')
                          : act.id === 3
                          ? tx('تشغيل السفينة', 'Systems')
                          : act.id === 4
                          ? tx('الإبحار', 'Sailing')
                          : tx('شاحنة المخزن', 'Truck')}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 px-1" dir="ltr">
                <Play className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(progress * 100)}
                  onChange={(e) => {
                    const val = Number(e.target.value) / 100;
                    if (mode !== 'FREE_3D') setMode('FREE_3D');
                    progressRef.current = val;
                    setProgress(val);
                    setActiveAct(val < 0.16 ? 1 : val < 0.5 ? 2 : val < 0.68 ? 3 : val < 0.86 ? 4 : 5);
                  }}
                  aria-label="Container Loading Timeline Scrubber"
                  className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
                <span className="font-mono text-[11px] text-gold-300 font-black w-10 text-right ltr-num">
                  {Math.round(progress * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Real Operational DB Shipments Inspector */}
          {shipInspectorOpen && (
            <div
              onClick={() => setShipInspectorOpen(false)}
              className="absolute inset-0 z-30 bg-[#020816]/80 backdrop-blur-md flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="rim-lit-capsule rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 border border-sky-300/45 shadow-2xl text-white"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {tx('بيانات تشغيلية حقيقية من قاعدة البيانات', 'Verified Live DB Shipments')}
                    </span>
                    <h4 className="text-lg font-black mt-1.5">
                      {tx('الشحنات الفعلية المسجلة حالياً على السفينة', 'Active Live Shipments Aboard')}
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
                      className="p-3.5 rounded-2xl bg-[#041028]/90 border border-sky-400/25 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-sm text-gold-300 ltr-num">
                            {sh.trackingNumber}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 font-mono ltr-num">
                            Stage {sh.currentStageIndex}/11
                          </span>
                        </div>
                        <div className="text-xs text-white font-bold truncate">
                          {sh.vesselName || 'COSCO SHIPPING GEMINI'} •{' '}
                          <span className="font-mono text-slate-300 ltr-num">{sh.containerNumber}</span>
                        </div>
                        <div className="text-[11px] text-slate-300 truncate">
                          {localizeLogisticsText(sh.supplierCity, lang, 'general')} ➔{' '}
                          {localizeLogisticsText(sh.destinationPort, lang, 'general')}
                        </div>
                      </div>

                      <Link
                        href={`/track?number=${sh.trackingNumber}`}
                        className="px-4 py-2 rounded-full bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs shrink-0 flex items-center gap-1 shadow-md"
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

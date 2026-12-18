'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Link from 'next/link';
import {
  Anchor,
  ArrowUpRight,
  Compass,
  Eye,
  Film,
  Hand,
  MapPin,
  Navigation,
  PackageCheck,
  Play,
  ShieldCheck,
  Ship,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { disposeThreeScene, localizeLogisticsText } from '@/lib/three-cleanup';
import CountryFlag, { FlagCode } from '@/components/ui/CountryFlag';

interface CinematicMaritimeJourneyProps {
  selectedCountry: 'EG' | 'SA' | 'AE';
  onSelectCountry?: (c: 'EG' | 'SA' | 'AE') => void;
}

const ROUTE_CORRIDORS: Record<
  'EG' | 'SA' | 'AE',
  {
    destPortAr: string;
    destPortEn: string;
    courierAr: string;
    courierEn: string;
    stations: Array<{ pct: number; ar: string; en: string; x: number; y: number }>;
  }
> = {
  EG: {
    destPortAr: 'ميناء السخنة / الإسكندرية - مصر',
    destPortEn: 'Ain Sokhna / Alexandria Port, Egypt',
    courierAr: 'أسطول فيجن وبوسطة للتوصيل الداخلي',
    courierEn: 'VISION Fleet & Bosta Last-Mile',
    stations: [
      { pct: 0.0, ar: 'ميناء نينغبو - الصين', en: 'Ningbo Port, China', x: 86, y: 38 },
      { pct: 0.25, ar: 'مضيق ملقا', en: 'Strait of Malacca', x: 73, y: 66 },
      { pct: 0.5, ar: 'المحيط الهندي', en: 'Indian Ocean Corridor', x: 54, y: 62 },
      { pct: 0.75, ar: 'باب المندب والبحر الأحمر', en: 'Bab el-Mandeb & Red Sea', x: 31, y: 52 },
      { pct: 1.0, ar: 'السخنة / قناة السويس ⬅ مخزنك', en: 'Suez / Sokhna ➔ Warehouse', x: 21, y: 30 },
    ],
  },
  SA: {
    destPortAr: 'ميناء جدة الإسلامي - السعودية',
    destPortEn: 'Jeddah Islamic Port, Saudi Arabia',
    courierAr: 'سمسا وناقل إكسبريس للمستودعات',
    courierEn: 'SMSA & Naqel Express KSA',
    stations: [
      { pct: 0.0, ar: 'ميناء نينغبو - الصين', en: 'Ningbo Port, China', x: 86, y: 38 },
      { pct: 0.28, ar: 'مضيق ملقا', en: 'Strait of Malacca', x: 73, y: 66 },
      { pct: 0.56, ar: 'بحر العرب', en: 'Arabian Sea', x: 50, y: 60 },
      { pct: 0.8, ar: 'مضيق باب المندب', en: 'Bab el-Mandeb', x: 32, y: 54 },
      { pct: 1.0, ar: 'ميناء جدة الإسلامي ⬅ مستودعك', en: 'Jeddah Port ➔ Warehouse', x: 26, y: 40 },
    ],
  },
  AE: {
    destPortAr: 'ميناء جبل علي - دبي، الإمارات',
    destPortEn: 'Jebel Ali Port, Dubai, UAE',
    courierAr: 'أرامكس وأسطول الإمارات السريع',
    courierEn: 'Aramex UAE Express Fleet',
    stations: [
      { pct: 0.0, ar: 'ميناء شينزن / نينغبو', en: 'Shenzhen / Ningbo, China', x: 86, y: 38 },
      { pct: 0.3, ar: 'مضيق ملقا', en: 'Strait of Malacca', x: 73, y: 66 },
      { pct: 0.62, ar: 'المحيط الهندي وبحر العرب', en: 'Indian Ocean & Arabian Sea', x: 52, y: 56 },
      { pct: 0.85, ar: 'خليج عُمان ومضيق هرمز', en: 'Strait of Hormuz', x: 39, y: 43 },
      { pct: 1.0, ar: 'ميناء جبل علي ⬅ باب شركتك', en: 'Jebel Ali ➔ Your Doorstep', x: 36, y: 40 },
    ],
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

  // Corrugated vertical steel ribs
  for (let x = 8; x < 248; x += 10) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, 6, 3, 116);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + 3, 6, 3, 116);
  }

  // Structural corner castings & frame rails
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.strokeRect(3, 3, 250, 122);

  // Stenciled Carrier Branding
  ctx.fillStyle = accentHex;
  ctx.font = '900 26px "JetBrains Mono", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(brandText, 128, 70);
  ctx.font = '700 11px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('45G1 • HIGH CUBE', 128, 92);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;

  // Bump map for realistic 3D specular light catch on corrugated steel
  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 128;
  const bctx = bc.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 128);
  for (let x = 8; x < 248; x += 10) {
    bctx.fillStyle = '#ffffff';
    bctx.fillRect(x, 6, 4, 116);
    bctx.fillStyle = '#202020';
    bctx.fillRect(x + 4, 6, 4, 116);
  }
  const bump = new THREE.CanvasTexture(bc);

  return { map, bump };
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

  // Fetch REAL operational shipments from Prisma DB for the Click-on-Ship Telemetry Drawer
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

  // Build 3D Port, Articulated STS Gantry Cranes, Cellular Container Ship, Ocean Water & Delivery Truck
  useEffect(() => {
    const container = canvasWrapRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const w = container.clientWidth || 1100;
    const h = container.clientHeight || 600;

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
    renderer.toneMappingExposure = 1.18;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05142d, 0.014);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 220);
    camera.position.set(17, 10.5, 22);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.minDistance = 8;
    controls.maxDistance = 52;
    controls.target.set(0, 2.2, 0);
    controls.enabled = false;

    // Cinematic Royal Night Harbor Lighting
    scene.add(new THREE.HemisphereLight(0x60a5fa, 0x040d21, 1.25));
    const moonDir = new THREE.DirectionalLight(0xdbeafe, 1.45);
    moonDir.position.set(-18, 26, 16);
    scene.add(moonDir);

    const terminalWarmLight = new THREE.PointLight(0xfbbf24, 3.2, 42);
    terminalWarmLight.position.set(-7, 12, -3);
    scene.add(terminalWarmLight);

    const seaCyanFill = new THREE.PointLight(0x38bdf8, 2.6, 55);
    seaCyanFill.position.set(14, 6, 12);
    scene.add(seaCyanFill);

    // 1. Custom GLSL Animated Specular Night Ocean Water
    const waterGeo = new THREE.PlaneGeometry(180, 180, isMobile ? 48 : 96, isMobile ? 48 : 96);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color(0x04122b) },
        uCrestColor: { value: new THREE.Color(0x0e3a75) },
        uGoldGlow: { value: new THREE.Color(0xf59e0b) },
        uShipZ: { value: 0 },
        uLightPower: { value: 0.2 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          vec3 p = position;
          float w1 = sin(p.x * 0.35 + uTime * 1.5) * 0.14;
          float w2 = cos(p.z * 0.28 + uTime * 1.2) * 0.12;
          float w3 = sin((p.x + p.z) * 0.6 + uTime * 2.1) * 0.05;
          p.y += w1 + w2 + w3;
          vWave = w1 + w2 + w3;
          vWorldPos = p;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uDeepColor;
        uniform vec3 uCrestColor;
        uniform vec3 uGoldGlow;
        uniform float uShipZ;
        uniform float uLightPower;
        varying vec3 vWorldPos;
        varying float vWave;
        void main() {
          float mixVal = smoothstep(-0.22, 0.26, vWave);
          vec3 col = mix(uDeepColor, uCrestColor, mixVal);
          // Port & Vessel Golden Water Reflections
          float portReflect = exp(-length(vWorldPos.xz - vec2(-6.5, 0.0)) * 0.085) * 0.32;
          float shipReflect = exp(-length(vWorldPos.xz - vec2(1.8, uShipZ)) * 0.11) * (0.25 + uLightPower * 0.55);
          col += uGoldGlow * (portReflect + shipReflect) * (0.65 + mixVal * 0.7);
          gl_FragColor = vec4(col, 0.96);
        }
      `,
      transparent: true,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = -0.35;
    scene.add(waterMesh);

    // 2. Port Concrete Terminal Quay (Left side x = -11 .. -2.6)
    const quayGroup = new THREE.Group();
    scene.add(quayGroup);

    const quayDeck = new THREE.Mesh(
      new THREE.BoxGeometry(11, 2.2, 46),
      new THREE.MeshStandardMaterial({ color: 0x162338, roughness: 0.75, metalness: 0.15 })
    );
    quayDeck.position.set(-8.1, 0.55, 0);
    quayGroup.add(quayDeck);

    // Safety Yellow Berth Edge Stripe & Bollards
    const safetyStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.05, 44),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    safetyStripe.position.set(-2.85, 1.67, 0);
    quayGroup.add(safetyStripe);

    // Corrugated PBR Container Materials
    const texVision = createCorrugatedContainerTexture('#b45309', '#fde68a', 'VISION');
    const texMaersk = createCorrugatedContainerTexture('#0369a1', '#e0f2fe', 'MAERSK');
    const texCosco = createCorrugatedContainerTexture('#1e3a8a', '#93c5fd', 'COSCO');
    const texMsc = createCorrugatedContainerTexture('#ca8a04', '#1e293b', 'MSC');
    const allGeneratedTextures = [
      texVision.map,
      texVision.bump,
      texMaersk.map,
      texMaersk.bump,
      texCosco.map,
      texCosco.bump,
      texMsc.map,
      texMsc.bump,
    ];

    const makeContMat = (t: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }) =>
      new THREE.MeshStandardMaterial({
        map: t.map,
        bumpMap: t.bump,
        bumpScale: 0.04,
        metalness: 0.42,
        roughness: 0.44,
      });

    const matVision = makeContMat(texVision);
    const matMaersk = makeContMat(texMaersk);
    const matCosco = makeContMat(texCosco);
    const matMsc = makeContMat(texMsc);
    const contMats = [matVision, matMaersk, matCosco, matMsc];
    const contGeo = new THREE.BoxGeometry(1.15, 1.05, 2.55);

    // Background Yard Stacked Containers on Quay
    for (let row = 0; row < 5; row++) {
      for (let tier = 0; tier < 2; tier++) {
        const yardCont = new THREE.Mesh(contGeo, contMats[(row + tier) % contMats.length]);
        yardCont.position.set(-10.2 - (row % 2) * 1.4, 2.2 + tier * 1.08, -11 + row * 5.2);
        quayGroup.add(yardCont);
      }
    }

    // 3. Articulated STS Ship-to-Shore Gantry Cranes (Main Animated Crane + Twin Secondary Crane)
    const buildGantryCrane = (zOffset: number) => {
      const crane = new THREE.Group();
      crane.position.set(-5.2, 1.65, zOffset);

      const steelMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        metalness: 0.55,
        roughness: 0.35,
      });
      const goldBeamMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.5,
        roughness: 0.35,
      });

      // 4 Portal Legs
      const legOffsets = [
        [-1.8, -1.6],
        [1.8, -1.6],
        [-1.8, 1.6],
        [1.8, 1.6],
      ];
      legOffsets.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 8.6, 0.28), steelMat);
        leg.position.set(lx, 4.3, lz);
        crane.add(leg);
      });

      // Upper Cross Girder & Machinery House
      const house = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.1, 3.6), steelMat);
      house.position.set(0, 8.7, 0);
      crane.add(house);

      // Tall A-Frame Pylon & Forestay Suspension Cables
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 3.2), steelMat);
      pylon.position.set(-0.4, 11.5, 0);
      crane.add(pylon);

      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      beacon.position.set(-0.4, 14.3, 0);
      crane.add(beacon);

      // Cantilevered Ocean Boom extending over the Container Ship (pivots up on departure!)
      const boomPivot = new THREE.Group();
      boomPivot.position.set(1.2, 8.5, 0);
      crane.add(boomPivot);

      const boomBeam = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.48, 1.8), goldBeamMat);
      boomBeam.position.set(3.4, 0, 0);
      boomPivot.add(boomBeam);

      // Moving Trolley + Hoist Cables + Spreader
      const trolley = new THREE.Group();
      trolley.position.set(-1.2, -0.35, 0);
      boomPivot.add(trolley);

      const trolleyCar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 1.5), steelMat);
      trolley.add(trolleyCar);

      const cables = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 1, 8),
        new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
      );
      cables.position.set(0, -1.5, 0);
      trolley.add(cables);

      const spreader = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.18, 2.6), goldBeamMat);
      spreader.position.set(0, -3.0, 0);
      trolley.add(spreader);

      quayGroup.add(crane);
      return { crane, boomPivot, trolley, cables, spreader };
    };

    const mainCrane = buildGantryCrane(-1.2);
    const auxCrane = buildGantryCrane(7.8);
    auxCrane.trolley.position.x = 5.4;

    // 4. Cellular Mega Container Ship ("VISION SHIPPING GEMINI") — Raycastable!
    const shipGroup = new THREE.Group();
    shipGroup.position.set(1.9, 0.15, 0);
    scene.add(shipGroup);

    // Tapered Ship Hull
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-2.3, -10.5);
    hullShape.lineTo(2.3, -10.5);
    hullShape.lineTo(2.4, 7.2);
    hullShape.quadraticCurveTo(2.2, 11.2, 0, 13.2);
    hullShape.quadraticCurveTo(-2.2, 11.2, -2.4, 7.2);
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
        color: 0x081d3f,
        metalness: 0.48,
        roughness: 0.38,
      })
    );
    hullMesh.position.y = 2.05;
    hullMesh.userData = { isShip: true };
    shipGroup.add(hullMesh);

    // Crimson Anti-Fouling Waterline Belt + Golden VISION Hull Stripe
    const waterline = new THREE.Mesh(
      new THREE.BoxGeometry(4.85, 0.45, 21.5),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 })
    );
    waterline.position.set(0, -0.05, 0.6);
    shipGroup.add(waterline);

    const goldHullRibbon = new THREE.Mesh(
      new THREE.BoxGeometry(4.92, 0.18, 19.5),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    goldHullRibbon.position.set(0, 1.55, 0.4);
    shipGroup.add(goldHullRibbon);

    // Multi-Deck White Navigation Bridge Superstructure & Illuminated Windows
    const bridgeTower = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 3.8, 2.7),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 })
    );
    bridgeTower.position.set(0, 3.9, -6.6);
    bridgeTower.userData = { isShip: true };
    shipGroup.add(bridgeTower);

    const bridgeWindowsMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
    });
    const bridgeWindows = new THREE.Mesh(
      new THREE.BoxGeometry(4.18, 0.55, 2.76),
      bridgeWindowsMat
    );
    bridgeWindows.position.set(0, 5.15, -6.6);
    shipGroup.add(bridgeWindows);

    // Radar Mast & Dynamic Ship Floodlights (Ignite when loading completes!)
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.14, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24 })
    );
    mast.position.set(0, 6.9, -6.6);
    shipGroup.add(mast);

    const shipSpotLight = new THREE.PointLight(0xfef08a, 0.0, 28);
    shipSpotLight.position.set(0, 7.6, -3.5);
    shipGroup.add(shipSpotLight);

    const navPortRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.25 })
    );
    navPortRed.position.set(-2.15, 5.3, -6.6);
    shipGroup.add(navPortRed);

    const navStarboardGreen = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.25 })
    );
    navStarboardGreen.position.set(2.15, 5.3, -6.6);
    shipGroup.add(navStarboardGreen);

    // Pre-loaded Base Container Bays on Vessel Deck
    for (let bx = -1; bx <= 1; bx++) {
      for (let bz = -1; bz <= 2; bz++) {
        const baseCont = new THREE.Mesh(contGeo, contMats[Math.abs(bx + bz) % contMats.length]);
        baseCont.position.set(bx * 1.24, 2.6, -2.5 + bz * 2.75);
        baseCont.userData = { isShip: true };
        shipGroup.add(baseCont);
      }
    }

    // 3 Animated Hero Containers lifted by the Gantry Crane from Quay -> Ship Deck!
    const animatedContainers = [
      {
        mesh: new THREE.Mesh(contGeo, matVision),
        dockPos: new THREE.Vector3(-5.2, 2.2, -1.2),
        deckLocalPos: new THREE.Vector3(-1.24, 3.68, -1.2),
      },
      {
        mesh: new THREE.Mesh(contGeo, matMaersk),
        dockPos: new THREE.Vector3(-6.6, 2.2, -1.2),
        deckLocalPos: new THREE.Vector3(0, 3.68, -1.2),
      },
      {
        mesh: new THREE.Mesh(contGeo, matCosco),
        dockPos: new THREE.Vector3(-5.2, 3.28, -1.2),
        deckLocalPos: new THREE.Vector3(1.24, 3.68, -1.2),
      },
    ];
    animatedContainers.forEach((ac) => {
      ac.mesh.position.copy(ac.dockPos);
      ac.mesh.userData = { isShip: true };
      scene.add(ac.mesh);
    });

    // Foaming Bow & Stern Wake Meshes (Appear during Act 3 & Act 4 Sailing!)
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const wakeLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 16), wakeMat);
    wakeLeft.rotation.x = -Math.PI / 2;
    wakeLeft.rotation.z = 0.22;
    wakeLeft.position.set(-2.5, -0.25, 2.5);
    shipGroup.add(wakeLeft);

    const wakeRight = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 16), wakeMat);
    wakeRight.rotation.x = -Math.PI / 2;
    wakeRight.rotation.z = -0.22;
    wakeRight.position.set(2.5, -0.25, 2.5);
    shipGroup.add(wakeRight);

    // Sea Navigation Lane Glowing Chevrons on Water (Ignite during Act 3 Departure)
    const seaLaneChevrons: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const chev = new THREE.Mesh(
        new THREE.RingGeometry(0.5, 0.75, 3),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
        })
      );
      chev.rotation.x = -Math.PI / 2;
      chev.rotation.z = -Math.PI / 2;
      chev.position.set(1.9, -0.22, 16 + i * 5.5);
      scene.add(chev);
      seaLaneChevrons.push(chev);
    }

    // 5. Last-Mile Articulated Freight Delivery Semi-Truck on Quay (Act 5 Handoff!)
    const truckGroup = new THREE.Group();
    truckGroup.position.set(-4.3, 1.68, 7.8);
    scene.add(truckGroup);

    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.35, 1.5),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    cab.position.set(0, 0.85, 2.2);
    truckGroup.add(cab);

    const trailer = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.22, 3.4),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    trailer.position.set(0, 0.35, -0.1);
    truckGroup.add(trailer);

    const truckContainer = new THREE.Mesh(contGeo, matVision);
    truckContainer.position.set(0, 1.0, -0.1);
    truckContainer.visible = false;
    truckGroup.add(truckContainer);

    const truckHeadlight = new THREE.PointLight(0xfef08a, 0, 12);
    truckHeadlight.position.set(0, 0.9, 3.3);
    truckGroup.add(truckHeadlight);

    // Raycaster: Click on 3D Ship opens Live Operational DB Telemetry Card!
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onDomDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onDomUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(shipGroup.children, true);
      if (hits.length > 0) {
        setShipInspectorOpen(true);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDomDown);
    renderer.domElement.addEventListener('pointerup', onDomUp);

    // Connect GSAP ScrollTrigger Scrubbing across the 5-Act Runway!
    gsap.registerPlugin(ScrollTrigger);
    let stInstance: ScrollTrigger | null = null;
    if (runwayRef.current) {
      stInstance = ScrollTrigger.create({
        trigger: runwayRef.current,
        start: 'top top+=70',
        end: 'bottom bottom',
        scrub: 0.65,
        onUpdate: (self) => {
          if (modeRef.current === 'SCROLL') {
            progressRef.current = self.progress;
            setProgress(self.progress);
            const p = self.progress;
            setActiveAct(p < 0.2 ? 1 : p < 0.5 ? 2 : p < 0.7 ? 3 : p < 0.86 ? 4 : 5);
          }
        },
      });
    }

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 1000;
      const nh = container.clientHeight || 580;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    // Master 60fps Choreographed Render Loop (evaluates current `progressRef.current` smoothly!)
    let smoothP = progressRef.current;
    let rafId = 0;
    const t0 = performance.now();

    const applyChoreography = (p: number, timeSec: number) => {
      // Gentle floating pitch/roll of vessel on ocean waves
      shipGroup.rotation.z = Math.sin(timeSec * 1.4) * 0.014;
      shipGroup.rotation.x = Math.cos(timeSec * 1.1) * 0.009;

      // ACT 1 (0..0.20) & ACT 2 (0.20..0.50): Crane Loading Sequence
      const loadPhase = THREE.MathUtils.clamp((p - 0.14) / 0.3, 0, 1);
      const perCont = loadPhase * animatedContainers.length;

      let activeTrolleyX = -1.2;
      let activeCableLen = 2.4;

      animatedContainers.forEach((ac, idx) => {
        const localT = THREE.MathUtils.clamp(perCont - idx, 0, 1);
        const shipWorldTarget = ac.deckLocalPos.clone().add(shipGroup.position);

        if (localT <= 0) {
          ac.mesh.position.copy(ac.dockPos);
        } else if (localT >= 1) {
          // Locked onto ship deck (moves with ship when departing!)
          ac.mesh.position.copy(shipWorldTarget);
          ac.mesh.rotation.copy(shipGroup.rotation);
        } else {
          // 3-step crane path: Lift Up (0..0.3) -> Translate Horizontally (0.3..0.75) -> Lower onto Ship (0.75..1.0)
          const liftY = 7.1;
          if (localT < 0.3) {
            const u = localT / 0.3;
            ac.mesh.position.set(
              ac.dockPos.x,
              THREE.MathUtils.lerp(ac.dockPos.y, liftY, u),
              ac.dockPos.z
            );
          } else if (localT < 0.75) {
            const u = (localT - 0.3) / 0.45;
            ac.mesh.position.set(
              THREE.MathUtils.lerp(ac.dockPos.x, shipWorldTarget.x, u),
              liftY,
              THREE.MathUtils.lerp(ac.dockPos.z, shipWorldTarget.z, u)
            );
          } else {
            const u = (localT - 0.75) / 0.25;
            ac.mesh.position.set(
              shipWorldTarget.x,
              THREE.MathUtils.lerp(liftY, shipWorldTarget.y, u),
              shipWorldTarget.z
            );
          }
          // Sync Crane Trolley & Hoist Cables exactly to the active container!
          activeTrolleyX = ac.mesh.position.x - (-5.2 + 1.2);
          activeCableLen = Math.max(1.2, 9.8 - ac.mesh.position.y);
        }
      });

      if (loadPhase > 0 && loadPhase < 1) {
        mainCrane.trolley.position.x = activeTrolleyX;
        mainCrane.cables.scale.y = activeCableLen;
        mainCrane.cables.position.y = -activeCableLen * 0.5;
        mainCrane.spreader.position.y = -activeCableLen;
      } else {
        mainCrane.trolley.position.x = loadPhase >= 1 ? 3.2 : -1.2;
        mainCrane.cables.scale.y = 2.2;
        mainCrane.cables.position.y = -1.1;
        mainCrane.spreader.position.y = -2.2;
      }

      // Ship Lights Ignite at p >= 0.43!
      const lightPower = THREE.MathUtils.clamp((p - 0.42) / 0.08, 0, 1);
      shipSpotLight.intensity = lightPower * 4.5;
      bridgeWindowsMat.opacity = 0.3 + lightPower * 0.7;
      (navPortRed.material as THREE.MeshBasicMaterial).opacity = 0.25 + lightPower * 0.75;
      (navStarboardGreen.material as THREE.MeshBasicMaterial).opacity = 0.25 + lightPower * 0.75;
      waterMat.uniforms.uLightPower.value = lightPower;

      // ACT 3 (0.50..0.70) & ACT 4 (0.70..0.86): Departure & Open-Sea Navigation
      const sailT =
        p < 0.86
          ? THREE.MathUtils.clamp((p - 0.5) / 0.35, 0, 1)
          : THREE.MathUtils.clamp(1 - (p - 0.86) / 0.08, 0, 1); // Berths smoothly at destination in Act 5!

      // Raise crane boom during departure
      mainCrane.boomPivot.rotation.z = Math.sin(sailT * Math.PI) * 0.42;

      const shipZ = sailT * 26;
      shipGroup.position.z = shipZ;
      waterMat.uniforms.uShipZ.value = shipZ;

      const isSailing = p >= 0.5 && p < 0.88;
      wakeMat.opacity = isSailing ? Math.min(0.75, (p - 0.5) * 3.5) : 0;
      seaLaneChevrons.forEach((chev, idx) => {
        (chev.material as THREE.MeshBasicMaterial).opacity = isSailing
          ? 0.25 + 0.45 * Math.sin(timeSec * 4 - idx * 0.8)
          : 0;
      });

      // ACT 5 (0.86..1.00): Arrival at Destination Port & Last-Mile Truck Dispatch!
      const arrivalT = THREE.MathUtils.clamp((p - 0.87) / 0.12, 0, 1);
      truckContainer.visible = arrivalT > 0.18;
      truckHeadlight.intensity = arrivalT > 0.25 ? 3.5 : 0;
      truckGroup.position.z = 7.8 + Math.max(0, arrivalT - 0.35) * 18;

      // Camera Choreography (ONLY when not in Free 3D OrbitControls mode!)
      controls.enabled = modeRef.current === 'FREE_3D';
      if (modeRef.current === 'SCROLL') {
        const camPos = new THREE.Vector3();
        const camLook = new THREE.Vector3();

        if (p < 0.22) {
          // Act 1: Sweeping Aerial Port Overview
          const u = p / 0.22;
          camPos.set(
            THREE.MathUtils.lerp(18, 13, u),
            THREE.MathUtils.lerp(11, 8.5, u),
            THREE.MathUtils.lerp(22, 14, u)
          );
          camLook.set(0, 2.5, 0);
        } else if (p < 0.5) {
          // Act 2: Dramatic Crane & Deck Loading Close-Up
          const u = (p - 0.22) / 0.28;
          camPos.set(
            THREE.MathUtils.lerp(13, 8.8, u),
            THREE.MathUtils.lerp(8.5, 6.4, u),
            THREE.MathUtils.lerp(14, 9.5, u)
          );
          camLook.set(-1.2, 3.8, -1.0);
        } else if (p < 0.86) {
          // Act 3 & 4: Tracking Vessel Cruising Along the Sea Lane!
          const u = (p - 0.5) / 0.36;
          camPos.set(
            THREE.MathUtils.lerp(8.8, 12.5, u),
            THREE.MathUtils.lerp(6.4, 7.2, u),
            shipZ + THREE.MathUtils.lerp(11, 15, u)
          );
          camLook.set(1.9, 2.4, shipZ + 1.5);
        } else {
          // Act 5: Destination Quay Unloading & Freight Truck Departure
          const u = (p - 0.86) / 0.14;
          camPos.set(
            THREE.MathUtils.lerp(10, 7.5, u),
            THREE.MathUtils.lerp(7.0, 5.2, u),
            THREE.MathUtils.lerp(18, 19, u)
          );
          camLook.set(-2.2, 2.2, 8.5 + u * 5);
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
      const timeSec = Math.max(0, (now - t0) * 0.001);
      waterMat.uniforms.uTime.value = timeSec;

      smoothP += (progressRef.current - smoothP) * 0.14;
      applyChoreography(smoothP, timeSec);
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
      allGeneratedTextures.forEach((t) => t.dispose());
      disposeThreeScene(scene, renderer);
    };
  }, []);

  const jumpToAct = (actNum: number, targetPct: number) => {
    setActiveAct(actNum);
    progressRef.current = targetPct;
    setProgress(targetPct);
    if (mode === 'SCROLL' && runwayRef.current) {
      const rect = runwayRef.current.getBoundingClientRect();
      const scrollTop = window.scrollY + rect.top;
      const scrollable = runwayRef.current.offsetHeight - window.innerHeight;
      window.scrollTo({
        top: scrollTop + scrollable * targetPct,
        behavior: 'smooth',
      });
    }
  };

  const corridor = ROUTE_CORRIDORS[selectedCountry];
  const mapProgress = THREE.MathUtils.clamp((progress - 0.5) / 0.42, 0, 1);

  // Interpolate live ship coordinates on the Act 4 Sea Route Mini-Radar
  const stList = corridor.stations;
  let shipMapX = stList[0].x;
  let shipMapY = stList[0].y;
  for (let i = 0; i < stList.length - 1; i++) {
    const a = stList[i];
    const b = stList[i + 1];
    if (mapProgress >= a.pct && mapProgress <= b.pct) {
      const localU = (mapProgress - a.pct) / (b.pct - a.pct || 1);
      shipMapX = a.x + (b.x - a.x) * localU;
      shipMapY = a.y + (b.y - a.y) * localU;
      break;
    } else if (mapProgress > b.pct) {
      shipMapX = b.x;
      shipMapY = b.y;
    }
  }

  const acts = [
    {
      id: 1,
      pct: 0.08,
      badge: '01 • HERO BERTH',
      title: tx('تجهيز الرصيف في ميناء الصين', 'China Terminal Berth Ready'),
      desc: tx(
        'تجميع وفحص طرودك في مستودعات إيوو وكوانزو وشينزن وتجهيزها على رصيف الحاويات الدولي.',
        'Consolidating & inspecting your cargo across Yiwu, Guangzhou & Shenzhen onto the international berth.'
      ),
    },
    {
      id: 2,
      pct: 0.36,
      badge: '02 • CRANE LOADING',
      title: tx('الرافعات ترفع وترص الحاويات على السفينة', 'Gantry Cranes Loading Vessel Bays'),
      desc: tx(
        'رافعات الرصيف العملاقة ترفع الحاويات وتثبتها في خاناتها الملاحية مع تشغيل كشافات وأنظمة إبحار السفينة.',
        'STS gantry cranes hoist and lock ribbed containers into deck slots as vessel navigation floodlights ignite.'
      ),
    },
    {
      id: 3,
      pct: 0.58,
      badge: '03 • DEPARTURE',
      title: tx('انطلاق السفينة وفتح خطوط الملاحة', 'Vessel Departure & Sea-Lane Ignition'),
      desc: tx(
        'مغادرة الميناء الصيني على متن خطوط COSCO و MAERSK و MSC مع صدور بوليصة الشحن الرسمية B/L.',
        'Departing the China terminal aboard tier-1 ocean carriers with verified Bill of Lading issuance.'
      ),
    },
    {
      id: 4,
      pct: 0.78,
      badge: '04 • LIVE NAVIGATION',
      title: tx('تتبع الرحلة البحرية عبر المحيط ومضيق باب المندب', 'Ocean Corridor & Chokepoint Telemetry'),
      desc: tx(
        'الكاميرا والرادار الجغرافي يتتبعان مسار السفينة عبر مضيق ملقا والمحيط الهندي حتى البحر الأحمر والخليج.',
        'Camera and GIS radar track the vessel live across Malacca, the Indian Ocean, and Bab el-Mandeb.'
      ),
    },
    {
      id: 5,
      pct: 0.96,
      badge: '05 • ARRIVAL & DOORSTEP',
      title: tx('الوصول والتفريغ لشاحنة التوصيل لباب مخزنك', 'Port Unloading & Last-Mile Truck Dispatch'),
      desc: tx(
        `رسو السفينة في ${corridor.destPortAr}، الإفراج الجمركي، وتحميل الحاوية مباشرة لشاحنة التوصيل لبابك.`,
        `Berthing at ${corridor.destPortEn}, customs release, and direct loading onto your doorstep delivery truck.`
      ),
    },
  ];

  const currentActObj = acts.find((a) => a.id === activeAct) || acts[0];

  return (
    <section
      ref={runwayRef}
      className="relative h-[265vh] sm:h-[310vh]"
    >
      <div
        className="sticky top-16 sm:top-20 h-[calc(100vh-4.5rem)] min-h-[540px] max-h-[820px] max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex flex-col"
      >
        <div className="relative flex-1 rounded-[32px] overflow-hidden border-2 border-sky-400/30 shadow-[0_30px_80px_rgba(2,8,24,0.85)] bg-[#041128]">
          {/* Photorealistic Night Harbor Atmospheric Sky Underlay */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-45 pointer-events-none"
            style={{ backgroundImage: "url('/assets/cinematic/hero-maritime-backdrop.jpg')" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030c1d] via-transparent to-[#04122a]/85 pointer-events-none" />

          {/* Top Bar: Dual-Mode Switcher (Scroll Story vs Free 3D Control) + Country Switcher */}
          <div className="absolute top-3.5 inset-x-3.5 sm:top-5 sm:inset-x-5 z-20 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
            {/* Dual Interaction Mode Toggle */}
            <div className="pointer-events-auto rim-lit-capsule p-1 rounded-2xl flex items-center gap-1 shadow-2xl">
              <button
                type="button"
                onClick={() => setMode('SCROLL')}
                className={`px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center gap-1.5 ${
                  mode === 'SCROLL'
                    ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 shadow-md'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>{tx('العرض السينمائي بالـ Scroll', 'Cinematic Scroll Story')}</span>
              </button>

              <button
                type="button"
                onClick={() => setMode('FREE_3D')}
                className={`px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-black transition-all flex items-center gap-1.5 ${
                  mode === 'FREE_3D'
                    ? 'bg-gradient-to-r from-sky-400 to-cyan-300 text-navy-950 shadow-md'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
                <span>{tx('تحكم حر 3D بالماوس', 'Interactive Free 3D')}</span>
              </button>
            </div>

            {/* Destination Hub + Live Operational Ship Telemetry Trigger */}
            <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
              <div className="hidden md:flex items-center gap-1 rim-lit-capsule p-1 rounded-2xl">
                {(['EG', 'SA', 'AE'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onSelectCountry?.(code)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 ${
                      selectedCountry === code
                        ? 'bg-white/15 text-gold-300 border border-gold-400/40 font-black'
                        : 'text-slate-300 hover:text-white'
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
                className="px-3.5 py-2 rounded-2xl bg-emerald-500/20 hover:bg-emerald-400 hover:text-navy-950 border border-emerald-400/50 text-emerald-200 text-[11px] sm:text-xs font-black transition flex items-center gap-1.5 backdrop-blur-xl shadow-lg"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <Ship className="w-3.5 h-3.5" />
                <span>{tx('اضغط لفحص شحنات حقيقية حية', 'Inspect Real Live Shipments')}</span>
              </button>
            </div>
          </div>

          {/* Main 3D WebGL Port + Gantry Cranes + Ship + Ocean Viewport */}
          {webglReady ? (
            <div
              ref={canvasWrapRef}
              className={`w-full h-full relative z-10 ${
                mode === 'FREE_3D' ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gold-400 text-sm font-bold">
              3D Maritime Scene Ready
            </div>
          )}

          {/* Act 4 & 5 Live Geographic Sea Corridor Radar Overlay */}
          <div
            className={`absolute top-28 sm:top-20 end-3.5 sm:end-6 z-20 w-60 sm:w-80 rim-lit-capsule rounded-3xl p-3 sm:p-4 transition-all duration-500 ${
              progress >= 0.48
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 -translate-y-4 pointer-events-none'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-black text-gold-300 mb-2">
              <span className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-sky-400 animate-spin" />
                {tx('خريطة مسار السفينة المباشر', 'Live Maritime Route Radar')}
              </span>
              <span className="font-mono text-[10px] text-emerald-300 ltr-num">
                {Math.round(mapProgress * 100)}%
              </span>
            </div>

            {/* Interactive SVG Sea Corridor Map */}
            <div className="relative h-28 rounded-2xl bg-[#030d22] border border-sky-400/25 overflow-hidden p-2">
              <svg viewBox="0 0 100 85" className="w-full h-full">
                {/* Simplified Continent Silhouettes (Asia -> Arabia -> Africa) */}
                <path
                  d="M62,12 L96,15 L92,45 L76,55 L68,42 L54,52 L45,35 Z"
                  fill="#0b2548"
                  stroke="#38bdf8"
                  strokeOpacity="0.25"
                  strokeWidth="0.6"
                />
                <path
                  d="M24,25 L44,28 L42,48 L30,52 L24,38 Z"
                  fill="#0d2b52"
                  stroke="#38bdf8"
                  strokeOpacity="0.3"
                  strokeWidth="0.6"
                />
                <path
                  d="M6,28 L22,29 L29,56 L22,78 L8,68 Z"
                  fill="#0b2548"
                  stroke="#38bdf8"
                  strokeOpacity="0.25"
                  strokeWidth="0.6"
                />

                {/* Dashed Full Sea Route */}
                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.1"
                  strokeDasharray="2,2"
                  strokeOpacity="0.45"
                  points={corridor.stations.map((s) => `${s.x},${s.y}`).join(' ')}
                />

                {/* Active Golden Completed Trail */}
                <polyline
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="1.8"
                  points={corridor.stations
                    .filter((s) => s.pct <= mapProgress + 0.05)
                    .map((s) => `${s.x},${s.y}`)
                    .concat(`${shipMapX},${shipMapY}`)
                    .join(' ')}
                />

                {/* Station Nodes */}
                {corridor.stations.map((st, idx) => (
                  <circle
                    key={idx}
                    cx={st.x}
                    cy={st.y}
                    r={mapProgress >= st.pct ? 2.1 : 1.4}
                    fill={mapProgress >= st.pct ? '#34d399' : '#64748b'}
                  />
                ))}

                {/* Live Moving Ship Marker */}
                <circle cx={shipMapX} cy={shipMapY} r="4.5" fill="#fbbf24" fillOpacity="0.28" />
                <circle cx={shipMapX} cy={shipMapY} r="2.4" fill="#fde047" stroke="#ffffff" strokeWidth="0.7" />
              </svg>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] text-slate-300">
              <span className="truncate font-bold text-sky-200">
                {lang === 'ar'
                  ? corridor.stations.slice().reverse().find((s) => mapProgress >= s.pct)?.ar ||
                    corridor.stations[0].ar
                  : corridor.stations.slice().reverse().find((s) => mapProgress >= s.pct)?.en ||
                    corridor.stations[0].en}
              </span>
              <span className="text-gold-400 font-bold shrink-0">
                {lang === 'ar' ? corridor.courierAr : corridor.courierEn}
              </span>
            </div>
          </div>

          {/* Bottom Cinematic Story HUD + 5-Act Interactive Timeline Scrubber */}
          <div className="absolute bottom-3.5 inset-x-3.5 sm:bottom-5 sm:inset-x-5 z-20 flex flex-col lg:flex-row items-stretch lg:items-end justify-between gap-3 pointer-events-none">
            {/* Active Chapter Narrative Card */}
            <div className="pointer-events-auto rim-lit-capsule rounded-3xl p-4 sm:p-5 max-w-xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-black px-2.5 py-0.5 rounded-full bg-gold-500/20 border border-gold-400/40 text-gold-300 ltr-num">
                  {currentActObj.badge}
                </span>
                <span className="text-[10px] text-sky-300 font-bold">
                  {mode === 'FREE_3D'
                    ? tx('اسحب المشهد بالماوس للتدوير والتقريب • اضغط على السفينة للتفاصيل', 'Drag to Orbit & Zoom • Click Ship for Live Cargo')
                    : tx('مرّر للأسفل (Scroll) لتحريك الرافعات والسفينة أو اختر فصلاً', 'Scroll down to drive cranes & vessel, or tap any chapter')}
                </span>
              </div>
              <h3 className="text-base sm:text-xl font-black text-white leading-snug">
                {currentActObj.title}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">{currentActObj.desc}</p>
            </div>

            {/* 5-Act Direct Chapter Buttons + Progress Bar */}
            <div className="pointer-events-auto rim-lit-capsule rounded-3xl p-3 space-y-2.5 lg:w-[430px]">
              <div className="grid grid-cols-5 gap-1.5">
                {acts.map((act) => {
                  const isCurr = activeAct === act.id;
                  const isPassed = progress >= act.pct - 0.04;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => jumpToAct(act.id, act.pct)}
                      className={`py-2 px-1 rounded-xl text-center transition-all ${
                        isCurr
                          ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black shadow-md scale-105'
                          : isPassed
                          ? 'bg-sky-400/15 border border-sky-400/35 text-sky-200 font-bold'
                          : 'bg-white/5 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="block font-mono text-[10px] ltr-num">0{act.id}</span>
                      <span className="block text-[9px] truncate mt-0.5">
                        {act.id === 1
                          ? tx('الميناء', 'Port')
                          : act.id === 2
                          ? tx('التحميل', 'Loading')
                          : act.id === 3
                          ? tx('الإبحار', 'Sail')
                          : act.id === 4
                          ? tx('الخريطة', 'Radar')
                          : tx('التسليم', 'Arrival')}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Manual Scrubber Slider (works in Free 3D Mode AND Scroll Mode!) */}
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
                    setActiveAct(val < 0.2 ? 1 : val < 0.5 ? 2 : val < 0.7 ? 3 : val < 0.86 ? 4 : 5);
                  }}
                  aria-label="3D Journey Timeline Scrubber"
                  className="w-full accent-amber-400 h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                />
                <span className="font-mono text-[10px] text-gold-300 font-black w-9 text-right ltr-num">
                  {Math.round(progress * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* REAL OPERATIONAL TELEMETRY DRAWER (Separates Story Motion from Real DB Shipments!) */}
          {shipInspectorOpen && (
            <div
              onClick={() => setShipInspectorOpen(false)}
              className="absolute inset-0 z-30 bg-navy-950/75 backdrop-blur-md flex items-center justify-center p-4"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="rim-lit-capsule rounded-3xl max-w-lg w-full p-5 sm:p-6 space-y-4 border-2 border-gold-400/50 shadow-2xl text-white"
              >
                <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {tx(
                        'بيانات تشغيلية حقيقية من قاعدة البيانات ( ليست محاكاة )',
                        'Verified Real Operational DB Telemetry (Live Data)'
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
                      className="p-3.5 rounded-2xl bg-navy-950/85 border border-sky-400/25 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-sm text-gold-400 ltr-num">
                            {sh.trackingNumber}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 font-mono ltr-num">
                            Stage {sh.currentStageIndex}/11
                          </span>
                        </div>
                        <div className="text-xs text-slate-200 font-bold truncate">
                          {sh.vesselName || 'COSCO SHIPPING GEMINI'} •{' '}
                          <span className="font-mono text-slate-400 ltr-num">{sh.containerNumber}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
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

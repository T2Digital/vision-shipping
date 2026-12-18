'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { disposeThreeScene } from '@/lib/three-cleanup';

interface MaritimeNetworkBg3DProps {
  variant?: 'gold' | 'emerald' | 'cyan';
  className?: string;
}

export default function MaritimeNetworkBg3D({
  variant = 'gold',
  className = 'absolute inset-0 pointer-events-none overflow-hidden',
}: MaritimeNetworkBg3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const fallbackRef = useRef<HTMLCanvasElement>(null);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    if (!webglOk) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'default' });
    } catch {
      setWebglOk(false);
      return;
    }

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onLost = (ev: Event) => {
      ev.preventDefault();
      setWebglOk(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 3.2, 8.5);
    camera.lookAt(0, -0.4, 0);

    const primaryHex = variant === 'emerald' ? 0x34d399 : variant === 'cyan' ? 0x38bdf8 : 0xd4af37;
    const secondaryHex = variant === 'emerald' ? 0xd4af37 : 0x38bdf8;

    const waveGeo = new THREE.PlaneGeometry(24, 14, 30, 18);
    waveGeo.rotateX(-Math.PI / 2.25);
    const waveMat = new THREE.MeshBasicMaterial({
      color: primaryHex,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.y = -1.7;
    scene.add(waveMesh);

    const particleCount = 70;
    const positions = new Float32Array(particleCount * 3);
    const speeds: number[] = [];
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = (Math.random() - 0.3) * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
      speeds.push(0.004 + Math.random() * 0.008);
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particlesMat = new THREE.PointsMaterial({
      color: secondaryHex,
      size: 0.085,
      transparent: true,
      opacity: 0.55,
    });
    scene.add(new THREE.Points(particlesGeo, particlesMat));

    const posAttr = waveGeo.attributes.position as THREE.BufferAttribute;
    const baseY = new Float32Array(posAttr.count);
    for (let i = 0; i < posAttr.count; i++) {
      baseY[i] = posAttr.getY(i);
    }

    let frameId: number;
    let t = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      t += 0.018;

      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const z = posAttr.getZ(i);
        posAttr.setY(i, baseY[i] + Math.sin(x * 0.45 + t) * 0.26 + Math.cos(z * 0.55 + t * 0.8) * 0.2);
      }
      posAttr.needsUpdate = true;

      const pAttr = particlesGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let nx = pAttr.getX(i) + speeds[i];
        if (nx > 9) nx = -9;
        pAttr.setX(i, nx);
      }
      pAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      disposeThreeScene(scene, renderer);
    };
  }, [variant, webglOk]);

  // 2D Canvas 3D Wave Mesh Fallback when WebGL is blocked/unavailable
  useEffect(() => {
    if (webglOk) return;
    const cvs = fallbackRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    let raf: number;
    let t = 0;
    const stroke =
      variant === 'emerald'
        ? 'rgba(52, 211, 153, 0.18)'
        : variant === 'cyan'
        ? 'rgba(56, 189, 248, 0.18)'
        : 'rgba(212, 175, 55, 0.18)';

    const drawWaves = () => {
      raf = requestAnimationFrame(drawWaves);
      const w = (cvs.width = cvs.clientWidth || 800);
      const h = (cvs.height = cvs.clientHeight || 500);
      ctx.clearRect(0, 0, w, h);
      t += 0.022;
      for (let r = 0; r < 8; r++) {
        ctx.beginPath();
        const base = h * 0.45 + r * 28;
        for (let x = 0; x <= w; x += 24) {
          const y = base + Math.sin(x * 0.012 + t + r * 0.5) * 14;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };
    drawWaves();
    return () => cancelAnimationFrame(raf);
  }, [variant, webglOk]);

  return webglOk ? (
    <div ref={mountRef} className={className} aria-hidden="true" />
  ) : (
    <canvas ref={fallbackRef} className={`${className} w-full h-full block`} aria-hidden="true" />
  );
}

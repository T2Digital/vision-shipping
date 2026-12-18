'use client';

import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Compass, Globe2, Maximize2, Navigation, Satellite, Ship, Truck, ZoomIn } from 'lucide-react';
import { getMaritimeRouteWaypoints, GeoWaypoint } from '@/lib/governance';
import { useTranslation } from '@/lib/i18n';
import {
  LIVE_SATELLITE_MAP_STYLE,
  applySatelliteGlobeAtmosphere,
  createRealisticShipMarkerDOM,
} from '@/lib/luminous-map-style';

interface MapLibreMaritimeGlobeProps {
  shipment: any;
  focusedStageIndex: number;
  onSelectStage: (stageIdx: number) => void;
}

export default function MapLibreMaritimeGlobe({
  shipment,
  focusedStageIndex,
  onSelectStage,
}: MapLibreMaritimeGlobeProps) {
  const { tx, lang } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [viewMode, setViewMode] = useState<'TACTICAL' | 'GLOBE_OVERVIEW'>('TACTICAL');
  const [mapFailed, setMapFailed] = useState(false);

  const country = shipment?.destinationCountry || 'EG';
  const currentStage = shipment?.currentStageIndex || 1;
  const waypoints = getMaritimeRouteWaypoints(country);
  const activeWp: GeoWaypoint =
    waypoints.find((w) => w.stageIndex === focusedStageIndex) ||
    waypoints.find((w) => w.stageIndex === currentStage) ||
    waypoints[0];

  // Initialize MapLibre GL v5 3D Globe & Dark Maritime GIS Style
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: el,
        style: LIVE_SATELLITE_MAP_STYLE,
        center: [activeWp.lng, activeWp.lat],
        zoom: 3.8,
        pitch: 48,
        bearing: -14,
        attributionControl: false,
      });
    } catch {
      setMapFailed(true);
      return;
    }

    mapRef.current = map;

    map.on('error', () => {
      // Keep map interactive even if an individual vector tile retries
    });

    map.on('style.load', () => {
      // Enable MapLibre v5 native 3D Spherical Live Satellite Globe & Space Atmosphere!
      applySatelliteGlobeAtmosphere(map);

      const completedCoords = waypoints
        .filter((w) => w.stageIndex <= Math.max(2, currentStage))
        .map((w) => [w.lng, w.lat]);
      const fullCoords = waypoints.map((w) => [w.lng, w.lat]);

      if (!map.getSource('route-full')) {
        map.addSource('route-full', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: fullCoords },
          },
        });

        map.addLayer({
          id: 'route-full-dashed',
          type: 'line',
          source: 'route-full',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#38BDF8',
            'line-width': 2.5,
            'line-opacity': 0.45,
            'line-dasharray': [2, 2],
          },
        });
      }

      if (!map.getSource('route-completed')) {
        map.addSource('route-completed', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: { type: 'LineString', coordinates: completedCoords },
          },
        });

        // Outer Gold Halo Glow
        map.addLayer({
          id: 'route-completed-glow',
          type: 'line',
          source: 'route-completed',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#FBBF24',
            'line-width': 8,
            'line-opacity': 0.25,
            'line-blur': 4,
          },
        });

        // Core Gold-Emerald Active Corridor Line
        map.addLayer({
          id: 'route-completed-core',
          type: 'line',
          source: 'route-completed',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#F59E0B',
            'line-width': 3.5,
            'line-opacity': 0.95,
          },
        });
      }

      // Mount Interactive Touch Waypoint Beacons
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      waypoints.forEach((wp, idx) => {
        const isDone = wp.stageIndex < currentStage;
        const isLive = wp.stageIndex === currentStage;

        if (isLive && wp.stageIndex < 10) {
          // Mount Realistic Top-Down 3D Container Ship Marker rotated toward next waypoint!
          const nextWp = waypoints[Math.min(waypoints.length - 1, idx + 1)] || wp;
          const dLng = ((nextWp.lng - wp.lng) * Math.PI) / 180;
          const lat1 = (wp.lat * Math.PI) / 180;
          const lat2 = (nextWp.lat * Math.PI) / 180;
          const y = Math.sin(dLng) * Math.cos(lat2);
          const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
          const brng = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;

          const { root, rotator } = createRealisticShipMarkerDOM(() => onSelectStage(wp.stageIndex));
          rotator.style.transform = `rotate(${brng}deg)`;
          const shipMarker = new maplibregl.Marker({ element: root })
            .setLngLat([wp.lng, wp.lat])
            .addTo(map);
          markersRef.current.push(shipMarker);
          return;
        }

        // Sleek Glossy Liquid-Glass Stage Milestone Chip
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', `Stage ${wp.stageIndex}`);
        btn.style.cssText = `
          height: ${isLive ? '34px' : '26px'};
          min-width: ${isLive ? '38px' : '28px'};
          padding: 0 8px;
          border-radius: 9999px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          font-weight: 900;
          font-size: ${isLive ? '12px' : '10px'};
          font-family: 'Cairo', 'JetBrains Mono', sans-serif;
          cursor: pointer;
          backdrop-filter: blur(10px);
          border: 1.5px solid ${isLive ? '#FBBF24' : isDone ? '#34D399' : 'rgba(125,211,252,0.5)'};
          background: ${
            isLive
              ? 'linear-gradient(135deg, #FBBF24, #D97706)'
              : isDone
              ? 'linear-gradient(145deg, rgba(6, 78, 59, 0.92), rgba(4, 47, 46, 0.95))'
              : 'linear-gradient(145deg, rgba(4, 15, 38, 0.92), rgba(8, 28, 68, 0.88))'
          };
          color: ${isLive ? '#030B1E' : isDone ? '#A7F3D0' : '#E0F2FE'};
          box-shadow: 0 8px 20px rgba(2, 8, 23, 0.78), inset 0 1px 0 rgba(255,255,255,0.3);
        `;
        btn.textContent = isDone ? `✓ ${wp.stageIndex}` : String(wp.stageIndex);
        btn.onclick = (e) => {
          e.stopPropagation();
          onSelectStage(wp.stageIndex);
        };

        const marker = new maplibregl.Marker({ element: btn })
          .setLngLat([wp.lng, wp.lat])
          .addTo(map);
        markersRef.current.push(marker);
      });
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      try {
        map.remove();
      } catch {}
      mapRef.current = null;
    };
  }, [country, currentStage]);

  // Smooth Cinematic Camera Fly-To whenever user swipes or taps a stage!
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    try {
      if (viewMode === 'GLOBE_OVERVIEW') {
        map.flyTo({
          center: [76.5, 22.0],
          zoom: 2.15,
          pitch: 20,
          bearing: 0,
          padding: { top: 76, bottom: 48, left: 36, right: 36 },
          duration: 1500,
          essential: true,
        });
      } else {
        map.flyTo({
          center: [activeWp.lng, activeWp.lat],
          zoom: activeWp.zoom,
          pitch: activeWp.pitch,
          bearing: activeWp.bearing,
          padding: { top: 86, bottom: 52, left: 42, right: 42 },
          duration: 1550,
          essential: true,
        });
      }
    } catch {}
  }, [focusedStageIndex, viewMode, activeWp.lng, activeWp.lat]);

  const zoomToPort = (stageIdx: number, zoomLevel = 14.2) => {
    onSelectStage(stageIdx);
    const wp = waypoints.find((w) => w.stageIndex === stageIdx);
    if (wp && mapRef.current) {
      mapRef.current.flyTo({
        center: [wp.lng, wp.lat],
        zoom: zoomLevel,
        pitch: 58,
        bearing: wp.bearing,
        padding: { top: 86, bottom: 52, left: 42, right: 42 },
        duration: 1500,
      });
    }
  };

  return (
    <div className="relative rounded-3xl overflow-hidden border-2 border-sky-400/50 bg-[#082A63] shadow-[0_24px_60px_rgba(7,34,88,0.5)]">
      {/* Top Floating Tactical Telemetry HUD */}
      <div className="absolute top-3 inset-x-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto rim-lit-capsule px-3.5 py-2 rounded-2xl flex items-center gap-2.5 shadow-xl">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-gold-400 to-amber-500 text-navy-950 flex items-center justify-center">
            {focusedStageIndex >= 10 ? <Truck className="w-4 h-4" /> : <Ship className="w-4 h-4" />}
          </div>
          <div>
            <div className="text-[10px] font-mono text-gold-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>
                {tx(
                  `قمر صناعي حي 3D • المرحلة ${focusedStageIndex}/11`,
                  `Live 3D Satellite Radar • Milestone ${focusedStageIndex}/11`
                )}
              </span>
            </div>
            <div className="text-xs sm:text-sm font-black text-white">
              {lang === 'ar' ? activeWp.labelAr : activeWp.labelEn}
            </div>
          </div>
        </div>

        {/* Camera View & Real Port Zoom Switcher */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 rim-lit-capsule p-1 rounded-2xl shadow-xl">
          <button
            type="button"
            onClick={() => zoomToPort(5, 11.4)}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-black text-sky-200 hover:bg-sky-400 hover:text-navy-950 transition flex items-center gap-1"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>{tx('زووم ميناء الصين', 'China Port')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('TACTICAL')}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black transition flex items-center gap-1 ${
              viewMode === 'TACTICAL'
                ? 'bg-gold-400 text-navy-950 shadow'
                : 'text-sky-100 hover:text-white'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{tx('موقع المرحلة', 'Stage Fly-To')}</span>
          </button>
          <button
            type="button"
            onClick={() => zoomToPort(8, 11.8)}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-black text-gold-300 hover:bg-gold-400 hover:text-navy-950 transition flex items-center gap-1"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>{tx('زووم ميناء الوصول', 'Arrival Port')}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('GLOBE_OVERVIEW')}
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black transition flex items-center gap-1 ${
              viewMode === 'GLOBE_OVERVIEW'
                ? 'bg-emerald-400 text-navy-950 shadow'
                : 'text-sky-100 hover:text-white'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>{tx('الكرة 3D', '3D Globe')}</span>
          </button>
        </div>
      </div>

      {/* MapLibre 3D Globe Viewport */}
      {!mapFailed ? (
        <div
          ref={containerRef}
          dir="ltr"
          className="w-full h-[340px] sm:h-[430px] cursor-grab active:cursor-grabbing"
        />
      ) : (
        <div className="w-full h-[340px] flex flex-col items-center justify-center text-gold-400 p-6 text-center space-y-2">
          <Globe2 className="w-10 h-10 animate-pulse" />
          <p className="text-sm font-black">
            {lang === 'ar' ? activeWp.labelAr : activeWp.labelEn}
          </p>
          <span className="text-xs font-mono text-slate-400 ltr-num">
            GPS: {activeWp.lat.toFixed(3)}°N, {activeWp.lng.toFixed(3)}°E
          </span>
        </div>
      )}

      {/* Bottom GPS Coordinates & Touch Hint Bar */}
      <div className="px-4 py-2.5 luminous-blue-bar border-t flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-100">
        <div className="flex items-center gap-2 font-mono text-[10px] text-sky-300 ltr-num">
          <Compass className="w-3.5 h-3.5 text-gold-400" />
          <span>
            LAT {activeWp.lat.toFixed(3)}° • LNG {activeWp.lng.toFixed(3)}° • PITCH {activeWp.pitch}°
          </span>
        </div>
        <div className="text-[10px] text-gold-300 font-bold flex items-center gap-1.5">
          <Maximize2 className="w-3 h-3" />
          <span>
            {tx(
              'اسحب بطاقات المراحل بالأسفل بإصبعك لتحليق الكاميرا تلقائياً بين الموانئ!',
              'Swipe the stage cards below to fly the 3D camera across ports!'
            )}
          </span>
        </div>
      </div>
    </div>
  );
}

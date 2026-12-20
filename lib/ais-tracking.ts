export type AisProvider = 'VESSELFINDER' | 'MARINETRAFFIC' | 'AISSTREAM' | 'DEAD_RECKONING';

export interface AisTelemetryResult {
  success: boolean;
  mode: 'LIVE_AIS' | 'SIMULATED_ROUTE';
  provider: AisProvider;
  vesselName: string;
  imo: string;
  mmsi: string;
  lat: number;
  lng: number;
  headingDeg: number;
  speedKnots: number;
  navStatus: string;
  lastPort: string;
  nextPort: string;
  etaIso: string;
  updatedAt: string;
}

const KNOWN_VESSELS: Record<string, { imo: string; mmsi: string }> = {
  'COSCO SHIPPING GEMINI': { imo: '9795634', mmsi: '477199200' },
  'MSC AMELIA': { imo: '9839442', mmsi: '636020876' },
  'EVER GIVEN': { imo: '9811000', mmsi: '353136000' },
  'MAERSK MC-KINNEY MOLLER': { imo: '9619907', mmsi: '219018271' },
};

const CHINA_TO_EG_LANE: Array<{ lat: number; lng: number; heading: number; status: string }> = [
  { lat: 29.938, lng: 121.844, heading: 185, status: 'Moored at Ningbo Port (China)' },
  { lat: 29.938, lng: 121.844, heading: 185, status: 'Cargo Consolidation at Origin' },
  { lat: 29.938, lng: 121.844, heading: 185, status: 'QC Inspection Complete' },
  { lat: 29.938, lng: 121.844, heading: 185, status: 'Container Sealed & Ready' },
  { lat: 29.938, lng: 121.844, heading: 185, status: 'Container Sealed & Ready' },
  { lat: 23.5, lng: 119.8, heading: 215, status: 'Departed Taiwan Strait' },
  { lat: 14.2, lng: 42.6, heading: 332, status: 'Under way in Red Sea (Suez Approach)' },
  { lat: 31.186, lng: 29.874, heading: 280, status: 'Berthed at Alexandria Container Terminal' },
  { lat: 31.186, lng: 29.874, heading: 280, status: 'Customs Inspection Yard' },
  { lat: 31.186, lng: 29.874, heading: 280, status: 'Cleared — Handed to Domestic Courier' },
  { lat: 31.186, lng: 29.874, heading: 280, status: 'Delivered to Consignee Warehouse' },
];

export async function fetchVesselAisTelemetry(params: {
  vesselName: string;
  currentStageIndex: number;
  destinationPort: string;
  originPort?: string;
  estimatedArrival?: Date | null;
}): Promise<AisTelemetryResult> {
  const vesselUpper = (params.vesselName || 'COSCO SHIPPING GEMINI').toUpperCase();
  const known = KNOWN_VESSELS[vesselUpper] || { imo: '9795634', mmsi: '477199200' };

  const providerEnv = (process.env.AIS_PROVIDER || '').toUpperCase();
  const apiKey = process.env.AIS_API_KEY;

  // Live VesselFinder API integration (activates automatically when AIS_API_KEY is configured)
  if (apiKey && providerEnv === 'VESSELFINDER') {
    try {
      const url = `https://api.vesselfinder.com/vessels?userkey=${encodeURIComponent(
        apiKey
      )}&imo=${encodeURIComponent(known.imo)}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const ais = data?.[0]?.AIS;
        if (ais && typeof ais.LATITUDE === 'number' && typeof ais.LONGITUDE === 'number') {
          return {
            success: true,
            mode: 'LIVE_AIS',
            provider: 'VESSELFINDER',
            vesselName: ais.NAME || params.vesselName,
            imo: String(ais.IMO || known.imo),
            mmsi: String(ais.MMSI || known.mmsi),
            lat: ais.LATITUDE,
            lng: ais.LONGITUDE,
            headingDeg: Number(ais.HEADING || ais.COURSE || 0),
            speedKnots: Number(ais.SPEED || 0),
            navStatus: String(ais.NAVSTAT || 'Under way using engine'),
            lastPort: params.originPort || 'Ningbo, China',
            nextPort: params.destinationPort || 'Alexandria, Egypt',
            etaIso: ais.ETA || (params.estimatedArrival?.toISOString() ?? new Date(Date.now() + 9 * 86400000).toISOString()),
            updatedAt: new Date().toISOString(),
          };
        }
      }
    } catch {
      // gracefully fallback to route dead-reckoning
    }
  }

  // Deterministic ocean route dead-reckoning synced to current 11-stage progress
  const idx = Math.max(0, Math.min(CHINA_TO_EG_LANE.length - 1, (params.currentStageIndex || 1) - 1));
  const pt = CHINA_TO_EG_LANE[idx];
  const isAtSea = params.currentStageIndex === 6 || params.currentStageIndex === 7;

  return {
    success: true,
    mode: 'SIMULATED_ROUTE',
    provider: 'DEAD_RECKONING',
    vesselName: params.vesselName || 'COSCO SHIPPING GEMINI',
    imo: known.imo,
    mmsi: known.mmsi,
    lat: pt.lat,
    lng: pt.lng,
    headingDeg: pt.heading,
    speedKnots: isAtSea ? 18.4 : 0.0,
    navStatus: pt.status,
    lastPort: params.originPort || 'Ningbo / Yiwu',
    nextPort: params.destinationPort || 'Alexandria Port',
    etaIso: params.estimatedArrival
      ? params.estimatedArrival.toISOString()
      : new Date(Date.now() + 9 * 86400000).toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function getAisStatusMeta() {
  return {
    configured: Boolean(process.env.AIS_API_KEY),
    provider: (process.env.AIS_PROVIDER || 'DEAD_RECKONING').toUpperCase(),
    envKeys: ['AIS_PROVIDER', 'AIS_API_KEY'],
  };
}

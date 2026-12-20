export type CourierAdapterType = 'BOSTA' | 'SMSA' | 'ARAMEX' | 'WEBHOOK' | 'MANUAL';

export interface CourierDispatchRequest {
  shipmentId?: string;
  trackingNumber: string;
  recipientName: string;
  recipientPhone: string;
  city: string;
  address: string;
  weightKg: number;
  cbm: number;
  pieces: number;
  codAmountLocal?: number;
  description: string;
}

export interface CourierDispatchResult {
  success: boolean;
  mode: 'LIVE_API' | 'SANDBOX_READY';
  adapter: CourierAdapterType;
  awb: string;
  trackingUrl: string;
  labelUrl?: string;
  rawStatus: string;
  messageAr: string;
}

export interface CourierTrackResult {
  success: boolean;
  mode: 'LIVE_API' | 'SANDBOX_READY';
  adapter: CourierAdapterType;
  awb: string;
  status: 'PICKED_UP' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'PENDING';
  lastLocation: string;
  updatedAt: string;
  trackingUrl: string;
}

export interface CourierConfig {
  code: string;
  adapterType: CourierAdapterType;
  apiEndpoint?: string | null;
  apiKey?: string | null;
  trackingUrlTemplate?: string | null;
}

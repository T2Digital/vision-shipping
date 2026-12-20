'use client';

import React, { useEffect, useState } from 'react';
import { Download, Satellite, Truck, CheckCircle2, Clock } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import CountryFlag from '@/components/ui/CountryFlag';
import AdminAnalyticsCharts from '@/components/futuristic/AdminAnalyticsCharts';
import AdminTariffBackupPanel from '@/components/admin/AdminTariffBackupPanel';

interface AdminOverviewModuleProps {
  loading: boolean;
  shipments: any[];
  orders: any[];
  quotes: any[];
  containers: any[];
  products: any[];
  couriers: any[];
  settings: Record<string, string>;
  totalRevenueUSD: number;
  totalCollectedUSD: number;
  onExportCSV: () => void;
}

export default function AdminOverviewModule({
  loading,
  shipments,
  orders,
  quotes,
  containers,
  products,
  couriers,
  settings,
  totalRevenueUSD,
  totalCollectedUSD,
  onExportCSV,
}: AdminOverviewModuleProps) {
  const { tx } = useTranslation();
  const [courierMatrix, setCourierMatrix] = useState<any[]>([]);
  const [aisMeta, setAisMeta] = useState<{ configured: boolean; provider: string } | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/couriers/track').then((r) => r.json()).catch(() => null),
      fetch('/api/shipments/status/ais').then((r) => r.json()).catch(() => null),
    ]).then(([cData, aData]) => {
      if (cData?.success && Array.isArray(cData.integrations)) {
        setCourierMatrix(cData.integrations);
      }
      if (aData?.success && aData.ais) {
        setAisMeta(aData.ais);
      }
    });
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white drop-shadow">
            {tx('مركز المؤشرات والتقارير التنفيذية', 'Executive Analytics & Operations Overview')}
          </h1>
          <p className="text-xs text-sky-200/85 mt-0.5">
            {tx(
              'متابعة حية للشحن البحري، متجر المصانع الإقليمي، والتدفقات المالية',
              'Real-time telemetry across sea freight, regional factory marketplace, and revenue'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onExportCSV}
          className="py-2.5 px-5 rounded-xl rim-lit-capsule hover:border-gold-400 text-gold-300 font-black text-xs shadow flex items-center gap-2 self-start"
        >
          <Download className="w-4 h-4" />
          <span>{tx('تصدير التقرير الشامل Excel / CSV', 'Export Master CSV Report')}</span>
        </button>
      </div>

      {/* KPI Grid */}
      {loading && shipments.length === 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-3xl skeleton-shimmer border border-slate-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rim-lit-card p-5 rounded-3xl space-y-1">
            <span className="text-xs text-sky-200/80 font-bold block">
              {tx('إجمالي حجم الأعمال', 'Total Gross Volume')}
            </span>
            <div className="text-2xl font-black text-gold-300 font-mono ltr-num block">
              ${totalRevenueUSD.toLocaleString()}
            </div>
            <span className="text-[11px] text-emerald-300 font-bold block">
              {tx('محصّل:', 'Collected:')}{' '}
              <span className="ltr-num">${totalCollectedUSD.toLocaleString()}</span>
            </span>
          </div>

          <div className="rim-lit-card p-5 rounded-3xl space-y-1">
            <span className="text-xs text-sky-200/80 font-bold block">
              {tx('الشحنات البحرية النشطة', 'Active Sea Shipments')}
            </span>
            <div className="text-2xl font-black text-white ltr-num block">{shipments.length}</div>
            <span className="text-[11px] text-sky-300 font-bold block">
              {containers.length} {tx('حاويات أم مجمعة', 'LCL Master Containers')}
            </span>
          </div>

          <div className="rim-lit-card p-5 rounded-3xl space-y-1">
            <span className="text-xs text-sky-200/80 font-bold block">
              {tx('طلبات متجر الموردين', 'Marketplace Orders')}
            </span>
            <div className="text-2xl font-black text-white ltr-num block">{orders.length}</div>
            <span className="text-[11px] text-gold-300 font-bold block">
              {products.length} {tx('منتج في 3 دول', 'Products across 3 countries')}
            </span>
          </div>

          <div className="rim-lit-card p-5 rounded-3xl space-y-1">
            <span className="text-xs text-sky-200/80 font-bold block">
              {tx('طلبات تسعير قيد الانتظار', 'Pending Quote Requests')}
            </span>
            <div className="text-2xl font-black text-amber-400 ltr-num block">
              {quotes.filter((q) => q.status === 'PENDING').length}
            </div>
            <span className="text-[11px] text-slate-300 font-bold block">
              {tx('إجمالي العروض:', 'Total Quotes:')} {quotes.length}
            </span>
          </div>
        </div>
      )}

      {/* Regional Market Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(
          [
            { code: 'EG', name: tx('سوق مصر (EGP)', 'Egypt Market (EGP)'), rate: settings.rate_usd_to_egp || '50.25' },
            { code: 'SA', name: tx('سوق السعودية (SAR)', 'Saudi Market (SAR)'), rate: settings.rate_usd_to_sar || '3.75' },
            { code: 'AE', name: tx('سوق الإمارات (AED)', 'UAE Market (AED)'), rate: settings.rate_usd_to_aed || '3.67' },
          ] as const
        ).map((reg) => {
          const regShipments = shipments.filter((s) => (s.destinationCountry || 'EG') === reg.code).length;
          const regOrders = orders.filter((o) => o.countryCode === reg.code).length;
          const regCouriers = couriers.filter((c) => c.countryCode === reg.code).length;
          return (
            <div key={reg.code} className="rim-lit-card text-white p-5 rounded-3xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-sm flex items-center gap-2">
                  <CountryFlag code={reg.code} className="w-5 h-3.5" /> {reg.name}
                </span>
                <span className="text-[11px] font-mono text-gold-400 ltr-num whitespace-nowrap">
                  $1 = {reg.rate}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                <div className="bg-navy-900 p-2 rounded-xl">
                  <strong className="block text-gold-400 text-base ltr-num">{regShipments}</strong>
                  <span className="text-[10px] text-slate-400">{tx('شحنات', 'Shipments')}</span>
                </div>
                <div className="bg-navy-900 p-2 rounded-xl">
                  <strong className="block text-emerald-400 text-base ltr-num">{regOrders}</strong>
                  <span className="text-[10px] text-slate-400">{tx('طلبات متجر', 'Orders')}</span>
                </div>
                <div className="bg-navy-900 p-2 rounded-xl">
                  <strong className="block text-sky-400 text-base ltr-num">{regCouriers}</strong>
                  <span className="text-[10px] text-slate-400">{tx('شركات توصيل', 'Couriers')}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Integrations Readiness Panel (Couriers API + AIS Vessel Tracking) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rim-lit-card p-5 rounded-3xl text-white space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-black text-gold-300">
              <Truck className="w-4 h-4" />
              <span>{tx('جاهزية ربط APIs شركات الشحن الداخلي', 'Domestic Courier API Adapters')}</span>
            </div>
            <span className="text-[10px] font-mono text-sky-300">AUTO-SWITCH</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(courierMatrix.length > 0
              ? courierMatrix
              : [
                  { adapter: 'BOSTA', country: 'EG', configured: false, envKey: 'BOSTA_API_KEY' },
                  { adapter: 'SMSA', country: 'SA', configured: false, envKey: 'SMSA_API_KEY' },
                  { adapter: 'ARAMEX', country: 'AE', configured: false, envKey: 'ARAMEX_API_KEY' },
                  { adapter: 'WEBHOOK', country: 'MENA', configured: false, envKey: 'COURIER_WEBHOOK_SECRET' },
                ]
            ).map((item: any) => (
              <div
                key={item.adapter}
                className="p-2.5 rounded-xl bg-[#041028]/80 border border-sky-400/20 flex items-center justify-between gap-2"
              >
                <span className="font-mono font-bold text-white">{item.adapter}</span>
                {item.configured ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" /> LIVE
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                    <Clock className="w-3.5 h-3.5" /> READY
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="rim-lit-card p-5 rounded-3xl text-white space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-black text-sky-300">
              <Satellite className="w-4 h-4 text-gold-400" />
              <span>{tx('محرك التتبع الآلي للسفن عبر AIS', 'Automated AIS Vessel Tracking Engine')}</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-300">
              {aisMeta?.configured ? 'LIVE AIS' : 'ROUTE READY'}
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {aisMeta?.configured
              ? tx(
                  `متصل حياً بمزود ${aisMeta.provider} لجلب إحداثيات السفن وسرعتها وزاوية الإبحار تلقائياً.`,
                  `Connected live to ${aisMeta.provider} for automated vessel coordinates, speed & ETA.`
                )
              : tx(
                  'يعمل حالياً بحساب المسار البحري التلقائي (Dead Reckoning)؛ ويتحول تلقائياً للربط الحي مع VesselFinder بمجرد إضافة AIS_PROVIDER و AIS_API_KEY.',
                  'Currently running automated ocean dead-reckoning. Switches automatically to live VesselFinder AIS once AIS_PROVIDER & AIS_API_KEY are set.'
                )}
          </p>
        </div>
      </div>

      {/* Live CBM Tariff Engine & Automated Cloud R2 Backup */}
      <AdminTariffBackupPanel />

      {/* Interactive Recharts Executive BI Analytics */}
      <AdminAnalyticsCharts shipments={shipments} orders={orders} />
    </div>
  );
}

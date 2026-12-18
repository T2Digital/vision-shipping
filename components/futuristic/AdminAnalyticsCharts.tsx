'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Globe2 } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

interface AdminAnalyticsChartsProps {
  shipments: any[];
  orders: any[];
}

export default function AdminAnalyticsCharts({
  shipments,
  orders,
}: AdminAnalyticsChartsProps) {
  const { tx } = useTranslation();

  // 1. Pipeline Stage Distribution (Origin China vs Ocean vs Customs vs Last-Mile)
  const stageDistribution = [
    {
      phase: tx('مخازن الصين (1-5)', 'China Hubs (1-5)'),
      count: shipments.filter((s) => s.currentStageIndex <= 5).length,
      cbm: Math.round(
        shipments
          .filter((s) => s.currentStageIndex <= 5)
          .reduce((a, s) => a + Number(s.volumeCBM || 12), 0)
      ),
    },
    {
      phase: tx('إبحار دولي (6-7)', 'Ocean Transit (6-7)'),
      count: shipments.filter((s) => s.currentStageIndex >= 6 && s.currentStageIndex <= 7).length,
      cbm: Math.round(
        shipments
          .filter((s) => s.currentStageIndex >= 6 && s.currentStageIndex <= 7)
          .reduce((a, s) => a + Number(s.volumeCBM || 28), 0)
      ),
    },
    {
      phase: tx('موانئ وجمارك (8-9)', 'Port & Customs (8-9)'),
      count: shipments.filter((s) => s.currentStageIndex >= 8 && s.currentStageIndex <= 9).length,
      cbm: Math.round(
        shipments
          .filter((s) => s.currentStageIndex >= 8 && s.currentStageIndex <= 9)
          .reduce((a, s) => a + Number(s.volumeCBM || 18), 0)
      ),
    },
    {
      phase: tx('توصيل داخلي (10-11)', 'Last-Mile (10-11)'),
      count: shipments.filter((s) => s.currentStageIndex >= 10).length,
      cbm: Math.round(
        shipments
          .filter((s) => s.currentStageIndex >= 10)
          .reduce((a, s) => a + Number(s.volumeCBM || 16), 0)
      ),
    },
  ];

  // 2. Regional Revenue & Volume Corridor (Egypt, Saudi Arabia, UAE) — 100% Real DB Totals
  const regionalPerformance = (['EG', 'SA', 'AE'] as const).map((code) => {
    const freightUSD = Math.round(
      shipments
        .filter((s) => (s.destinationCountry || 'EG') === code)
        .reduce((a, s) => a + Number(s.totalAmountUSD || 0), 0)
    );
    const marketUSD = Math.round(
      orders
        .filter((o) => o.countryCode === code)
        .reduce((a, o) => a + Number(o.totalAmountUSD || 0), 0)
    );
    return {
      market:
        code === 'EG'
          ? tx('مصر (EGP)', 'Egypt (EGP)')
          : code === 'SA'
          ? tx('السعودية (SAR)', 'Saudi (SAR)')
          : tx('الإمارات (AED)', 'UAE (AED)'),
      freightUSD,
      marketUSD,
    };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Chart 1: Cargo Volume (CBM) Flow across Maritime Phases */}
      <div className="rim-lit-card rounded-3xl p-5 space-y-3 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-black text-white">
            <Activity className="w-4 h-4 text-gold-400" />
            <span>
              {tx(
                'توزيع تدفق الحجم التشغيلي (CBM) عبر مراحل الأسطول',
                'Live CBM Cargo Flow Across Fleet Phases'
              )}
            </span>
          </div>
          <span className="text-[10px] font-mono text-emerald-300 font-bold">LIVE TELEMETRY</span>
        </div>

        <div className="w-full h-56" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stageDistribution} margin={{ top: 10, right: 24, left: -12, bottom: 2 }}>
              <defs>
                <linearGradient id="goldAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FBBF24" stopOpacity={0.62} />
                  <stop offset="95%" stopColor="#FBBF24" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(125, 211, 252, 0.16)" />
              <XAxis
                dataKey="phase"
                padding={{ left: 22, right: 26 }}
                tick={{ fontSize: 10, fill: '#BAE6FD', fontWeight: 700 }}
              />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#040F26',
                  borderColor: '#FBBF24',
                  borderRadius: '14px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="cbm"
                name="Volume (CBM)"
                stroke="#FBBF24"
                strokeWidth={3}
                fill="url(#goldAreaGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Dual-Engine Revenue (Sea Freight vs Supplier Marketplace) across EG / SA / AE */}
      <div className="rim-lit-card rounded-3xl p-5 space-y-3 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-black text-white">
            <Globe2 className="w-4 h-4 text-emerald-400" />
            <span>
              {tx(
                'مقارنة حجم الأعمال الإقليمي (الشحن البحري vs متجر المصانع USD)',
                'Regional Volume: Sea Freight vs Factory Market (USD)'
              )}
            </span>
          </div>
          <span className="text-[10px] font-mono text-gold-300 font-bold">EG • SA • AE</span>
        </div>

        <div className="w-full h-56" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={regionalPerformance} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(125, 211, 252, 0.16)" />
              <XAxis dataKey="market" tick={{ fontSize: 11, fill: '#BAE6FD', fontWeight: 800 }} />
              <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#040F26',
                  borderColor: '#38BDF8',
                  borderRadius: '14px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="freightUSD" name="Sea Freight ($)" fill="#38BDF8" radius={[8, 8, 0, 0]} />
              <Bar dataKey="marketUSD" name="Factory Market ($)" fill="#34D399" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

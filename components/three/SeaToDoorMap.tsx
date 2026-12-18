'use client';

import React from 'react';
import { Ship, Truck, Warehouse, Anchor, ShieldCheck, ExternalLink, MapPin, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

interface SeaToDoorMapProps {
  shipment: any;
}

export default function SeaToDoorMap({ shipment }: SeaToDoorMapProps) {
  const { tx, isRTL, lang } = useTranslation();
  if (!shipment) return null;

  const COUNTRY_META: Record<string, { flag: string; name: string; corridor: string }> = {
    EG: {
      flag: '🇪🇬',
      name: tx('مصر', 'Egypt', '埃及'),
      corridor: tx(
        'بحر الصين ➔ باب المندب ➔ البحر الأحمر ➔ الموانئ المصرية',
        'South China Sea ➔ Bab el-Mandeb ➔ Red Sea ➔ Egyptian Ports',
        '中国南海 ➔ 曼德海峡 ➔ 红海 ➔ 埃及港口'
      ),
    },
    SA: {
      flag: '🇸🇦',
      name: tx('السعودية', 'Saudi Arabia', '沙特'),
      corridor: tx(
        'بحر الصين ➔ المحيط الهندي ➔ موانئ جدة والدمام',
        'South China Sea ➔ Indian Ocean ➔ Jeddah & Dammam Ports',
        '中国南海 ➔ 印度洋 ➔ 吉达/达曼港'
      ),
    },
    AE: {
      flag: '🇦🇪',
      name: tx('الإمارات', 'UAE', '阿联酋'),
      corridor: tx(
        'بحر الصين ➔ بحر العرب ➔ ميناء جبل علي - دبي',
        'South China Sea ➔ Arabian Sea ➔ Jebel Ali Port - Dubai',
        '中国南海 ➔ 阿拉伯海 ➔ 迪拜杰贝阿里港'
      ),
    },
  };

  const stage = shipment.currentStageIndex || 1;
  const country = COUNTRY_META[shipment.destinationCountry || 'EG'] || COUNTRY_META.EG;

  // Sea progress: stages 1 to 9 map to 0% -> 100% of Sea Voyage
  const seaPercent = Math.min(100, Math.max(6, Math.round(((Math.min(stage, 9) - 1) / 8) * 100)));
  // Domestic Last-Mile progress: stages 9 to 11 map to 0% -> 100% of Land Delivery
  const landPercent = stage < 9 ? 0 : stage === 9 ? 15 : stage === 10 ? 65 : 100;

  const courierDisplayName =
    lang === 'ar'
      ? shipment.domesticCourier?.nameAr || 'أسطول فيجن للشحن الداخلي'
      : shipment.domesticCourier?.nameEn || shipment.domesticCourier?.nameAr || 'Vision Domestic Fleet';

  const seaMarkerOffset = `calc(${Math.min(92, Math.max(2, seaPercent))}% - 18px)`;
  const landMarkerOffset = `calc(${Math.min(86, Math.max(4, landPercent))}% - 16px)`;

  return (
    <div className="bg-gradient-to-br from-navy-950 via-navy-900 to-navy-950 text-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-navy-800 overflow-hidden relative space-y-6">
      {/* Subtle Animated Radar Background */}
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none" />

      {/* Top Corridor Telemetry Header */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-navy-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-gold-400 text-xs font-bold">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
            <span>
              {tx(
                'التتبع الملاحي والبري الموحد (Sea-to-Door Live Telemetry)',
                'Unified Sea-to-Door Live Telemetry',
                '海陆联运实时追踪 (Sea-to-Door)'
              )}
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-black mt-1">
            🇨🇳 {shipment.supplierCity || tx('مستودع الصين', 'China Hub', '中国仓库')}{' '}
            <span className="text-gold-400">{isRTL ? '⬅' : '➔'}</span> {country.flag} {shipment.destinationPort}{' '}
            <span className="text-emerald-400">{isRTL ? '⬅' : '➔'}</span>{' '}
            {shipment.deliveryCity || tx('مخزن العميل', 'Client Warehouse', '客户仓库')}
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">{country.corridor}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {shipment.vesselName && (
            <span className="px-3 py-1.5 rounded-xl bg-navy-800/90 border border-navy-700 text-xs font-bold text-sky-300 flex items-center gap-1.5 ltr-num">
              <Ship className="w-3.5 h-3.5 text-gold-400" />
              <span>{shipment.vesselName}</span>
            </span>
          )}
          {shipment.acidNumber && (
            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-mono font-bold text-emerald-300 flex items-center gap-1.5 ltr-num">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ACID: {shipment.acidNumber}</span>
            </span>
          )}
        </div>
      </div>

      {/* Animated Dual Corridor (Sea Leg + Domestic Last-Mile Leg) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Leg 1: Maritime Voyage (China Warehouse -> Destination Port) */}
        <div className="lg:col-span-8 bg-navy-900/75 rounded-2xl p-4 sm:p-5 border border-navy-800 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-black text-sky-300 flex items-center gap-1.5">
              <Anchor className="w-4 h-4 text-gold-400" />
              {tx(
                '1. الرحلة البحرية الدولية (المراحل 1 - 9)',
                '1. International Maritime Voyage (Stages 1 - 9)',
                '1. 国际海运航程 (阶段 1 - 9)'
              )}
            </span>
            <span className="font-mono text-gold-400 font-bold ltr-num">
              {seaPercent}% {tx('مكتمل', 'Complete', '已完成')}
            </span>
          </div>

          {/* Interactive Sea Track */}
          <div className="relative py-6 px-2">
            <div className="w-full h-2.5 bg-navy-950 rounded-full overflow-hidden border border-navy-800 relative">
              <div
                className={`h-full ${
                  isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                } from-sky-400 via-gold-400 to-emerald-400 rounded-full transition-all duration-1000`}
                style={{ width: `${seaPercent}%` }}
              />
            </div>

            {/* Animated Floating Ship Marker */}
            <div
              className="absolute top-1/2 -translate-y-1/2 transition-all duration-1000"
              style={isRTL ? { right: seaMarkerOffset } : { left: seaMarkerOffset }}
            >
              <div className="relative">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-gold-400 to-amber-600 text-navy-950 flex items-center justify-center shadow-lg shadow-gold-500/40 border-2 border-white animate-float3d">
                  <Ship className="w-5 h-5" />
                </div>
                <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap bg-navy-950 text-gold-400 border border-gold-500/40 px-2 py-0.5 rounded-md text-[9px] font-black shadow ltr-num">
                  {tx(`مرحلة ${Math.min(stage, 9)}/9`, `Stage ${Math.min(stage, 9)}/9`, `阶段 ${Math.min(stage, 9)}/9`)}
                </span>
              </div>
            </div>
          </div>

          {/* Checkpoints Footer */}
          <div className="grid grid-cols-4 gap-2 text-[10px] text-slate-400 pt-1">
            <div className={stage >= 3 ? 'text-emerald-400 font-bold' : ''}>
              🇨🇳 {tx('مخازن الصين', 'China Hub', '中国仓库')}
            </div>
            <div className={stage >= 6 ? 'text-gold-400 font-bold text-center' : 'text-center'}>
              ⚓ {tx('الإبحار', 'Sailing', '启航')}
            </div>
            <div className={stage >= 8 ? 'text-sky-300 font-bold text-center' : 'text-center'}>
              {country.flag} {tx('رصيف الميناء', 'Port Berth', '目的港')}
            </div>
            <div className={`${stage >= 9 ? 'text-emerald-400 font-bold' : ''} ${isRTL ? 'text-left' : 'text-right'}`}>
              🛃 {tx('الإفراج الجمركي', 'Customs Cleared', '海关放行')}
            </div>
          </div>
        </div>

        {/* Leg 2: Domestic Last-Mile Courier (Port -> Client Doorstep) */}
        <div className="lg:col-span-4 bg-navy-900/75 rounded-2xl p-4 sm:p-5 border border-navy-800 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-black text-amber-300 flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-amber-400" />
              {tx('2. الشحن الداخلي لبابك', '2. Domestic Last-Mile', '2. 国内派送到门')}
            </span>
            <span className="font-mono text-amber-400 font-bold ltr-num">
              {shipment.deliveryType === 'PORT_PICKUP'
                ? tx('استلام ميناء', 'Port Pickup', '港口自提')
                : `${landPercent}%`}
            </span>
          </div>

          {shipment.deliveryType === 'PORT_PICKUP' ? (
            <div className="py-4 text-center space-y-1.5 bg-navy-950/60 rounded-xl p-3 border border-navy-800">
              <Warehouse className="w-6 h-6 text-gold-400 mx-auto" />
              <p className="text-xs font-bold text-white">
                {tx('استلام مباشر من ساحة الميناء', 'Direct Port Terminal Pickup', '目的港码头直接自提')}
              </p>
              <p className="text-[10px] text-slate-400">
                {tx(
                  'يمكنك طلب التوصيل لباب مخزنك من الأسفل في أي وقت',
                  'You can switch to doorstep warehouse delivery below anytime',
                  '您可随时在下方申请派送到仓'
                )}
              </p>
            </div>
          ) : (
            <>
              <div className="relative py-5 px-2">
                <div className="w-full h-2.5 bg-navy-950 rounded-full overflow-hidden border border-navy-800">
                  <div
                    className={`h-full ${
                      isRTL ? 'bg-gradient-to-l' : 'bg-gradient-to-r'
                    } from-amber-400 to-emerald-400 rounded-full transition-all duration-1000`}
                    style={{ width: `${landPercent}%` }}
                  />
                </div>
                <div
                  className="absolute top-1/2 -translate-y-1/2 transition-all duration-1000"
                  style={isRTL ? { right: landMarkerOffset } : { left: landMarkerOffset }}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-lg border-2 ${
                      landPercent === 100
                        ? 'bg-emerald-500 text-navy-950 border-white'
                        : landPercent > 0
                        ? 'bg-amber-400 text-navy-950 border-white'
                        : 'bg-navy-800 text-slate-400 border-navy-700'
                    }`}
                  >
                    {landPercent === 100 ? <CheckCircle2 className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">{tx('شركة التوصيل:', 'Courier Partner:', '派送承运商:')}</span>
                  <strong className="text-white">{courierDisplayName}</strong>
                </div>
                {shipment.domesticAwb && (
                  <div className="flex items-center justify-between bg-navy-950/80 px-2.5 py-1.5 rounded-xl border border-gold-500/30">
                    <span className="font-mono text-gold-400 font-bold ltr-num">AWB: {shipment.domesticAwb}</span>
                    {shipment.domesticTrackingUrl && (
                      <a
                        href={shipment.domesticTrackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-emerald-400 hover:underline font-bold flex items-center gap-1"
                      >
                        <span>{tx('تتبع المندوب', 'Track Courier', '追踪快递')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
                {shipment.warehouseAddress && (
                  <div className="text-[10px] text-slate-400 flex items-start gap-1 pt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{shipment.warehouseAddress}</span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

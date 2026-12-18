'use client';

import React, { useState } from 'react';
import { Copy, CheckCircle2, RotateCw, ShieldCheck, Ship, Sparkles, MapPin } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

interface VipShippingMarkCard3DProps {
  shippingMark: string;
  merchantName: string;
  countryCode?: string;
  onCopy?: (text: string) => void;
}

export default function VipShippingMarkCard3D({
  shippingMark,
  merchantName,
  countryCode = 'EG',
  onCopy,
}: VipShippingMarkCard3DProps) {
  const { tx } = useTranslation();
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 16,
      ry: (px - 0.5) * 20,
      gx: px * 100,
      gy: py * 100,
      hovering: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  };

  const warehouseAddressText = `RECEIVER: VISION SHIPPING (${shippingMark})\nADD: Room 108, Bldg B, Futian Logistics Park, Yiwu, Zhejiang, China\n浙江省义乌市福田物流园B栋108仓 (唛头: ${shippingMark})\nTEL: +86 138-0013-8000`;

  const triggerCopy = (val: string) => {
    navigator.clipboard?.writeText(val);
    setCopied(true);
    onCopy?.(val);
    setTimeout(() => setCopied(false), 2200);
  };

  const destHubLabel =
    countryCode === 'SA'
      ? tx('خط المملكة العربية السعودية 🇸🇦', 'Saudi Arabia Corridor 🇸🇦')
      : countryCode === 'AE'
      ? tx('خط الإمارات العربية المتحدة 🇦🇪', 'UAE Direct Corridor 🇦🇪')
      : tx('خط جمهورية مصر العربية 🇪🇬', 'Egypt Direct Corridor 🇪🇬');

  return (
    <div className="space-y-3 select-none">
      <div
        className="perspective-1200 w-full max-w-lg mx-auto"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry + (flipped ? 180 : 0)}deg)`,
            transition: tilt.hovering ? 'transform 120ms ease-out' : 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            transformStyle: 'preserve-3d',
          }}
          className="relative w-full h-[245px] sm:h-[265px] cursor-pointer"
          onClick={() => setFlipped((prev) => !prev)}
        >
          {/* FRONT FACE: Brushed Obsidian & Champagne Gold Metallic VIP Merchant Card */}
          <div
            style={{ backfaceVisibility: 'hidden' }}
            className="absolute inset-0 rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-[#050D1A] via-[#0D213F] to-[#040914] border-2 border-gold-500/45 shadow-gold-glow overflow-hidden flex flex-col justify-between text-white"
          >
            {/* Dynamic Holographic Specular Sheen */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35 transition-opacity"
              style={{
                background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(251,240,196,0.5), rgba(212,175,55,0.12) 40%, transparent 70%)`,
              }}
            />
            <div className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-gold-500/10 blur-2xl" />

            {/* Top Brand Row */}
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5" dir="ltr">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-gold-300 via-gold-500 to-amber-600 text-navy-950 flex items-center justify-center shadow-lg">
                  <Ship className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-black text-xs tracking-widest text-white block">
                    VISION <span className="text-gold-400">VIP PASS</span>
                  </span>
                  <span className="text-[10px] text-gold-300/80 font-mono">VERIFIED IMPORTER ID</span>
                </div>
              </div>

              <span className="px-2.5 py-1 rounded-xl bg-gold-500/15 border border-gold-500/35 text-[10px] font-bold text-gold-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {destHubLabel}
              </span>
            </div>

            {/* Center Engraved Metallic Shipping Mark */}
            <div className="relative z-10 my-1">
              <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block mb-1">
                {tx('كود التخزين الموحد على الكراتين (Shipping Mark)', 'Official Warehouse Carton Shipping Mark')}
              </span>
              <div className="flex items-center justify-between gap-3">
                <span
                  dir="ltr"
                  className="font-mono text-2xl sm:text-3xl font-black tracking-wider bg-gradient-to-r from-amber-200 via-gold-400 to-amber-200 bg-clip-text text-transparent drop-shadow"
                >
                  {shippingMark}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerCopy(shippingMark);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-navy-950 font-black text-xs flex items-center gap-1.5 shadow-md transition"
                >
                  {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? tx('تم النسخ', 'Copied') : tx('نسخ الكود', 'Copy ID')}</span>
                </button>
              </div>
            </div>

            {/* Bottom Merchant Info & Flip Hint */}
            <div className="relative z-10 flex items-end justify-between border-t border-white/10 pt-3">
              <div>
                <span className="text-[9px] text-slate-400 uppercase block">
                  {tx('اسم التاجر / الشركة المعتمدة', 'Authorized Importer')}
                </span>
                <strong className="text-sm font-black text-white">{merchantName}</strong>
              </div>
              <span className="text-[10px] text-gold-300 flex items-center gap-1 font-bold">
                <RotateCw className="w-3 h-3" />
                {tx('اضغط لقلب البطاقة وعنوان الصين', 'Tap to flip for China Warehouse')}
              </span>
            </div>
          </div>

          {/* BACK FACE: Yiwu & Guangzhou Receiving Warehouse Instructions */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
            className="absolute inset-0 rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#0A182E] via-[#061020] to-[#0D213F] border-2 border-emerald-400/45 shadow-2xl overflow-hidden flex flex-col justify-between text-white"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gold-400" />
                {tx('عنوان الاستلام بمستودعاتنا في الصين', 'China Consolidation Warehouse Address')}
              </span>
              <span className="text-[10px] font-mono text-gold-400 bg-navy-950 px-2 py-0.5 rounded-lg border border-gold-500/30 ltr-num">
                {shippingMark}
              </span>
            </div>

            <pre
              dir="ltr"
              className="text-[11px] font-mono text-slate-200 bg-navy-950/85 p-3 rounded-2xl border border-navy-700 leading-relaxed whitespace-pre-wrap text-left"
            >
              {warehouseAddressText}
            </pre>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  triggerCopy(warehouseAddressText);
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-black text-xs flex items-center gap-1.5 shadow"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{tx('نسخ العنوان لإرساله للمصنع الصيني', 'Copy Full Address for Supplier')}</span>
              </button>

              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                {tx('اضغط للعودة للوجه الأمامي', 'Tap to flip back')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

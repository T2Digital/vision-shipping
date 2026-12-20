'use client';

import React from 'react';
import { Plus } from 'lucide-react';
import CountryFlag from '@/components/ui/CountryFlag';

interface AdminCouriersModuleProps {
  couriers: any[];
  role: string;
  showAddCourier: boolean;
  setShowAddCourier: (v: boolean) => void;
  courierForm: any;
  setCourierForm: (v: any) => void;
  onCreateCourier: (e: React.FormEvent) => void;
  onReload: (role: string) => void;
}

export default function AdminCouriersModule({
  couriers,
  role,
  showAddCourier,
  setShowAddCourier,
  courierForm,
  setCourierForm,
  onCreateCourier,
  onReload,
}: AdminCouriersModuleProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-black text-white">
          شبكة شركات الشحن والتوصيل الداخلي ({couriers.length})
        </h1>
        <button
          type="button"
          onClick={() => setShowAddCourier(!showAddCourier)}
          className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>ربط شركة شحن داخلي جديدة</span>
        </button>
      </div>

      {showAddCourier && (
        <form onSubmit={onCreateCourier} className="rim-lit-card p-6 rounded-3xl space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="اسم شركة التوصيل *"
              value={courierForm.nameAr}
              onChange={(e) => setCourierForm({ ...courierForm, nameAr: e.target.value })}
              className="p-2.5 rounded-xl border text-xs font-bold"
            />
            <select
              value={courierForm.countryCode}
              onChange={(e) => setCourierForm({ ...courierForm, countryCode: e.target.value })}
              className="p-2.5 rounded-xl border text-xs font-bold"
            >
              <option value="EG">مصر (EG)</option>
              <option value="SA">السعودية (SA)</option>
              <option value="AE">الإمارات (AE)</option>
            </select>
            <input
              type="number"
              step="0.5"
              placeholder="رسوم أساسية USD"
              value={courierForm.baseFeeUSD}
              onChange={(e) => setCourierForm({ ...courierForm, baseFeeUSD: e.target.value })}
              className="p-2.5 rounded-xl border text-xs font-bold"
            />
            <input
              type="text"
              placeholder="رابط التتبع مع {AWB}"
              value={courierForm.trackingUrlTemplate}
              onChange={(e) => setCourierForm({ ...courierForm, trackingUrlTemplate: e.target.value })}
              className="p-2.5 rounded-xl border text-xs font-mono"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs"
          >
            حفظ وتفعيل الشركة
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {couriers.map((c) => (
          <div
            key={c.id}
            className="rim-lit-card p-5 rounded-3xl flex items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CountryFlag code={c.countryCode} className="w-5 h-3.5" />
                <h4 className="text-sm font-black text-white">{c.nameAr}</h4>
              </div>
              <p className="text-xs text-slate-300">{c.coverageZones}</p>
              <span className="text-[11px] font-mono text-sky-300 block ltr-num">
                أساسي: ${c.baseFeeUSD} | للكيلو: ${c.ratePerKgUSD} | للـ CBM: ${c.ratePerCbmUSD} • الربط: {c.apiAdapterType}
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                await fetch('/api/couriers', {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
                });
                onReload(role);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                c.isActive
                  ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                  : 'bg-white/10 text-slate-400'
              }`}
            >
              {c.isActive ? 'نشط' : 'متوقف'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

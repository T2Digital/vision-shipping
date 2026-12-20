'use client';

import React, { useEffect, useState } from 'react';
import { Database, Download, Save, SlidersHorizontal, CheckCircle2 } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';

export default function AdminTariffBackupPanel() {
  const { tx } = useTranslation();
  const { toast } = useToast();

  const [tariffs, setTariffs] = useState({
    tariff_cbm_eg: '145',
    tariff_min_lcl_eg: '95',
    tariff_customs_pct_eg: '8',
    tariff_cbm_sa: '130',
    tariff_min_lcl_sa: '85',
    tariff_customs_pct_sa: '5',
    tariff_cbm_ae: '115',
    tariff_min_lcl_ae: '75',
    tariff_customs_pct_ae: '5',
  });
  const [saving, setSaving] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [lastBackupMsg, setLastBackupMsg] = useState('');

  useEffect(() => {
    fetch('/api/tariff')
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.tariffs) {
          setTariffs({
            tariff_cbm_eg: String(data.tariffs.EG.cbmSeaRateUSD),
            tariff_min_lcl_eg: String(data.tariffs.EG.minLclUSD),
            tariff_customs_pct_eg: String(data.tariffs.EG.customsEstPct),
            tariff_cbm_sa: String(data.tariffs.SA.cbmSeaRateUSD),
            tariff_min_lcl_sa: String(data.tariffs.SA.minLclUSD),
            tariff_customs_pct_sa: String(data.tariffs.SA.customsEstPct),
            tariff_cbm_ae: String(data.tariffs.AE.cbmSeaRateUSD),
            tariff_min_lcl_ae: String(data.tariffs.AE.minLclUSD),
            tariff_customs_pct_ae: String(data.tariffs.AE.customsEstPct),
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveTariff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/tariff', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tariffs),
      });
      const data = await res.json();
      if (data.success) {
        toast(tx('تم تحديث أسعار CBM الحية بنجاح', 'Live CBM tariffs updated'), '', 'success');
      } else {
        toast(tx('تعذر حفظ الأسعار', 'Failed to save tariffs'), data.error, 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleBackup = async (mode: 'auto' | 'download') => {
    setBackingUp(true);
    try {
      if (mode === 'download') {
        const res = await fetch('/api/admin/backup?mode=download', { method: 'POST' });
        if (!res.ok) throw new Error('Backup failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `vision-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setLastBackupMsg(tx('تم تحميل نسخة احتياطية JSON بنجاح', 'JSON backup downloaded'));
        toast(tx('تم تحميل النسخة الاحتياطية', 'Backup downloaded'), '', 'success');
      } else {
        const res = await fetch('/api/admin/backup?mode=auto', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          const msg = data.uploadedToR2
            ? tx(`تم رفع النسخة إلى Cloudflare R2 (${data.fileName})`, `Uploaded to Cloudflare R2`)
            : tx(`تم إنشاء اللقطة (${data.fileName}) — فعّل مفاتيح R2 للرفع السحابي`, `Snapshot created — add R2 keys for cloud upload`);
          setLastBackupMsg(msg);
          toast(tx('اكتمل النسخ الاحتياطي', 'Backup complete'), msg, 'success');
        }
      }
    } catch {
      toast(tx('تعذر إنشاء النسخة الاحتياطية', 'Backup failed'), '', 'error');
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Live CBM Tariff Engine */}
      <form
        onSubmit={handleSaveTariff}
        className="lg:col-span-8 rim-lit-card p-5 rounded-3xl text-white space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black text-gold-300">
            <SlidersHorizontal className="w-4 h-4" />
            <span>{tx('جدول أسعار CBM البحرية الحية (مصر • السعودية • الإمارات)', 'Live CBM Sea Freight Tariff Engine')}</span>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 font-black text-xs flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? tx('جاري الحفظ...', 'Saving...') : tx('حفظ التعريفة', 'Save Tariffs')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {[
            { code: 'EG', title: tx('مصر (السخنة/الإسكندرية)', 'Egypt'), cbm: 'tariff_cbm_eg', min: 'tariff_min_lcl_eg', pct: 'tariff_customs_pct_eg' },
            { code: 'SA', title: tx('السعودية (جدة/الدمام)', 'Saudi Arabia'), cbm: 'tariff_cbm_sa', min: 'tariff_min_lcl_sa', pct: 'tariff_customs_pct_sa' },
            { code: 'AE', title: tx('الإمارات (جبل علي)', 'UAE'), cbm: 'tariff_cbm_ae', min: 'tariff_min_lcl_ae', pct: 'tariff_customs_pct_ae' },
          ].map((cor) => (
            <div key={cor.code} className="bg-[#041028]/80 p-3 rounded-2xl border border-sky-400/20 space-y-2">
              <div className="font-black text-sky-200">{cor.title}</div>
              <label className="block">
                <span className="text-[10px] text-slate-400 block mb-0.5">{tx('سعر CBM ($)', 'CBM Rate ($)')}</span>
                <input
                  type="number"
                  value={(tariffs as any)[cor.cbm]}
                  onChange={(e) => setTariffs({ ...tariffs, [cor.cbm]: e.target.value })}
                  className="w-full p-1.5 rounded-lg border text-xs font-mono font-bold ltr-num"
                />
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <label className="block">
                  <span className="text-[10px] text-slate-400 block mb-0.5">{tx('أدنى LCL $', 'Min LCL $')}</span>
                  <input
                    type="number"
                    value={(tariffs as any)[cor.min]}
                    onChange={(e) => setTariffs({ ...tariffs, [cor.min]: e.target.value })}
                    className="w-full p-1.5 rounded-lg border text-xs font-mono font-bold ltr-num"
                  />
                </label>
                <label className="block">
                  <span className="text-[10px] text-slate-400 block mb-0.5">{tx('جمارك %', 'Customs %')}</span>
                  <input
                    type="number"
                    value={(tariffs as any)[cor.pct]}
                    onChange={(e) => setTariffs({ ...tariffs, [cor.pct]: e.target.value })}
                    className="w-full p-1.5 rounded-lg border text-xs font-mono font-bold ltr-num"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </form>

      {/* Automated Cloud R2 Backup Card */}
      <div className="lg:col-span-4 rim-lit-card p-5 rounded-3xl text-white flex flex-col justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-black text-emerald-300">
            <Database className="w-4 h-4" />
            <span>{tx('النسخ الاحتياطي السحابي (R2)', 'Automated DB Backup (R2)')}</span>
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {tx(
              'خذ لقطة كاملة فورية من قاعدة البيانات (المستخدمون، الشحنات، الطلبات، الموردون، الإعدادات) وارفعها إلى Cloudflare R2 أو حمّلها محلياً.',
              'Create a full snapshot of users, shipments, orders, suppliers & settings to Cloudflare R2 or download JSON.'
            )}
          </p>
          {lastBackupMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-[10px] text-emerald-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{lastBackupMsg}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={backingUp}
            onClick={() => handleBackup('auto')}
            className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-navy-950 font-black text-[11px]"
          >
            {backingUp ? '...' : tx('نسخ إلى R2', 'Backup R2')}
          </button>
          <button
            type="button"
            disabled={backingUp}
            onClick={() => handleBackup('download')}
            className="py-2.5 px-3 rounded-xl rim-lit-capsule text-sky-100 hover:border-gold-400 font-bold text-[11px] flex items-center justify-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tx('تحميل JSON', 'Download')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

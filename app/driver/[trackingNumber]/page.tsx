'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, MapPin, Phone, Truck, UserCheck } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

export default function DriverDeliveryPage() {
  const params = useParams<{ trackingNumber: string }>();
  const { toast } = useToast();

  const [shipment, setShipment] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [receiverName, setReceiverName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const code = params?.trackingNumber;
    if (!code) return;
    fetch(`/api/driver/${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success && data.shipment) {
          setShipment(data.shipment);
          if (data.shipment.currentStageIndex === 11) setDone(true);
        } else {
          setErrorMsg(data.error || 'تعذر تحميل بيانات الشحنة');
        }
      })
      .finally(() => setLoading(false));
  }, [params?.trackingNumber]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiverName.trim()) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/driver/${encodeURIComponent(params.trackingNumber)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverName, notes }),
      });
      const data = await res.json();
      if (data.success) {
        setDone(true);
        setShipment(data.shipment);
        toast('تم تأكيد التسليم وإغلاق المرحلة 11 بنجاح ✓', '', 'success');
      } else {
        setErrorMsg(data.error || 'يجب تسجيل الدخول بحساب مندوب أو عمليات لإغلاق التسليم');
      }
    } catch {
      setErrorMsg('خطأ في الاتصال بالخادم');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-sky-200 font-bold text-sm">
        جاري تحميل بيانات التسليم...
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 pb-28 text-white space-y-5">
      <div className="rim-lit-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold-400 to-amber-500 text-navy-950 flex items-center justify-center shrink-0">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] font-black text-gold-300 block">
              بوابة المندوب السريعة (POD)
            </span>
            <h1 className="text-lg font-black font-mono ltr-num">
              {shipment?.trackingNumber || params.trackingNumber}
            </h1>
          </div>
        </div>

        {shipment ? (
          <>
            <div className="bg-[#041028]/80 rounded-2xl p-4 border border-sky-400/20 space-y-2 text-xs">
              <div className="font-black text-white">{shipment.clientName}</div>
              <div className="flex items-center gap-2 text-sky-200 font-mono ltr-num">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <a href={`tel:${shipment.deliveryPhone || shipment.clientPhone}`}>
                  {shipment.deliveryPhone || shipment.clientPhone}
                </a>
              </div>
              <div className="flex items-start gap-2 text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-gold-400 shrink-0 mt-0.5" />
                <span>
                  {shipment.deliveryCity || shipment.destinationPort} —{' '}
                  {shipment.warehouseAddress || 'تسليم بمقر العميل'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 pt-1">
                عدد الطرود: <strong className="text-white ltr-num">{shipment.packagesCount || '-'}</strong> • الوزن:{' '}
                <strong className="text-white ltr-num">{shipment.grossWeightKg || '-'} KG</strong>
              </div>
            </div>

            {done ? (
              <div className="p-5 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-300 mx-auto" />
                <h2 className="text-sm font-black text-white">تم تأكيد التسليم بنجاح (المرحلة 11/11)</h2>
                <Link
                  href={`/track?number=${encodeURIComponent(shipment.trackingNumber)}`}
                  className="inline-block text-xs font-bold text-gold-300 hover:underline pt-1"
                >
                  عرض صفحة التتبع الرسمية
                </Link>
              </div>
            ) : (
              <form onSubmit={handleConfirm} className="space-y-3">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200 text-xs">
                    {errorMsg}
                  </div>
                )}
                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1">
                    اسم المستلم الفعلي *
                  </label>
                  <input
                    type="text"
                    required
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    placeholder="مثال: م. خالد أحمد"
                    className="w-full p-3 rounded-xl border text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-200 block mb-1">
                    ملاحظات التسليم (اختياري)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="تم الاستلام بحالة ممتازة..."
                    className="w-full p-3 rounded-xl border text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-400 to-teal-400 text-navy-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{submitting ? 'جاري التأكيد...' : 'تأكيد التسليم وإغلاق الشحنة ✓'}</span>
                </button>
              </form>
            )}
          </>
        ) : (
          <p className="text-xs text-red-300">{errorMsg || 'الشحنة غير موجودة'}</p>
        )}
      </div>
    </div>
  );
}

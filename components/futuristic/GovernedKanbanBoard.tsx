'use client';

import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { AlertTriangle, Clock, Filter, GripVertical, Layers, Lock, QrCode, ShieldCheck } from 'lucide-react';
import { SHIPPING_STAGES } from '@/lib/stages';
import { computeShipmentSla, evaluateStageGovernance } from '@/lib/governance';
import { useTranslation } from '@/lib/i18n';
import { localizeLogisticsText } from '@/lib/three-cleanup';
import { useToast } from '@/components/ui/ToastProvider';

interface GovernedKanbanBoardProps {
  shipments: any[];
  role: string;
  onRefresh: () => void;
  onOpenStageModal: (shipment: any, targetStageIndex: number) => void;
  onPrintBarcode: (shipment: any) => void;
}

function KanbanShipmentCard({
  shipment,
  onPrintBarcode,
}: {
  shipment: any;
  onPrintBarcode: (s: any) => void;
}) {
  const { tx, lang } = useTranslation();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: shipment.id,
    data: { shipment },
  });

  const sla = computeShipmentSla(shipment);
  const unpaid =
    shipment.paymentStatus !== 'PAID' &&
    Number(shipment.paidAmountUSD || 0) < Number(shipment.totalAmountUSD || 0);

  const style = {
    transform: CSS.Translate.toString(transform),
    zIndex: isDragging ? 60 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-2xl p-3.5 bg-white border transition-shadow select-none space-y-2.5 ${
        isDragging
          ? 'shadow-2xl border-gold-500 ring-2 ring-gold-300 opacity-95 scale-105'
          : 'border-slate-200 hover:border-gold-400 shadow-sm'
      }`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <div
          {...listeners}
          {...attributes}
          className="flex items-center gap-1 cursor-grab active:cursor-grabbing text-navy-950 font-mono font-black text-xs ltr-num"
        >
          <GripVertical className="w-3.5 h-3.5 text-slate-400" />
          <span>{shipment.trackingNumber}</span>
        </div>

        <button
          type="button"
          onClick={() => onPrintBarcode(shipment)}
          title={tx('طباعة باركود الطرد', 'Print Barcode Label')}
          className="p-1 rounded-lg bg-slate-100 hover:bg-navy-950 hover:text-gold-400 text-slate-600 transition"
        >
          <QrCode className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="text-[11px] font-bold text-slate-700 truncate">
        {localizeLogisticsText(shipment.clientName, lang, 'general')}
      </div>
      <div className="text-[10px] text-slate-500 truncate">
        {localizeLogisticsText(shipment.supplierCity, lang, 'general')} ➔{' '}
        {localizeLogisticsText(shipment.destinationPort, lang, 'general')}
      </div>

      <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100 text-[10px]">
        <span
          className={`px-2 py-0.5 rounded-md font-mono font-bold flex items-center gap-1 ltr-num ${
            sla.health === 'BREACHED'
              ? 'bg-red-100 text-red-700 animate-pulse'
              : sla.health === 'WARNING'
              ? 'bg-amber-100 text-amber-800'
              : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          <Clock className="w-2.5 h-2.5" />
          {sla.hoursInCurrentStage}h
        </span>

        {unpaid ? (
          <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-bold flex items-center gap-0.5">
            <Lock className="w-2.5 h-2.5" />
            {tx('حجز مالي', 'Fin. Hold')}
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
            {tx('خالص ✓', 'Paid ✓')}
          </span>
        )}
      </div>
    </div>
  );
}

function KanbanStageColumn({
  stage,
  items,
  lang,
  onPrintBarcode,
}: {
  stage: (typeof SHIPPING_STAGES)[number];
  items: any[];
  lang: string;
  onPrintBarcode: (s: any) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `stage-${stage.index}`,
    data: { stageIndex: stage.index },
  });

  return (
    <div
      ref={setNodeRef}
      className={`w-64 shrink-0 rounded-3xl p-3.5 border-2 transition-colors flex flex-col justify-between min-h-[370px] ${
        isOver
          ? 'bg-gold-50/80 border-gold-500 shadow-lg'
          : 'bg-slate-200/55 border-slate-200/90'
      }`}
    >
      <div className="space-y-3">
        {/* Column Header */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-navy-950 text-gold-400 font-mono text-[11px] font-black flex items-center justify-center shrink-0 ltr-num">
              {stage.index}
            </span>
            <h4 className="text-xs font-black text-navy-950 truncate">
              {lang === 'ar' ? stage.titleAr : stage.titleEn}
            </h4>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-white text-navy-950 font-mono text-[10px] font-black border ltr-num">
            {items.length}
          </span>
        </div>

        {/* Cards Stack */}
        <div className="space-y-2.5">
          {items.map((s) => (
            <KanbanShipmentCard key={s.id} shipment={s} onPrintBarcode={onPrintBarcode} />
          ))}
        </div>
      </div>

      <div className="pt-3 text-[10px] text-slate-400 font-mono text-center ltr-num">
        SLA TARGET: {stage.slaHours}H
      </div>
    </div>
  );
}

export default function GovernedKanbanBoard({
  shipments,
  role,
  onRefresh,
  onOpenStageModal,
  onPrintBarcode,
}: GovernedKanbanBoardProps) {
  const { tx, lang } = useTranslation();
  const { toast } = useToast();
  const [columnMode, setColumnMode] = useState<'ACTIVE_FLOW' | 'ALL_11'>('ACTIVE_FLOW');
  const [blockedAlert, setBlockedAlert] = useState<{
    shipment: any;
    targetStage: number;
    reasons: string[];
  } | null>(null);

  // Compute active stages + their immediate (+1) drop target so operators see live shipments immediately
  const activeStageSet = new Set<number>();
  shipments.forEach((s) => {
    const idx = Number(s.currentStageIndex || 1);
    activeStageSet.add(idx);
    if (idx < 11) activeStageSet.add(idx + 1);
  });

  const visibleStages =
    columnMode === 'ACTIVE_FLOW' && activeStageSet.size > 0
      ? SHIPPING_STAGES.filter((st) => activeStageSet.has(st.index))
      : SHIPPING_STAGES;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 140, tolerance: 6 } })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const shipment = active.data.current?.shipment;
    const targetStageIndex = over.data.current?.stageIndex;
    if (!shipment || !targetStageIndex || shipment.currentStageIndex === targetStageIndex) return;

    // Run Client-Side Pre-Flight Governance Check immediately!
    const gov = evaluateStageGovernance(
      shipment,
      targetStageIndex,
      { scanVerified: true },
      role
    );

    if (!gov.allowed) {
      setBlockedAlert({
        shipment,
        targetStage: targetStageIndex,
        reasons: lang === 'ar' ? gov.blockersAr : gov.blockersEn,
      });
      toast(
        tx('⛔ أوقف محرك الحوكمة هذا الانتقال', '⛔ Governance Gate Intercepted Drop'),
        (lang === 'ar' ? gov.blockersAr[0] : gov.blockersEn[0]) || '',
        'error'
      );
      return;
    }

    // Governance Passed -> Persist Stage Transition Live!
    try {
      const res = await fetch(`/api/shipments/${shipment.id}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageIndex: targetStageIndex,
          scanVerified: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast(
          tx('✅ تم تحريك الشحنة واعتماد الحوكمة!', '✅ Shipment Advanced & Audited!'),
          `${shipment.trackingNumber} ➔ Stage ${targetStageIndex}/11`,
          'success'
        );
        onRefresh();
      } else {
        toast(tx('تعذر التمرير', 'Transition Blocked'), data.error, 'error');
      }
    } catch {
      toast(tx('خطأ في الاتصال', 'Network Error'), '', 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Governance Rules Legend Strip + Active Stage Focus Switcher */}
      <div className="bg-navy-950 text-white px-5 py-3.5 rounded-2xl border border-gold-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 font-black text-gold-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>
              {tx(
                'لوحة العمليات المرئية بالسحب واللمس (11-Stage Governed Kanban)',
                'Touch Drag-and-Drop 11-Stage Governed Kanban Pipeline'
              )}
            </span>
          </div>
          <p className="text-[11px] text-slate-300">
            {tx(
              'اسحب الشحنة للمرحلة التالية (+1)؛ يمنع النظام تلقائياً القفز العشوائي أو التسليم بدون مخالصة مالية.',
              'Drag cards +1 stage forward; skipping stages or releasing unpaid cargo is automatically intercepted.'
            )}
          </p>
        </div>

        <div className="flex items-center gap-1 bg-navy-900 p-1 rounded-xl border border-navy-800 shrink-0">
          <button
            type="button"
            onClick={() => setColumnMode('ACTIVE_FLOW')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition flex items-center gap-1.5 ${
              columnMode === 'ACTIVE_FLOW'
                ? 'bg-gold-500 text-navy-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{tx('المراحل النشطة والتالية (+1)', 'Active & Next (+1) Stages')}</span>
          </button>
          <button
            type="button"
            onClick={() => setColumnMode('ALL_11')}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition flex items-center gap-1.5 ${
              columnMode === 'ALL_11'
                ? 'bg-emerald-400 text-navy-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{tx('كل الـ 11 مرحلة', 'All 11 Columns')}</span>
          </button>
        </div>
      </div>

      {/*Governance Intercept Alert Banner with Direct Resolution CTA */}
      {blockedAlert && (
        <div className="bg-red-50 border-2 border-red-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-950">
          <div className="space-y-1">
            <div className="font-black flex items-center gap-1.5 text-red-700">
              <AlertTriangle className="w-4 h-4" />
              <span>
                {tx(
                  `تم إيقاف نقل الشحنة (${blockedAlert.shipment.trackingNumber}) إلى المرحلة ${blockedAlert.targetStage}:`,
                  `Governance Hold on ${blockedAlert.shipment.trackingNumber} ➔ Stage ${blockedAlert.targetStage}:`
                )}
              </span>
            </div>
            <ul className="list-disc list-inside font-bold space-y-0.5">
              {blockedAlert.reasons.map((r, idx) => (
                <li key={idx}>{r}</li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onOpenStageModal(blockedAlert.shipment, blockedAlert.targetStage);
                setBlockedAlert(null);
              }}
              className="py-2 px-4 rounded-xl bg-navy-950 text-gold-400 font-black"
            >
              {tx('استكمال البيانات / تفويض المدير', 'Complete Gate Data / Override')}
            </button>
            <button
              type="button"
              onClick={() => setBlockedAlert(null)}
              className="py-2 px-3 rounded-xl bg-white border font-bold text-slate-600"
            >
              {tx('إغلاق', 'Dismiss')}
            </button>
          </div>
        </div>
      )}

      {/* Horizontal Touch-Scrollable 11-Stage Kanban Columns */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex items-stretch gap-3.5 overflow-x-auto pb-4 pt-1">
          {visibleStages.map((stage) => {
            const colItems = shipments.filter(
              (s) => (s.currentStageIndex || 1) === stage.index
            );
            return (
              <KanbanStageColumn
                key={stage.index}
                stage={stage}
                items={colItems}
                lang={lang}
                onPrintBarcode={onPrintBarcode}
              />
            );
          })}
        </div>
      </DndContext>
    </div>
  );
}

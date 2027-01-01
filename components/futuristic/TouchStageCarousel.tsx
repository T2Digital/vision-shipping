'use client';

import React, { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'framer-motion';
import { Drawer } from 'vaul';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Hand,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SHIPPING_STAGES } from '@/lib/stages';
import { useTranslation } from '@/lib/i18n';
import { localizeLogisticsText } from '@/lib/three-cleanup';

interface TouchStageCarouselProps {
  shipment: any;
  focusedStageIndex: number;
  onFocusStage: (idx: number) => void;
}

export default function TouchStageCarousel({
  shipment,
  focusedStageIndex,
  onFocusStage,
}: TouchStageCarouselProps) {
  const { tx, lang, isRTL } = useTranslation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [emblaRef, emblaApi] = useEmblaCarousel({
    direction: isRTL ? 'rtl' : 'ltr',
    align: 'center',
    containScroll: false,
    startIndex: Math.max(0, (focusedStageIndex || 1) - 1),
    dragFree: false,
  });

  // Sync Embla slide selection -> MapLibre 3D flyTo!
  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    const snap = emblaApi.selectedScrollSnap();
    const nextStage = snap + 1;
    if (nextStage >= 1 && nextStage <= 11) {
      onFocusStage(nextStage);
    }
  }, [emblaApi, onFocusStage]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
    };
  }, [emblaApi, onSelect]);

  // When external click (e.g. clicking a marker on the 3D globe) changes focusedStageIndex, scroll Embla smoothly!
  useEffect(() => {
    if (!emblaApi) return;
    const targetSnap = Math.max(0, Math.min(10, focusedStageIndex - 1));
    if (emblaApi.selectedScrollSnap() !== targetSnap) {
      emblaApi.scrollTo(targetSnap);
    }
  }, [emblaApi, focusedStageIndex]);

  const currentLiveStage = shipment?.currentStageIndex || 1;
  const mergedStages = SHIPPING_STAGES.map((def) => {
    const dbRow = shipment?.stages?.find((r: any) => r.stageIndex === def.index);
    const rawLoc = dbRow?.location || (lang === 'ar' ? def.defaultLocationAr : def.defaultLocationEn);
    const rawNotes = dbRow?.notes || null;
    return {
      ...def,
      isCompleted: dbRow ? dbRow.isCompleted : def.index < currentLiveStage,
      isCurrent: dbRow ? dbRow.isCurrent : def.index === currentLiveStage,
      completedAt: dbRow?.completedAt || null,
      notes: rawNotes ? localizeLogisticsText(rawNotes, lang, 'general') : null,
      location: localizeLogisticsText(rawLoc, lang, 'general'),
    };
  });

  const activeStageData =
    mergedStages.find((s) => s.index === focusedStageIndex) || mergedStages[0];

  return (
    <div className="aurora-hero-bg text-white rounded-3xl p-5 sm:p-7 border-2 border-sky-400/40 shadow-[0_24px_60px_rgba(7,34,88,0.5)] space-y-5 overflow-hidden">
      {/* Header + Touch Gesture Hint + Prev/Next Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black text-gold-400">
            <Hand className="w-3.5 h-3.5 animate-pulse" />
            <span>
              {tx(
                'شريط المراحل التفاعلي باللمس (3D Touch Milestone Deck)',
                'Touch-Interactive 11-Stage Deck (Swipe Left / Right)'
              )}
            </span>
          </div>
          <h3 className="text-lg sm:text-xl font-black mt-0.5">
            {tx(
              `استعراض المرحلة ${focusedStageIndex} من 11 — الفعلي حالياً (${currentLiveStage}/11)`,
              `Inspecting Stage ${focusedStageIndex} of 11 — Live Status (${currentLiveStage}/11)`
            )}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onFocusStage(currentLiveStage)}
            className="px-3 py-1.5 rounded-xl bg-gold-500/15 hover:bg-gold-500/25 border border-gold-400/40 text-gold-300 text-xs font-black transition"
          >
            {tx('العودة للمرحلة الحية الآن', 'Jump to Live Stage')}
          </button>

          <div className="flex items-center gap-1" dir="ltr">
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              aria-label="Previous Stage"
              className="p-2 rounded-xl bg-navy-900 hover:bg-navy-800 border border-navy-700 text-slate-200 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              aria-label="Next Stage"
              className="p-2 rounded-xl bg-navy-900 hover:bg-navy-800 border border-navy-700 text-slate-200 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Touch Progress Scrubber Bar (1 .. 11) */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {mergedStages.map((st) => {
          const isFocused = st.index === focusedStageIndex;
          return (
            <button
              key={st.index}
              type="button"
              onClick={() => onFocusStage(st.index)}
              className={`h-8 min-w-[34px] px-2.5 rounded-xl font-mono text-xs font-black transition-all flex items-center justify-center gap-1 shrink-0 ${
                isFocused
                  ? 'bg-gradient-to-r from-gold-400 to-amber-500 text-navy-950 scale-110 shadow-gold-glow'
                  : st.isCurrent
                  ? 'bg-amber-500/25 border border-gold-400 text-gold-300'
                  : st.isCompleted
                  ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300'
                  : 'bg-navy-900/90 border border-navy-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              <span className="ltr-num">{st.index}</span>
            </button>
          );
        })}
      </div>

      {/* Embla Touch-Swipeable 3D Cards Viewport */}
      <div className="overflow-hidden cursor-grab active:cursor-grabbing -mx-2 px-2 py-2" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {mergedStages.map((st) => {
            const isFocused = st.index === focusedStageIndex;
            const title =
              lang === 'en' ? st.titleEn : lang === 'zh' ? st.titleZh : st.titleAr;
            const desc = lang === 'ar' ? st.descriptionAr : st.descriptionEn;

            return (
              <div
                key={st.index}
                className="flex-[0_0_86%] sm:flex-[0_0_54%] lg:flex-[0_0_42%] min-w-0 px-2"
                onClick={() => onFocusStage(st.index)}
              >
                <motion.div
                  animate={{
                    scale: isFocused ? 1 : 0.93,
                    opacity: isFocused ? 1 : 0.58,
                    y: isFocused ? -4 : 4,
                  }}
                  transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                  className={`relative h-full rounded-3xl p-5 border-2 transition-colors flex flex-col justify-between space-y-4 ${
                    isFocused
                      ? 'bg-gradient-to-br from-[#13469E] via-[#0C3377] to-[#082254] border-gold-400 shadow-gold-glow'
                      : st.isCompleted
                      ? 'bg-navy-900/85 border-emerald-400/40'
                      : 'bg-navy-900/55 border-sky-400/25'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-mono font-black flex items-center gap-1.5 ${
                          st.isCurrent
                            ? 'bg-gold-500 text-navy-950'
                            : st.isCompleted
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-navy-800 text-slate-400'
                        }`}
                      >
                        {st.isCompleted ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : st.isCurrent ? (
                          <Sparkles className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        <span className="ltr-num">STAGE {st.index}/11</span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        {st.dcsaCode && (
                          <span className="text-[9.5px] font-mono font-black px-2 py-0.5 rounded-md bg-sky-500/15 border border-sky-400/35 text-sky-200 ltr-num">
                            DCSA:{st.dcsaCode}
                          </span>
                        )}
                        <span
                          className={`text-[9.5px] font-mono font-black px-2 py-0.5 rounded-md ltr-num ${
                            st.isCompleted
                              ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                              : st.isCurrent
                              ? 'bg-amber-500/20 border border-gold-400/45 text-gold-300'
                              : 'bg-slate-800/80 border border-slate-600/40 text-slate-400'
                          }`}
                        >
                          {st.isCompleted ? 'ACT' : st.isCurrent ? 'EST' : 'PLN'}
                        </span>
                      </div>

                      {st.isCurrent && (
                        <span className="text-[10px] font-black text-gold-300 bg-gold-500/15 border border-gold-400/30 px-2.5 py-0.5 rounded-full animate-pulse">
                          {tx('المرحلة الحية الآن', 'LIVE NOW')}
                        </span>
                      )}
                    </div>

                    <h4 className="text-base sm:text-lg font-black text-white leading-snug">
                      {title}
                    </h4>

                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{desc}</p>
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="flex items-center gap-1 text-gold-300 font-bold truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{st.location}</span>
                      </span>
                      {st.completedAt && (
                        <span className="font-mono text-[10px] text-slate-400 shrink-0 ltr-num">
                          {new Date(st.completedAt).toLocaleDateString(
                            lang === 'ar' ? 'ar-EG' : 'en-US'
                          )}
                        </span>
                      )}
                    </div>

                    {st.notes && (
                      <div className="p-2 rounded-xl bg-navy-950/90 border border-gold-500/25 text-gold-200 text-[11px] truncate">
                        {st.notes}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFocusStage(st.index);
                        setDrawerOpen(true);
                      }}
                      className="w-full py-2 rounded-xl bg-white/10 hover:bg-gold-500 hover:text-navy-950 text-white font-black text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {tx('فتح بطاقة التوثيق والمرفقات باللمس', 'Inspect Milestone Proof & Docs')}
                      </span>
                    </button>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Vaul Native Physics Touch Bottom Sheet for Deep Stage Proof & Attachments */}
      <Drawer.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 bg-navy-950/80 backdrop-blur-sm z-[95]" />
          <Drawer.Content className="fixed bottom-0 left-0 right-0 z-[100] bg-white text-slate-900 rounded-t-[32px] max-h-[85vh] flex flex-col outline-none shadow-2xl border-t-2 border-gold-400">
            <div className="p-5 sm:p-7 overflow-y-auto max-w-2xl w-full mx-auto space-y-5">
              {/* Vaul Drag Handle Pill */}
              <div className="w-14 h-1.5 rounded-full bg-slate-300 mx-auto mb-2" />

              <div className="flex items-start justify-between gap-3 border-b pb-4">
                <div>
                  <span className="text-xs font-mono font-black text-gold-600 uppercase ltr-num">
                    {shipment?.trackingNumber} • STAGE {activeStageData.index} / 11
                  </span>
                  <Drawer.Title className="text-xl font-black text-navy-950 mt-0.5">
                    {lang === 'ar' ? activeStageData.titleAr : activeStageData.titleEn}
                  </Drawer.Title>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-black ${
                    activeStageData.isCompleted
                      ? 'bg-emerald-100 text-emerald-800'
                      : activeStageData.isCurrent
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {activeStageData.isCompleted
                    ? tx('موثقة ومكتملة ✓', 'Verified & Completed ✓')
                    : activeStageData.isCurrent
                    ? tx('قيد التنفيذ حالياً', 'Active Milestone')
                    : tx('مرحلة قادمة', 'Upcoming')}
                </span>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ar' ? activeStageData.descriptionAr : activeStageData.descriptionEn}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border">
                  <span className="text-slate-400 block mb-1">{tx('نقطة الرصد الجغرافية', 'Location Hub')}</span>
                  <strong className="text-navy-950 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-gold-600" />
                    {activeStageData.location}
                  </strong>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border">
                  <span className="text-slate-400 block mb-1">{tx('ختم التوقيت الرقابي', 'Timestamp')}</span>
                  <strong className="text-navy-950 flex items-center gap-1.5 ltr-num">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    {activeStageData.completedAt
                      ? new Date(activeStageData.completedAt).toLocaleString(
                          lang === 'ar' ? 'ar-EG' : 'en-US'
                        )
                      : tx('بانتظار الوصول للمرحلة', 'Pending arrival')}
                  </strong>
                </div>
              </div>

              {activeStageData.notes && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                  <div className="font-black flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-gold-600" />
                    <span>{tx('تقرير غرفة العمليات والمسح الميداني:', 'Operations & Scan Log:')}</span>
                  </div>
                  <p className="leading-relaxed">{activeStageData.notes}</p>
                </div>
              )}

              {shipment?.documents?.length > 0 && (
                <div className="space-y-2">
                  <h5 className="text-xs font-black text-navy-950 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-gold-500" />
                    <span>{tx('المستندات وصور الفحص المرفقة بالشحنة', 'Verified Shipment Documents & Photos')}</span>
                  </h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {shipment.documents.map((d: any) => (
                      <a
                        key={d.id}
                        href={d.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-xl bg-slate-50 hover:bg-gold-50 border text-xs font-bold text-navy-950 flex items-center justify-between transition"
                      >
                        <span className="truncate">{localizeLogisticsText(d.title, lang, 'general')}</span>
                        <span className="text-[10px] font-mono text-gold-600 shrink-0 ltr-num">OPEN ↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-full py-3.5 rounded-2xl bg-navy-950 text-gold-400 font-black text-xs shadow-lg"
              >
                {tx('إغلاق نافذة التوثيق', 'Close Milestone Sheet')}
              </button>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}

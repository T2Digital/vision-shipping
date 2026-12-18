'use client';

import React, { useEffect } from 'react';
import { Command } from 'cmdk';
import {
  BarChart3,
  Boxes,
  Calculator,
  CreditCard,
  Download,
  QrCode,
  ScanLine,
  Search,
  ShieldCheck,
  Ship,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shipments: any[];
  quotes: any[];
  onNavigateModule: (mod: any) => void;
  onExportCSV: () => void;
  onSelectShipmentForScan?: (trackingNumber: string) => void;
}

export default function CommandPalette({
  open,
  onOpenChange,
  shipments,
  quotes,
  onNavigateModule,
  onExportCSV,
}: CommandPaletteProps) {
  const { tx } = useTranslation();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [open, onOpenChange]);

  if (!open) return null;

  const run = (fn: () => void) => {
    fn();
    onOpenChange(false);
  };

  return (
    <div
      onClick={() => onOpenChange(false)}
      className="fixed inset-0 !mt-0 z-[120] bg-navy-950/80 backdrop-blur-md flex items-start justify-center pt-16 sm:pt-24 px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-3xl rim-lit-capsule text-white border-2 border-sky-300/50 shadow-2xl overflow-hidden"
      >
        <Command className="w-full">
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-navy-800">
            <Search className="w-4 h-4 text-gold-400 shrink-0" />
            <Command.Input
              autoFocus
              placeholder={tx(
                'اكتب أمراً سريعاً، رقم شحنة (VS-2026-1001)، أو اسم قسم...',
                'Type a command, tracking ID (VS-2026-1001), or ERP module...'
              )}
              className="w-full bg-transparent text-xs sm:text-sm font-bold text-white placeholder:text-slate-400 outline-none"
            />
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="p-1 rounded-lg bg-navy-900 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-3 space-y-2 text-xs">
            <Command.Empty className="py-8 text-center text-slate-400 font-bold">
              {tx('لا توجد نتائج مطابقة', 'No matching commands or shipments')}
            </Command.Empty>

            <Command.Group
              heading={tx('أوامر التشغيل السريعة', 'Quick Operational Commands')}
              className="text-[10px] font-black text-gold-400 uppercase tracking-wider px-2 space-y-1"
            >
              <Command.Item
                onSelect={() => run(() => onNavigateModule('scanner_hud'))}
                className="flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950 aria-selected:bg-gold-500 aria-selected:text-navy-950 cursor-pointer transition"
              >
                <ScanLine className="w-4 h-4" />
                <span>{tx('فتح غرفة مسح الباركود والـ QR الميدانية', 'Open Live Barcode & QR Scanner HUD')}</span>
              </Command.Item>

              <Command.Item
                onSelect={() => run(() => onNavigateModule('shipments'))}
                className="flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950 aria-selected:bg-gold-500 aria-selected:text-navy-950 cursor-pointer transition"
              >
                <Ship className="w-4 h-4" />
                <span>{tx('لوحة Kanban للمراحل الـ 11 والشحنات', 'Open 11-Stage Governed Kanban Pipeline')}</span>
              </Command.Item>

              <Command.Item
                onSelect={() => run(() => onNavigateModule('whatsapp_settings'))}
                className="flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950 aria-selected:bg-gold-500 aria-selected:text-navy-950 cursor-pointer transition"
              >
                <QrCode className="w-4 h-4" />
                <span>{tx('إقران واتساب الشركة وبوابة Paymob', 'WhatsApp QR Pairing & Paymob Control')}</span>
              </Command.Item>

              <Command.Item
                onSelect={() => run(onExportCSV)}
                className="flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold text-white hover:bg-gold-500 hover:text-navy-950 aria-selected:bg-gold-500 aria-selected:text-navy-950 cursor-pointer transition"
              >
                <Download className="w-4 h-4" />
                <span>{tx('تصدير تقرير الشحنات الشامل CSV', 'Export Master Shipments CSV Report')}</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading={tx('أقسام نظام الـ ERP', 'ERP Modules')}
              className="text-[10px] font-black text-sky-400 uppercase tracking-wider px-2 pt-2 space-y-1"
            >
              {[
                { id: 'overview', label: tx('مركز المؤشرات والتحليلات BI', 'Executive BI Analytics'), icon: BarChart3 },
                { id: 'quotes', label: tx('مكتب التسعير وعروض الأسعار', 'Pricing & Quotations Desk'), icon: Calculator },
                { id: 'containers', label: tx('الحاويات الأم المجمعة LCL', 'Master LCL Containers'), icon: Boxes },
                { id: 'market', label: tx('متجر الموردين والمخزون الإقليمي', 'Factory Marketplace ERP'), icon: ShoppingBag },
                { id: 'couriers', label: tx('شركات الشحن الداخلي', 'Domestic Couriers Hub'), icon: Truck },
                { id: 'finance', label: tx('الإدارة المالية واعتماد الإيصالات', 'Finance & Receipt Approvals'), icon: CreditCard },
                { id: 'staff_audit', label: tx('الموظفون وسجل الرقابة', 'Staff RBAC & Audit Trail'), icon: ShieldCheck },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <Command.Item
                    key={m.id}
                    onSelect={() => run(() => onNavigateModule(m.id))}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold text-slate-200 hover:bg-navy-800 aria-selected:bg-navy-800 cursor-pointer transition"
                  >
                    <Icon className="w-4 h-4 text-gold-400" />
                    <span>{m.label}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            {shipments.length > 0 && (
              <Command.Group
                heading={tx('الشحنات النشطة', 'Active Shipments')}
                className="text-[10px] font-black text-emerald-400 uppercase tracking-wider px-2 pt-2 space-y-1"
              >
                {shipments.slice(0, 8).map((s) => (
                  <Command.Item
                    key={s.id}
                    value={`${s.trackingNumber} ${s.clientName} ${s.containerNumber || ''}`}
                    onSelect={() =>
                      run(() => {
                        window.open(`/track?number=${s.trackingNumber}`, '_blank');
                      })
                    }
                    className="flex items-center justify-between p-2.5 rounded-xl text-xs font-bold text-slate-200 hover:bg-navy-800 aria-selected:bg-navy-800 cursor-pointer"
                  >
                    <span>
                      <strong className="font-mono text-gold-400 ltr-num">{s.trackingNumber}</strong> — {s.clientName}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 ltr-num">
                      Stage {s.currentStageIndex}/11 ({quotes.length >= 0 ? s.destinationCountry || 'EG' : 'EG'})
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}

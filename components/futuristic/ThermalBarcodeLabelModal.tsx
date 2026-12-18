'use client';

import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, QrCode, ShieldCheck, X } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

interface ThermalBarcodeLabelModalProps {
  open: boolean;
  onClose: () => void;
  code: string;
  secondaryMark?: string;
  consigneeName: string;
  originText?: string;
  destinationText: string;
  cargoSummary?: string;
  weightText?: string;
  cbmText?: string;
}

export default function ThermalBarcodeLabelModal({
  open,
  onClose,
  code,
  secondaryMark,
  consigneeName,
  originText = 'YIWU / NINGBO, CHINA',
  destinationText,
  cargoSummary = 'CONSOLIDATED COMMERCIAL CARGO',
  weightText = '-',
  cbmText = '-',
}: ThermalBarcodeLabelModalProps) {
  const { tx } = useTranslation();
  const barcodeSvgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!open || !barcodeSvgRef.current || !code) return;
    try {
      JsBarcode(barcodeSvgRef.current, code, {
        format: 'CODE128',
        lineColor: '#040B16',
        width: 2.1,
        height: 58,
        displayValue: true,
        font: 'JetBrains Mono, monospace',
        fontOptions: 'bold',
        fontSize: 14,
        margin: 6,
      });
    } catch {}
  }, [open, code]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const qrPayload = JSON.stringify({
    v: 'VISION-4.0',
    code,
    mark: secondaryMark || code,
    dest: destinationText,
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 !mt-0 z-[100] bg-navy-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="thermal-paper-modal bg-white text-navy-950 rounded-3xl max-w-lg w-full p-5 sm:p-7 shadow-2xl border-2 border-gold-400 space-y-5"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-black text-navy-950">
            <QrCode className="w-4 h-4 text-gold-600 shrink-0" />
            <span>
              {tx('ملصق الشحن الحراري الموحد ', 'Industrial ')}{' '}
              <bdi dir="ltr" className="ltr-num font-mono">
                {`4×6"\u200E`}
              </bdi>{' '}
              {tx('(Code128 + QR)', 'Thermal Label (Code128 + QR)')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Printable 4x6 Thermal Label Frame */}
        <div
          dir="ltr"
          className="border-[3px] border-navy-950 rounded-2xl p-4 sm:p-5 bg-white text-black space-y-3 font-sans"
        >
          {/* Top Carrier Banner */}
          <div className="flex items-center justify-between border-b-2 border-navy-950 pb-3">
            <div>
              <div className="bg-navy-950 text-gold-400 px-3 py-1 rounded-lg font-black text-sm tracking-widest inline-block">
                VISION SHIPPING & TRADE
              </div>
              <div className="text-[10px] font-mono font-bold text-slate-600 mt-1">
                CHINA ➔ MENA EXPRESS MARITIME CORRIDOR
              </div>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-mono font-bold uppercase text-slate-500 block">
                SMART SCAN QR
              </span>
              <div className="p-1.5 border-2 border-navy-950 rounded-xl inline-block bg-white mt-0.5">
                <QRCodeSVG value={qrPayload} size={74} level="M" fgColor="#040B16" />
              </div>
            </div>
          </div>

          {/* Route & Consignee */}
          <div className="grid grid-cols-2 gap-3 text-xs border-b-2 border-dashed border-slate-300 pb-3">
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <span className="text-[9px] font-mono font-bold text-slate-500 block">ORIGIN HUB</span>
              <strong className="font-black text-navy-950 block truncate">{originText}</strong>
            </div>
            <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-300">
              <span className="text-[9px] font-mono font-bold text-amber-800 block">DESTINATION</span>
              <strong className="font-black text-navy-950 block truncate">{destinationText}</strong>
            </div>
          </div>

          <div className="flex items-center justify-between bg-slate-100 px-3 py-2 rounded-xl border border-slate-300 text-xs">
            <div>
              <span className="text-[9px] font-mono text-slate-500 block">CONSIGNEE / IMPORTER</span>
              <strong className="font-black text-sm text-navy-950">{consigneeName}</strong>
            </div>
            {secondaryMark && (
              <div className="text-right">
                <span className="text-[9px] font-mono text-slate-500 block">CARTON MARK</span>
                <strong className="font-mono font-black text-sm text-navy-950">{secondaryMark}</strong>
              </div>
            )}
          </div>

          {/* 1D Linear Laser Barcode (CODE128) */}
          <div className="py-2 flex flex-col items-center justify-center bg-white border-y-2 border-navy-950">
            <svg ref={barcodeSvgRef} className="max-w-full h-auto" />
          </div>

          {/* Bottom Telemetry & Chinese Factory Notice */}
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-slate-700">
            <span className="font-sans truncate max-w-[62%]">
              <span className="font-mono">CARGO:</span> {cargoSummary}
            </span>
            <span className="font-mono shrink-0 ltr-num">
              WT: {weightText} | VOL: {cbmText}
            </span>
          </div>

          <div className="text-[10px] font-bold text-center bg-navy-950 text-gold-400 py-1.5 px-2 rounded-lg">
            ⚠️ 供应商注意：请打印此条码唛头并贴于每个外箱侧面 (SCAN AT YIWU/GZ HUB)
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
            <ShieldCheck className="w-4 h-4" />
            {tx('متوافق مع مسدسات الليزر وكاميرا لوحة الإدارة', 'Laser Gun & Admin Camera Compatible')}
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="py-2.5 px-6 rounded-xl bg-navy-950 hover:bg-navy-900 text-gold-400 font-black text-xs flex items-center gap-2 shadow-lg transition"
          >
            <Printer className="w-4 h-4" />
            <span>{tx('طباعة الملصق PDF', 'Print Thermal Label')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

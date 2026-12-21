'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, Camera, ScanBarcode } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

interface TrackingBarcodeScannerProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (trackingNumber: string) => void;
}

export default function TrackingBarcodeScanner({
  isOpen,
  onClose,
  onDetected,
}: TrackingBarcodeScannerProps) {
  const { tx } = useTranslation();
  const [errorMsg, setErrorMsg] = useState('');
  const scannerRef = useRef<any>(null);
  const regionId = 'vision-qr-reader-modal';

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setErrorMsg('');

    const start = async () => {
      try {
        const mod: any = await import('html5-qrcode');
        const Html5Qrcode = mod.Html5Qrcode;
        if (!active || !Html5Qrcode) return;

        const scanner = new Html5Qrcode(regionId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 180 } },
          (decodedText: string) => {
            if (!active) return;
            const cleaned = decodedText.trim();
            // Extract tracking number if QR contains a URL
            const match = cleaned.match(/VS-\d{4}-\d+/i);
            const result = match ? match[0].toUpperCase() : cleaned;
            scanner.stop().catch(() => {});
            onDetected(result);
            onClose();
          },
          () => {}
        );
      } catch {
        if (active) {
          setErrorMsg(
            tx(
              'تعذر تشغيل الكاميرا — تأكد من السماح بصلاحية الكاميرا أو أدخل رقم الشحنة يدوياً.',
              'Camera unavailable — please grant camera permission or enter tracking number manually.'
            )
          );
        }
      }
    };

    start();

    return () => {
      active = false;
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-[#020817]/85 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl rim-lit-capsule bg-[#051430] border border-sky-400/40 p-5 space-y-4 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-gold-400/15 border border-gold-400/40 flex items-center justify-center text-gold-300">
              <ScanBarcode className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-black">
                {tx('مسح باركود / QR الشحنة', 'Scan Shipment Barcode / QR')}
              </h3>
              <p className="text-[10px] text-sky-200/80">
                {tx('وجّه الكاميرا نحو ملصق الكرتون أو البوليصة', 'Point camera at carton label or B/L')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden bg-black/70 border border-sky-400/30 min-h-[240px] flex items-center justify-center relative">
          <div id={regionId} className="w-full" />
          {!errorMsg && (
            <div className="pointer-events-none absolute top-2 start-2 px-2.5 py-0.5 rounded-full bg-black/60 text-[10px] font-bold text-emerald-300 flex items-center gap-1">
              <Camera className="w-3 h-3" />
              <span>{tx('جاري البحث عن الرمز...', 'Scanning...')}</span>
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="text-xs text-amber-300 text-center leading-relaxed bg-amber-500/10 border border-amber-400/30 rounded-xl p-3">
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}

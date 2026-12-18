'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Lock,
  Printer,
  QrCode,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import { SHIPPING_STAGES } from '@/lib/stages';
import { evaluateStageGovernance } from '@/lib/governance';
import { useTranslation } from '@/lib/i18n';
import { useToast } from '@/components/ui/ToastProvider';
import ThermalBarcodeLabelModal from './ThermalBarcodeLabelModal';

interface WarehouseScannerHUDProps {
  role: string;
  onShipmentUpdated: () => void;
}

function playScannerTone(kind: 'SUCCESS' | 'BLOCKED') {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'SUCCESS') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1320, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.start();
      osc.stop(ctx.currentTime + 0.23);
      navigator.vibrate?.(60);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
      osc.start();
      osc.stop(ctx.currentTime + 0.33);
      navigator.vibrate?.([90, 50, 90]);
    }
  } catch {}
}

export default function WarehouseScannerHUD({
  role,
  onShipmentUpdated,
}: WarehouseScannerHUDProps) {
  const { tx, lang } = useTranslation();
  const { toast } = useToast();

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any>(null);

  // Governance Execution Form for Scanned Shipment
  const [targetStage, setTargetStage] = useState<number>(3);
  const [containerNo, setContainerNo] = useState('');
  const [vesselName, setVesselName] = useState('');
  const [blNo, setBlNo] = useState('');
  const [acidNo, setAcidNo] = useState('');
  const [locationText, setLocationText] = useState('');
  const [scanNotes, setScanNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [adminOverride, setAdminOverride] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [advancing, setAdvancing] = useState(false);
  const [showLabelModal, setShowLabelModal] = useState(false);

  const html5QrRef = useRef<any>(null);
  const wedgeBufferRef = useRef<{ chars: string; lastTime: number }>({ chars: '', lastTime: 0 });

  const executeCodeLookup = async (rawCode: string, source: string = 'CAMERA_QR') => {
    if (!rawCode.trim()) return;
    setScanning(true);
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: rawCode.trim(), source }),
      });
      const data = await res.json();
      if (data.success) {
        playScannerTone('SUCCESS');
        setScanResult(data);
        if (data.entityType === 'SHIPMENT' && data.shipment) {
          const s = data.shipment;
          const nextIdx = Math.min(11, (s.currentStageIndex || 1) + 1);
          setTargetStage(nextIdx);
          setContainerNo(s.containerNumber || '');
          setVesselName(s.vesselName || '');
          setBlNo(s.billOfLading || '');
          setAcidNo(s.acidNumber || '');
          const stDef = SHIPPING_STAGES.find((d) => d.index === nextIdx);
          setLocationText(stDef ? (lang === 'ar' ? stDef.defaultLocationAr : stDef.defaultLocationEn) : '');
          setScanNotes('');
          setPhotoUrl('');
          setAdminOverride(false);
          setOverrideReason('');
        }
        toast(
          tx('تم التقاط وتوثيق الكود بنجاح! 📷', 'Barcode / QR Captured & Logged! 📷'),
          data.code,
          'gold'
        );
      } else {
        playScannerTone('BLOCKED');
        toast(tx('كود غير معروف في النظام', 'Unrecognized Code'), data.error, 'error');
      }
    } catch {
      toast(tx('خطأ في الاتصال بمحرك المسح', 'Scanner API Error'), '', 'error');
    } finally {
      setScanning(false);
    }
  };

  // Hardware USB / Bluetooth Laser Barcode Gun HID Wedge Listener
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const now = Date.now();
      if (now - wedgeBufferRef.current.lastTime > 65) {
        wedgeBufferRef.current.chars = '';
      }
      wedgeBufferRef.current.lastTime = now;

      if (e.key === 'Enter' && wedgeBufferRef.current.chars.length >= 4) {
        const captured = wedgeBufferRef.current.chars;
        wedgeBufferRef.current.chars = '';
        executeCodeLookup(captured, 'LASER_GUN_HID');
      } else if (e.key.length === 1) {
        wedgeBufferRef.current.chars += e.key;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Start / Stop Live Rear Camera via html5-qrcode
  const toggleCamera = async () => {
    setCameraError('');
    if (cameraActive) {
      try {
        await html5QrRef.current?.stop?.();
        html5QrRef.current?.clear?.();
      } catch {}
      setCameraActive(false);
      return;
    }

    setCameraActive(true);
    setTimeout(async () => {
      try {
        const mod = await import('html5-qrcode');
        const Html5Qrcode = mod.Html5Qrcode;
        const scanner = new Html5Qrcode('vision-live-camera-region');
        html5QrRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' },
          { fps: 12, qrbox: { width: 230, height: 230 } },
          (decodedText: string) => {
            scanner.stop().catch(() => {});
            setCameraActive(false);
            executeCodeLookup(decodedText, 'LIVE_CAMERA');
          },
          () => {}
        );
      } catch (err: any) {
        setCameraError(
          err?.message ||
            tx(
              'تعذر فتح الكاميرا (تأكد من منح صلاحية الكاميرا أو ارفع صورة الباركود مباشرة)',
              'Camera access unavailable (grant permission or scan from an image file below)'
            )
        );
        setCameraActive(false);
      }
    }, 120);
  };

  useEffect(() => {
    return () => {
      try {
        html5QrRef.current?.stop?.().catch?.(() => {});
      } catch {}
    };
  }, []);

  // Scan Barcode/QR from an Image File (Great for WhatsApp photos or Desktop testing!)
  const handleScanImageFile = async (file: File) => {
    setCameraError('');
    try {
      const mod = await import('html5-qrcode');
      const Html5Qrcode = mod.Html5Qrcode;
      const tempScanner = new Html5Qrcode('vision-file-scan-hidden');
      const decoded = await tempScanner.scanFile(file, false);
      executeCodeLookup(decoded, 'IMAGE_FILE_SCAN');
    } catch {
      playScannerTone('BLOCKED');
      toast(
        tx('لم يتم العثور على باركود واضح في الصورة', 'No readable barcode/QR detected in image'),
        '',
        'error'
      );
    }
  };

  const handlePhotoUpload = async (file: File) => {
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const data = await res.json();
      if (data.success) {
        setPhotoUrl(data.fileUrl);
        toast(tx('تم إرفاق صورة الفحص الميداني', 'Inspection photo attached'), data.fileName, 'success');
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const activeShipment = scanResult?.entityType === 'SHIPMENT' ? scanResult.shipment : null;
  const liveGovernance = activeShipment
    ? evaluateStageGovernance(
        activeShipment,
        targetStage,
        {
          containerNumber: containerNo,
          vesselName,
          billOfLading: blNo,
          acidNumber: acidNo,
          scanVerified: true,
          adminOverride,
          financialOverride: adminOverride,
          overrideReason,
        },
        role
      )
    : null;

  const handleGovernedAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment) return;

    if (liveGovernance && !liveGovernance.allowed) {
      playScannerTone('BLOCKED');
      toast(
        tx('⛔ إيقاف بواسطة محرك الحوكمة', '⛔ Blocked by Governance Engine'),
        lang === 'ar' ? liveGovernance.blockersAr[0] : liveGovernance.blockersEn[0],
        'error'
      );
      return;
    }

    setAdvancing(true);
    try {
      const res = await fetch(`/api/shipments/${activeShipment.id}/stage`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageIndex: targetStage,
          containerNumber: containerNo || undefined,
          vesselName: vesselName || undefined,
          billOfLading: blNo || undefined,
          acidNumber: acidNo || undefined,
          location: locationText || undefined,
          notes: scanNotes || undefined,
          inspectionPhotoUrl: photoUrl || undefined,
          scanVerified: true,
          adminOverride,
          financialOverride: adminOverride,
          overrideReason: adminOverride ? overrideReason : undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        playScannerTone('SUCCESS');
        toast(
          tx('✅ تم اعتماد المرحلة بختم المسح الرقابي!', '✅ Milestone Verified & Advanced!'),
          `${activeShipment.trackingNumber} ➔ Stage ${targetStage}/11`,
          'success'
        );
        setScanResult({ ...scanResult, shipment: data.shipment });
        const nextIdx = Math.min(11, targetStage + 1);
        setTargetStage(nextIdx);
        onShipmentUpdated();
      } else {
        playScannerTone('BLOCKED');
        toast(tx('رفض الحوكمة', 'Governance Rejected'), data.error, 'error');
      }
    } finally {
      setAdvancing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div id="vision-file-scan-hidden" className="hidden" />

      {/* Top Sci-Fi Scanner Command Banner */}
      <div className="bg-gradient-to-br from-navy-950 via-[#07172E] to-navy-950 text-white rounded-3xl p-6 sm:p-8 border-2 border-gold-500/40 shadow-2xl space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-navy-800 pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-black text-emerald-400">
              <ScanLine className="w-4 h-4 animate-pulse" />
              <span>
                {tx(
                  'غرفة المسح الميداني الذكي والحوكمة (Camera QR • Code128 • Laser HID)',
                  'Smart Warehouse Scanner HUD & Stage Governance Gatekeeper'
                )}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black">
              {tx(
                'امسح باركود الكرتونة أو البوليصة للتحقق الفوري وتمرير المرحلة',
                'Scan Carton Barcode or Waybill QR for Governed Milestone Execution'
              )}
            </h1>
            <p className="text-xs text-slate-400 flex items-center gap-2">
              <Volume2 className="w-3.5 h-3.5 text-gold-400" />
              <span>
                {tx(
                  'يدعم كاميرا الهاتف الخلفية، مسدسات الليزر USB/Bluetooth تلقائياً، ورفع صورة الباركود.',
                  'Supports Mobile Rear Camera, USB/Bluetooth Laser Scanner Guns automatically, and Image Scan.'
                )}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleCamera}
              className={`py-3 px-5 rounded-2xl font-black text-xs shadow-lg transition flex items-center gap-2 ${
                cameraActive
                  ? 'bg-red-600 text-white'
                  : 'bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950'
              }`}
            >
              <Camera className="w-4 h-4" />
              <span>
                {cameraActive
                  ? tx('إيقاف الكاميرا الحية', 'Stop Live Camera')
                  : tx('تشغيل كاميرا المسح الحية', 'Launch Live Camera Scanner')}
              </span>
            </button>

            <label className="cursor-pointer py-3 px-4 rounded-2xl bg-navy-900 hover:bg-navy-800 border border-navy-700 text-slate-200 font-bold text-xs flex items-center gap-2 transition">
              <Upload className="w-4 h-4 text-gold-400" />
              <span>{tx('مسح من صورة باركود', 'Scan Barcode Image')}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleScanImageFile(e.target.files[0])}
              />
            </label>
          </div>
        </div>

        {/* Live Camera Reticle Viewport (when active) */}
        {cameraActive && (
          <div className="max-w-md mx-auto rounded-3xl overflow-hidden border-2 border-gold-400 bg-black relative shadow-gold-glow">
            <div id="vision-live-camera-region" className="w-full min-h-[280px]" />
            <div className="p-2.5 bg-navy-950 text-center text-[11px] text-gold-300 font-bold">
              {tx(
                'وجّه الكاميرا نحو رمز الـ QR أو الباركود الخطي Code128...',
                'Align QR Code or Code128 Barcode inside the laser frame...'
              )}
            </div>
          </div>
        )}

        {cameraError && (
          <div className="p-3.5 rounded-2xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{cameraError}</span>
          </div>
        )}

        {/* Laser Gun / Manual Fast Scan Input + 1-Tap Simulation Presets */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeCodeLookup(manualCode, 'MANUAL_OR_LASER');
            }}
            className="lg:col-span-7 flex gap-2"
          >
            <input
              type="text"
              dir="ltr"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={tx(
                'امسح بمسدس الليزر أو أدخل الكود (VS-2026-1001 / VS-EG-1001)...',
                'Laser gun input or enter Tracking / Container / Mark code...'
              )}
              className="flex-1 p-3.5 rounded-2xl bg-navy-900 border border-navy-700 focus:border-gold-400 outline-none font-mono text-sm font-bold text-white uppercase placeholder:normal-case"
            />
            <button
              type="submit"
              disabled={scanning}
              className="px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-navy-950 font-black text-xs shadow-lg transition flex items-center gap-1.5 shrink-0"
            >
              <QrCode className="w-4 h-4" />
              <span>{scanning ? tx('جاري الفحص...', 'Scanning...') : tx('مسح وفحص', 'Scan & Verify')}</span>
            </button>
          </form>

          {/* 1-Tap Instant Demo Scan Chips */}
          <div className="lg:col-span-5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="text-slate-400 font-bold">
              {tx('محاكاة مسح فوري:', 'Quick Test Scan:')}
            </span>
            {[
              { code: 'VS-2026-1001', tag: tx('شحنة بحرية (غير خالصة)', 'Unpaid Shipment') },
              { code: 'VS-2026-1002', tag: tx('شحنة خالصة السداد', 'Paid Shipment') },
              { code: 'VS-MCONT-2026-101', tag: tx('حاوية أم LCL', 'Master Container') },
            ].map((demo) => (
              <button
                key={demo.code}
                type="button"
                onClick={() => {
                  setManualCode(demo.code);
                  executeCodeLookup(demo.code, 'SIMULATED_LASER_SCAN');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 border border-gold-500/30 text-gold-300 font-mono font-bold transition flex items-center gap-1"
              >
                <Zap className="w-3 h-3 text-emerald-400" />
                <span className="ltr-num">{demo.code}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 🛡️ SCANNED SHIPMENT GOVERNANCE INSPECTOR & EXECUTION CONSOLE */}
      {/* ===================================================================== */}
      {activeShipment && liveGovernance && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Left: Governance Gatekeeper Matrix */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border-2 border-slate-200 shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-2 border-b pb-3">
              <div>
                <span className="text-[11px] font-mono font-black text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{tx('تم التحقق من البصمة الرقمية للكود', 'BARCODE SIGNATURE VERIFIED')}</span>
                </span>
                <h2 className="text-xl font-black font-mono text-navy-950 ltr-num mt-0.5">
                  {activeShipment.trackingNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  {activeShipment.clientName} • {activeShipment.destinationPort}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowLabelModal(true)}
                className="p-2.5 rounded-xl bg-navy-950 text-gold-400 hover:bg-navy-900 text-xs font-black flex items-center gap-1.5 shadow"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{tx('ملصق 4×6"', '4×6" Label')}</span>
              </button>
            </div>

            {/* SLA Dwell Timer Pill */}
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs font-bold ${
                liveGovernance.sla.health === 'BREACHED'
                  ? 'bg-red-50 border-red-300 text-red-800'
                  : liveGovernance.sla.health === 'WARNING'
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}
            >
              <span>
                {tx(
                  `المرحلة الحالية (${activeShipment.currentStageIndex}/11) • زمن البقاء:`,
                  `Current Stage (${activeShipment.currentStageIndex}/11) • Dwell Time:`
                )}
              </span>
              <span className="font-mono font-black ltr-num">
                {liveGovernance.sla.hoursInCurrentStage}h / {liveGovernance.sla.slaLimitHours}h SLA
              </span>
            </div>

            {/* Mandatory Governance Gates Checklist */}
            <div className="space-y-2">
              <h3 className="text-xs font-black text-navy-950 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-gold-600" />
                <span>
                  {tx(
                    `بوابات الحوكمة للانتقال إلى المرحلة (${targetStage}/11):`,
                    `Governance Gates for Stage (${targetStage}/11):`
                  )}
                </span>
              </h3>

              {liveGovernance.gates.map((gate) => (
                <div
                  key={gate.code}
                  className={`p-3 rounded-2xl border text-xs flex items-start gap-2.5 ${
                    gate.passed
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  {gate.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Lock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="font-bold leading-snug">
                    {lang === 'ar' ? gate.labelAr : gate.labelEn}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Governed Milestone Execution & Photo Evidence Form */}
          <form
            onSubmit={handleGovernedAdvance}
            className="lg:col-span-7 bg-white rounded-3xl p-6 border-2 border-slate-200 shadow-lg space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-base font-black text-navy-950 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-gold-500" />
                <span>
                  {tx(
                    'تنفيذ الانتقال المحكوم وتوثيق المرحلة',
                    'Execute Governed Milestone Transition'
                  )}
                </span>
              </h3>
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-black ${
                  liveGovernance.allowed
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {liveGovernance.allowed
                  ? tx('مستوفٍ لشروط الحوكمة ✓', 'Governance Cleared ✓')
                  : tx('موقوف بقفل الحوكمة ⛔', 'Governance Locked ⛔')}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tx('المرحلة المستهدفة (الافتراضي: المرحلة التالية +1)', 'Target Milestone (Default: Next Sequential +1)')}
              </label>
              <select
                value={targetStage}
                onChange={(e) => setTargetStage(parseInt(e.target.value))}
                className="w-full p-3 rounded-xl border bg-slate-50 text-xs font-black text-navy-950"
              >
                {SHIPPING_STAGES.map((st) => (
                  <option key={st.index} value={st.index}>
                    {st.index}. {lang === 'ar' ? st.titleAr : st.titleEn}
                    {st.index === activeShipment.currentStageIndex + 1
                      ? tx(' (المرحلة التالية الموصى بها ✓)', ' (Recommended Next +1 ✓)')
                      : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">
                  {tx('رقم الحاوية (إلزامي من مرحلة 6)', 'Container No. (Req. Stage 6+)')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={containerNo}
                  onChange={(e) => setContainerNo(e.target.value)}
                  placeholder="MSCU8829104"
                  className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">
                  {tx('اسم السفينة أو البوليصة B/L', 'Vessel Name / B/L')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={vesselName}
                  onChange={(e) => setVesselName(e.target.value)}
                  placeholder="COSCO SHIPPING GEMINI"
                  className="w-full p-2.5 rounded-xl border bg-slate-50 font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">
                  {tx('رقم البوليصة البحرية B/L', 'Ocean Bill of Lading (B/L)')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={blNo}
                  onChange={(e) => setBlNo(e.target.value)}
                  placeholder="COSU63918274"
                  className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">
                  {tx('رقم ACID / سابر (إلزامي مرحلة 9+)', 'ACID / SABER Ref (Req. Stage 9+)')}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={acidNo}
                  onChange={(e) => setAcidNo(e.target.value)}
                  placeholder="2026-981240182749102"
                  className="w-full p-2.5 rounded-xl border bg-slate-50 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">
                  {tx('نقطة المسح الجغرافية', 'Scan Terminal Location')}
                </label>
                <input
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  className="w-full p-2.5 rounded-xl border bg-slate-50 font-bold"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">
                  {tx('إرفاق صورة فحص فورية من الكاميرا', 'Snap / Attach Inspection Photo')}
                </label>
                <label className="w-full p-2.5 rounded-xl border-2 border-dashed border-gold-400 bg-gold-50/50 text-navy-950 font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                  <Camera className="w-4 h-4 text-gold-600" />
                  <span>
                    {uploadingPhoto
                      ? tx('جاري الرفع...', 'Uploading...')
                      : photoUrl
                      ? tx('تم إرفاق صورة الفحص ✅', 'Photo Attached ✅')
                      : tx('التقاط / رفع صورة الكرتونة', 'Capture Carton Photo')}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && handlePhotoUpload(e.target.files[0])}
                  />
                </label>
              </div>
            </div>

            <input
              type="text"
              value={scanNotes}
              onChange={(e) => setScanNotes(e.target.value)}
              placeholder={tx(
                'ملاحظة الفحص الميداني (تُختم بعلامة المسح وتُرسل للعميل عبر واتساب)...',
                'Warehouse scan note (stamped & dispatched via WhatsApp)...'
              )}
              className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs"
            />

            {/* Super Admin Signed Override Box (ONLY visible to ADMIN when a gate is locked!) */}
            {!liveGovernance.allowed && role === 'ADMIN' && (
              <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2.5 text-xs">
                <label className="flex items-center gap-2 font-black text-amber-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adminOverride}
                    onChange={(e) => setAdminOverride(e.target.checked)}
                    className="w-4 h-4 accent-navy-950"
                  />
                  <ShieldAlert className="w-4 h-4 text-amber-700" />
                  <span>
                    {tx(
                      'تفويض استثنائي موقّع من المدير العام لتجاوز قفل الحوكمة (يُسجّل في سجل الرقابة)',
                      'Signed Super Admin Governance Override (Logged permanently in Audit Trail)'
                    )}
                  </span>
                </label>
                {adminOverride && (
                  <input
                    type="text"
                    required
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder={tx(
                      'اكتب سبب التفويض الإلزامي (مثال: تسهيل ائتماني معتمد للعميل)...',
                      'Mandatory audit justification (min 3 chars)...'
                    )}
                    className="w-full p-2.5 rounded-xl border border-amber-400 bg-white font-bold text-navy-950"
                  />
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={advancing}
              className={`w-full py-3.5 rounded-2xl font-black text-sm shadow-xl transition flex items-center justify-center gap-2 ${
                liveGovernance.allowed
                  ? 'bg-gradient-to-r from-navy-950 to-navy-900 hover:from-gold-500 hover:to-amber-500 text-gold-400 hover:text-navy-950'
                  : 'bg-slate-200 text-slate-500'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {advancing
                  ? tx('جاري الاعتماد الرقابي...', 'Verifying & Advancing...')
                  : liveGovernance.allowed
                  ? tx(
                      `اعتماد المسح وتمرير الشحنة للمرحلة (${targetStage}/11)`,
                      `Verify Scan & Advance to Stage (${targetStage}/11)`
                    )
                  : tx(
                      'استكمل متطلبات الحوكمة أعلاه لتفعيل الاعتماد',
                      'Complete Governance Gates Above to Unlock'
                    )}
              </span>
            </button>
          </form>
        </motion.div>
      )}

      {/* Scanned Master Container Card */}
      {scanResult?.entityType === 'MASTER_CONTAINER' && scanResult.container && (
        <div className="bg-white rounded-3xl p-6 border-2 border-gold-400 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-black text-gold-600 block">
                {tx('حاوية تجميع أم LCL تم مسحها', 'SCANNED MASTER LCL CONTAINER')}
              </span>
              <h3 className="text-xl font-mono font-black text-navy-950 ltr-num">
                {scanResult.container.containerCode} ({scanResult.container.containerNumber})
              </h3>
            </div>
            <span className="px-3 py-1 rounded-xl bg-navy-950 text-gold-400 font-mono text-xs font-black ltr-num">
              {scanResult.container.usedCBM} / {scanResult.container.maxCBM} CBM
            </span>
          </div>
          <p className="text-xs text-slate-600">
            {tx(
              `تحتوي على ${scanResult.container.shipments?.length || 0} شحنات مرتبطة جاهزة للتحديث الجماعي.`,
              `Contains ${scanResult.container.shipments?.length || 0} consolidated merchant shipments.`
            )}
          </p>
        </div>
      )}

      {/* Thermal Barcode Label Modal for Scanned Shipment */}
      {activeShipment && (
        <ThermalBarcodeLabelModal
          open={showLabelModal}
          onClose={() => setShowLabelModal(false)}
          code={activeShipment.trackingNumber}
          secondaryMark={activeShipment.user?.shippingMark || 'VS-VIP'}
          consigneeName={activeShipment.clientName}
          originText={`${activeShipment.supplierCity || 'YIWU'}, CHINA`}
          destinationText={activeShipment.destinationPort}
          cargoSummary={activeShipment.cargoDescription || activeShipment.shippingType}
          weightText={activeShipment.grossWeightKg ? `${activeShipment.grossWeightKg} KG` : '-'}
          cbmText={activeShipment.volumeCBM ? `${activeShipment.volumeCBM} CBM` : '-'}
        />
      )}
    </div>
  );
}

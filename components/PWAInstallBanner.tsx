'use client';

import React, { useState, useEffect } from 'react';
import { Download, X, Ship, Smartphone, Share } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export default function PWAInstallBanner() {
  const { tx } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    // Check if already in standalone mode (already installed as PWA)
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setInstalled(true);
      return;
    }

    // Check if user dismissed banner recently
    const dismissedAt = localStorage.getItem('vision_pwa_dismissed');
    if (dismissedAt) {
      const daysSince = (Date.now() - parseInt(dismissedAt)) / (1000 * 60 * 60 * 24);
      if (daysSince < 3) return; // Don't bother for 3 days
    }

    // Detect iOS Safari
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    // Listen for beforeinstallprompt (Chrome / Android / Edge)
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // If iOS and not standalone, show banner after 2 seconds
    if (isIosDevice && !(window.navigator as any).standalone) {
      const timer = setTimeout(() => setShowBanner(true), 2500);
      return () => clearTimeout(timer);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = async () => {
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }

    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowBanner(false);
      setInstalled(true);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowBanner(false);
    setShowIOSGuide(false);
    localStorage.setItem('vision_pwa_dismissed', Date.now().toString());
  };

  if (installed || !showBanner) return null;

  return (
    <>
      {/* Mobile Floating App Install Prompt */}
      <div className="fixed top-2 left-3 right-3 sm:left-auto sm:right-6 sm:w-96 z-[85] animate-slideDown">
        <div className="bg-gradient-to-r from-navy-950 via-navy-900 to-navy-950 text-white p-3.5 rounded-2xl shadow-2xl border-2 border-gold-500/40 backdrop-blur-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-400 to-amber-600 text-navy-950 flex items-center justify-center shrink-0 shadow-md">
              <Ship className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-black text-xs text-white" dir="ltr">VISION SHIPPING</span>
                <span className="bg-gold-500 text-navy-950 text-[9px] font-black px-1.5 py-0.2 rounded font-mono">PWA</span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {tx('تثبيت على شاشة هاتفك لتتبع أسرع', 'Install app on your home screen for instant tracking', '安装到手机桌面，随时追踪海运')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleInstallClick}
              className="py-1.5 px-3 bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black text-xs rounded-xl shadow-lg transition active:scale-95 flex items-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{tx('تثبيت', 'Install', '安装')}</span>
            </button>
            <button
              onClick={handleDismiss}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
              aria-label={tx('إغلاق', 'Close', '关闭')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* iOS Safari Guide Modal Sheet */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-[90] bg-navy-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="bg-white text-slate-900 w-full max-w-sm rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl space-y-4 animate-slideUp">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto sm:hidden mb-2"></div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-navy-950 text-gold-400 flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-black text-base text-navy-950">
                  {tx('تثبيت التطبيق على آيفون (iOS)', 'Install App on iPhone (iOS)', '在 iPhone (iOS) 上安装应用')}
                </h3>
              </div>
              <button onClick={handleDismiss} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {tx(
                'لتثبيت التطبيق مثل أي تطبيق أصيل من App Store، اتبع الخطوتين التاليتين في متصفح Safari:',
                'To install VISION SHIPPING on your iPhone home screen, follow these 2 quick steps in Safari:'
              )}
            </p>

            <div className="space-y-2.5 text-xs">
              <div className="p-3 rounded-2xl bg-slate-50 border flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                  1
                </div>
                <div>
                  {tx('اضغط على زر المشاركة (Share)', 'Tap the Share button')}{' '}
                  <span className="inline-block p-1 bg-slate-200 rounded text-slate-800">
                    <Share className="w-3.5 h-3.5 inline" />
                  </span>{' '}
                  {tx('في شريط Safari السفلي.', 'in the Safari bottom bar.')}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center font-bold shrink-0">
                  2
                </div>
                <div>
                  {tx(
                    'مرر للأسفل واختر إضافة إلى الصفحة الرئيسية (Add to Home Screen) ➕.',
                    'Scroll down and tap "Add to Home Screen" ➕.'
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={handleDismiss}
              className="w-full py-3 bg-navy-950 text-gold-400 font-bold text-xs rounded-xl shadow-md transition"
            >
              {tx('حسناً، فهمت', 'Got it', '知道了')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

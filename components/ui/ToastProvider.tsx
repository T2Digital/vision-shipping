'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X, Sparkles } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'gold';

interface ToastItem {
  id: string;
  title: string;
  message?: string;
  type: ToastType;
}

interface ToastContextValue {
  toast: (title: string, message?: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (title: string, message?: string, type: ToastType = 'success') => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Floating Glassmorphic Toasts Container (Top-center compact pill so it never blocks bottom CTAs, carts, or cards) */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 sm:w-96 max-w-[calc(100vw-1.5rem)] z-[120] flex flex-col gap-2 pointer-events-none">
        {toasts.map((item) => {
          const isError = item.type === 'error';
          const isGold = item.type === 'gold';
          const isInfo = item.type === 'info';

          return (
            <div
              key={item.id}
              className={`pointer-events-auto rounded-2xl p-4 shadow-2xl backdrop-blur-xl border transition-all animate-slideDown flex items-start gap-3 ${
                isError
                  ? 'bg-red-950/95 border-red-500/50 text-white'
                  : isGold
                  ? 'bg-navy-950/95 border-gold-400/60 text-white'
                  : isInfo
                  ? 'bg-navy-900/95 border-blue-400/40 text-white'
                  : 'bg-navy-950/95 border-emerald-500/50 text-white'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isError
                    ? 'bg-red-500/20 text-red-400'
                    : isGold
                    ? 'bg-gold-500/20 text-gold-400'
                    : isInfo
                    ? 'bg-blue-500/20 text-blue-400'
                    : 'bg-emerald-500/20 text-emerald-400'
                }`}
              >
                {isError ? (
                  <AlertCircle className="w-5 h-5" />
                ) : isGold ? (
                  <Sparkles className="w-5 h-5" />
                ) : isInfo ? (
                  <Info className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 text-start min-w-0">
                <h4 className="text-xs sm:text-sm font-black leading-snug">{item.title}</h4>
                {item.message && (
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">{item.message}</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

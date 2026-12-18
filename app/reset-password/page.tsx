'use client';

import React, { useState, Suspense } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Ship, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

const MaritimeNetworkBg3D = dynamic(() => import('@/components/three/MaritimeNetworkBg3D'), {
  ssr: false,
});

function ResetPasswordContent() {
  const { tx } = useTranslation();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setErrorMsg(tx('كلمتا المرور غير متطابقتين', 'Passwords do not match'));
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg(tx('يجب ألا تقل كلمة المرور عن 6 أحرف أو أرقام', 'Password must be at least 6 characters'));
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });

      const data = await res.json();
      if (data.success) setSuccess(true);
      else setErrorMsg(data.error || tx('فشل تغيير كلمة المرور', 'Failed to reset password'));
    } catch (err: any) {
      setErrorMsg(err.message || tx('حدث خطأ في الاتصال', 'Connection error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[85vh] flex items-center justify-center px-4 py-12 overflow-hidden bg-gradient-to-br from-navy-950 via-[#071529] to-navy-950">
      <MaritimeNetworkBg3D variant="cyan" />

      <div className="relative z-10 max-w-md w-full bg-white/95 backdrop-blur-2xl rounded-3xl p-8 shadow-2xl border border-gold-500/30 space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-navy-950 to-navy-800 text-gold-400 border border-gold-500/40 flex items-center justify-center mx-auto mb-3 shadow-gold-glow">
            <Ship className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-navy-950">
            {tx('تعيين كلمة المرور الجديدة', 'Set New Password')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {tx('أدخل كلمة مرور قوية لحماية حسابك التجاري', 'Choose a strong password for your merchant account')}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {success ? (
          <div className="text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-navy-950">
              {tx('تم تغيير كلمة المرور بنجاح!', 'Password Updated Successfully!')}
            </h2>
            <Link
              href="/login"
              className="inline-block w-full py-3 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-xs rounded-xl shadow-lg transition"
            >
              {tx('تسجيل الدخول الآن', 'Sign In Now')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tx('كلمة المرور الجديدة', 'New Password')}
              </label>
              <div
                dir="ltr"
                className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden"
              >
                <span className="p-3 text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full py-2.5 px-2 bg-transparent text-sm font-semibold outline-none text-navy-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tx('تأكيد كلمة المرور الجديدة', 'Confirm New Password')}
              </label>
              <div
                dir="ltr"
                className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden"
              >
                <span className="p-3 text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full py-2.5 px-2 bg-transparent text-sm font-semibold outline-none text-navy-950"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="w-full py-3.5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm rounded-xl transition shadow-lg flex items-center justify-center gap-2"
            >
              {loading
                ? tx('جاري الحفظ...', 'Saving...')
                : tx('تأكيد وحفظ كلمة المرور', 'Save New Password')}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-slate-400">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}

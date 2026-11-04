'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Ship, Mail, ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [resetLink, setResetLink] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setMessage('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (data.success) {
        setMessage(data.message);
        if (data.resetLink) {
          setResetLink(data.resetLink);
        }
      } else {
        setErrorMsg(data.error || 'فشل إرسال طلب الاستعادة');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'حدث خطأ في الاتصال');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-2xl border border-slate-200 space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-navy-950 to-navy-900 text-gold-400 flex items-center justify-center mx-auto mb-3 shadow-lg shadow-navy-950/20">
            <Ship className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-navy-950">استعادة كلمة المرور</h1>
          <p className="text-xs text-slate-500 mt-1">أدخل بريدك الإلكتروني المسجل وسنرسل لك رابط إعادة التعيين</p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {message ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>تم إرسال الطلب بنجاح</span>
              </div>
              <p>{message}</p>
            </div>

            {resetLink && (
              <div className="p-4 bg-navy-50 rounded-2xl border border-navy-100 text-center space-y-2">
                <span className="text-[11px] font-bold text-slate-600 block">رابط الاستعادة المباشر السريع:</span>
                <Link
                  href={resetLink}
                  className="inline-block py-2.5 px-6 bg-gold-500 hover:bg-gold-600 text-navy-950 font-black text-xs rounded-xl shadow-md transition"
                >
                  تعيين كلمة المرور الجديدة الآن ➔
                </Link>
              </div>
            )}

            <div className="text-center pt-2">
              <Link href="/login" className="text-xs text-slate-600 hover:text-navy-950 font-bold">
                العودة لتسجيل الدخول
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">البريد الإلكتروني المسجل</label>
              <div className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden">
                <span className="p-3 text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="trade@company.com"
                  className="w-full py-2.5 px-1 bg-transparent text-sm font-semibold outline-none text-navy-950"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-navy-900 hover:bg-navy-800 text-gold-400 font-bold text-sm rounded-xl transition shadow-lg flex items-center justify-center gap-2"
            >
              {loading ? 'جاري الإرسال...' : 'إرسال رابط الاستعادة ➔'}
            </button>

            <div className="text-center text-xs text-slate-500 pt-2">
              تذكرت كلمة المرور؟{' '}
              <Link href="/login" className="text-gold-600 hover:underline font-bold">
                تسجيل الدخول
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

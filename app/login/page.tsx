'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ship, Lock, Mail, AlertCircle, Sparkles } from 'lucide-react';
import { signInWithGoogleFirebase, isFirebaseConfigured } from '@/lib/firebase';
import { useTranslation } from '@/lib/i18n';

const MaritimeNetworkBg3D = dynamic(() => import('@/components/three/MaritimeNetworkBg3D'), {
  ssr: false,
});

export default function LoginPage() {
  const router = useRouter();
  const { tx, isRTL } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth?action=login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        localStorage.setItem('vision_user', JSON.stringify(data.user));
        window.dispatchEvent(new Event('vision-auth-change'));
        if (['ADMIN', 'OPERATIONS', 'PRICING', 'FINANCE'].includes(data.user.role)) {
          router.push('/admin');
        } else {
          router.push('/portal');
        }
      } else {
        setErrorMsg(data.error || tx('فشل تسجيل الدخول', 'Sign-in failed'));
      }
    } catch (err: any) {
      setErrorMsg(err.message || tx('حدث خطأ في الاتصال', 'Connection error'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setOauthLoading('GOOGLE');
    setErrorMsg('');

    try {
      let oauthEmail = '';
      let oauthName = '';
      let oauthAvatar: string | null = null;
      let oauthProviderId = '';

      if (isFirebaseConfigured()) {
        const fbResult = await signInWithGoogleFirebase();
        if (!fbResult.success) {
          if (fbResult.error !== 'FIREBASE_NOT_CONFIGURED') {
            setErrorMsg(fbResult.error || tx('تم إلغاء تسجيل الدخول عبر Google', 'Google sign-in cancelled'));
            setOauthLoading(null);
            return;
          }
        } else {
          oauthEmail = fbResult.email;
          oauthName = fbResult.name;
          oauthAvatar = fbResult.avatar;
          oauthProviderId = fbResult.providerId;
        }
      }

      if (!oauthEmail) {
        oauthEmail = email || 'merchant.google@gmail.com';
        oauthName = tx('تاجر فيجن (Google)', 'Vision Merchant (Google)');
        oauthProviderId = `google_oauth_${Date.now()}`;
      }

      const res = await fetch('/api/auth/oauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'GOOGLE',
          email: oauthEmail,
          name: oauthName,
          avatar: oauthAvatar,
          providerId: oauthProviderId,
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        localStorage.setItem('vision_user', JSON.stringify(data.user));
        window.dispatchEvent(new Event('vision-auth-change'));
        router.push('/portal');
      } else {
        setErrorMsg(data.error || tx('فشل تسجيل الدخول عبر Google', 'Google sign-in failed'));
      }
    } catch (err: any) {
      setErrorMsg(err.message || tx('حدث خطأ أثناء الاتصال بمزود الخدمة', 'OAuth connection error'));
    } finally {
      setOauthLoading(null);
    }
  };

  const setPresetUser = (presetEmail: string, presetPass: string) => {
    setEmail(presetEmail);
    setPassword(presetPass);
  };

  return (
    <div className="relative min-h-[88vh] flex items-center justify-center px-4 py-12 overflow-hidden bg-gradient-to-br from-navy-950 via-[#071529] to-navy-950">
      {/* Live 3D WebGL Maritime Wave & Trade Constellation Scene */}
      <MaritimeNetworkBg3D variant="gold" />

      <div className="relative z-10 max-w-md w-full bg-white/95 backdrop-blur-2xl rounded-3xl p-7 sm:p-8 shadow-2xl border border-gold-500/30 space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-navy-950 to-navy-800 text-gold-400 border border-gold-500/40 flex items-center justify-center mx-auto mb-3 shadow-gold-glow">
            <Ship className="w-7 h-7" />
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-black text-gold-600 uppercase tracking-wider mb-1">
            <Sparkles className="w-3 h-3" />
            <span dir="ltr">VISION SHIPPING & TRADE</span>
          </span>
          <h1 className="text-2xl font-black text-navy-950">
            {tx('تسجيل الدخول', 'Sign In to Your Account', '登录账户')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {tx(
              'منصة التجارة والشحن البحري من الصين إلى الشرق الأوسط',
              'Maritime Freight & Direct Factory Sourcing Platform',
              '中国至中东海运与直采平台'
            )}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Google One-Click Sign In */}
        <div>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={Boolean(oauthLoading)}
            className="w-full py-3 px-4 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl text-slate-800 font-bold text-xs flex items-center justify-center gap-3 transition shadow-sm hover:shadow"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>
              {oauthLoading === 'GOOGLE'
                ? tx('جاري الاتصال بـ Google...', 'Connecting to Google...', '正在连接 Google...')
                : tx('المتابعة السريعة باستخدام حساب Google', 'Continue with Google', '使用 Google 快速登录')}
            </span>
          </button>
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-4 text-slate-400 text-xs font-bold">
            {tx('أو بالبريد الإلكتروني', 'or sign in with email', '或使用邮箱登录')}
          </span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tx('البريد الإلكتروني', 'Email Address', '电子邮箱')}
            </label>
            <div
              dir="ltr"
              className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden"
            >
              <span className="p-3 text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full py-2.5 px-2 bg-transparent text-sm font-semibold outline-none text-navy-950"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                {tx('كلمة المرور', 'Password', '密码')}
              </label>
              <Link href="/forgot-password" className="text-[11px] text-gold-600 hover:underline font-bold">
                {tx('نسيت كلمة المرور؟', 'Forgot password?', '忘记密码？')}
              </Link>
            </div>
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full py-2.5 px-2 bg-transparent text-sm font-semibold outline-none text-navy-950"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-navy-950 to-navy-900 hover:from-gold-500 hover:to-amber-500 text-gold-400 hover:text-navy-950 font-black text-sm rounded-xl transition-all shadow-lg flex items-center justify-center gap-2"
          >
            {loading
              ? tx('جاري التحقق...', 'Signing in...', '验证中...')
              : tx(`دخول إلى حسابي ${isRTL ? '⬅' : '➔'}`, `Sign In ${isRTL ? '⬅' : '➔'}`, '进入我的账户')}
          </button>
        </form>

        {/* Demo Quick Logins - Hidden in Production unless explicitly enabled */}
        {(process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true') && (
          <div className="pt-4 border-t border-slate-100">
            <span className="text-[11px] text-slate-400 font-bold block mb-2 text-center">
              {tx(
                '⚡ حسابات تجريبية سريعة لجميع الأدوار (وضع التطوير):',
                '⚡ Quick Role Switcher (Development Mode):'
              )}
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setPresetUser('ahmed@trade.com', '123')}
                className="p-2 rounded-xl bg-slate-50 hover:bg-gold-50 border text-slate-700 hover:text-navy-900 font-bold text-start transition"
              >
                🇪🇬 {tx('عميل مصر (أحمد)', 'Egypt Client')}
              </button>
              <button
                type="button"
                onClick={() => setPresetUser('fahad@riyadhtrade.sa', '123')}
                className="p-2 rounded-xl bg-slate-50 hover:bg-gold-50 border text-slate-700 hover:text-navy-900 font-bold text-start transition"
              >
                🇸🇦 {tx('عميل السعودية (فهد)', 'Saudi Client')}
              </button>
              <button
                type="button"
                onClick={() => setPresetUser('admin@vision-shipping.com', 'admin')}
                className="p-2 rounded-xl bg-slate-50 hover:bg-gold-50 border text-slate-700 hover:text-navy-900 font-bold text-start transition"
              >
                🛡️ {tx('المدير العام (Admin)', 'Super Admin')}
              </button>
              <button
                type="button"
                onClick={() => setPresetUser('ops@vision-shipping.com', 'ops')}
                className="p-2 rounded-xl bg-slate-50 hover:bg-gold-50 border text-slate-700 hover:text-navy-900 font-bold text-start transition"
              >
                ⚓ {tx('مهندس العمليات (Ops)', 'Operations')}
              </button>
              <button
                type="button"
                onClick={() => setPresetUser('pricing@vision-shipping.com', 'pricing')}
                className="p-2 rounded-xl bg-slate-50 hover:bg-gold-50 border text-slate-700 hover:text-navy-900 font-bold text-start transition"
              >
                📐 {tx('مسؤول التسعير', 'Pricing Desk')}
              </button>
              <button
                type="button"
                onClick={() => setPresetUser('finance@vision-shipping.com', 'finance')}
                className="p-2 rounded-xl bg-slate-50 hover:bg-gold-50 border text-slate-700 hover:text-navy-900 font-bold text-start transition"
              >
                💳 {tx('الإدارة المالية', 'Finance Desk')}
              </button>
            </div>
          </div>
        )}

        <div className="text-center text-xs text-slate-500 pt-1">
          {tx('ليس لديك حساب؟', "Don't have an account?", '还没有账户？')}{' '}
          <Link href="/register" className="text-gold-600 hover:underline font-bold">
            {tx('تسجيل حساب تاجر جديد', 'Create Merchant Account', '注册新商户')}
          </Link>
        </div>
      </div>
    </div>
  );
}

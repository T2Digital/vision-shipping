'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ship, User, Phone, Mail, Building, Lock, AlertCircle, Sparkles } from 'lucide-react';
import { signInWithGoogleFirebase, isFirebaseConfigured } from '@/lib/firebase';
import { useTranslation } from '@/lib/i18n';

const MaritimeNetworkBg3D = dynamic(() => import('@/components/three/MaritimeNetworkBg3D'), {
  ssr: false,
});

export default function RegisterPage() {
  const router = useRouter();
  const { tx, isRTL } = useTranslation();
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth?action=register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          company,
          email,
          phone,
          whatsapp: whatsapp || phone,
          password,
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        localStorage.setItem('vision_user', JSON.stringify(data.user));
        window.dispatchEvent(new Event('vision-auth-change'));
        router.push('/portal');
      } else {
        setErrorMsg(data.error || tx('فشل تسجيل الحساب', 'Registration failed'));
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
            setErrorMsg(fbResult.error || tx('تم إلغاء التسجيل عبر Google', 'Google sign-up cancelled'));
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
        oauthName = name || tx('تاجر فيجن (Google)', 'Vision Merchant (Google)');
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
        setErrorMsg(data.error || tx('فشل التسجيل عبر Google', 'Google sign-up failed'));
      }
    } catch (err: any) {
      setErrorMsg(err.message || tx('حدث خطأ أثناء الاتصال بمزود الخدمة', 'OAuth connection error'));
    } finally {
      setOauthLoading(null);
    }
  };

  return (
    <div className="relative min-h-[88vh] flex items-center justify-center px-4 py-12 overflow-hidden bg-gradient-to-br from-navy-950 via-[#071529] to-navy-950">
      <MaritimeNetworkBg3D variant="emerald" />

      <div className="relative z-10 max-w-lg w-full bg-white/95 backdrop-blur-2xl rounded-3xl p-7 sm:p-8 shadow-2xl border border-gold-500/30 space-y-6">
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-navy-950 to-navy-800 text-gold-400 border border-gold-500/40 flex items-center justify-center mx-auto mb-3 shadow-gold-glow">
            <Ship className="w-7 h-7" />
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-600 uppercase tracking-wider mb-1">
            <Sparkles className="w-3 h-3" />
            <span>{tx('إصدار كود تخزين VIP فوري', 'INSTANT VIP SHIPPING MARK')}</span>
          </span>
          <h1 className="text-2xl font-black text-navy-950">
            {tx('تسجيل حساب تاجر جديد', 'Create Merchant Account', '注册新商户账户')}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {tx(
              'ابدأ استيراد وشحن بضاعتك من الصين إلى مصر والسعودية والإمارات',
              'Start sourcing & shipping cargo from China to Egypt, Saudi Arabia & UAE',
              '开启从中国到埃及、沙特和阿联酋的直采与海运'
            )}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Google One-Click Registration */}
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
                ? tx('جاري التسجيل بـ Google...', 'Connecting to Google...')
                : tx('تسجيل سريع باستخدام حساب Google', 'Sign Up with Google', '使用 Google 快速注册')}
            </span>
          </button>
        </div>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-slate-200"></div>
          <span className="flex-shrink mx-4 text-slate-400 text-xs font-bold">
            {tx('أو البيانات التقليدية', 'or fill merchant details', '或填写商户资料')}
          </span>
          <div className="flex-grow border-t border-slate-200"></div>
        </div>

        <form onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tx('الاسم الكامل *', 'Full Name *', '姓名 *')}
              </label>
              <div className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden">
                <span className="p-3 text-slate-400">
                  <User className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={tx('محمد أحمد', 'Mohamed Ahmed')}
                  className="w-full py-2.5 px-1 bg-transparent text-sm font-semibold outline-none text-navy-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tx('اسم المؤسسة أو الشركة', 'Company Name', '公司名称')}
              </label>
              <div className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden">
                <span className="p-3 text-slate-400">
                  <Building className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder={tx('شركة الأهرام للتجارة', 'Al-Ahram Trading Co.')}
                  className="w-full py-2.5 px-1 bg-transparent text-sm font-semibold outline-none text-navy-950"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tx('البريد الإلكتروني *', 'Email Address *', '电子邮箱 *')}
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
                placeholder="trade@example.com"
                className="w-full py-2.5 px-2 bg-transparent text-sm font-semibold outline-none text-navy-950"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tx('رقم الهاتف *', 'Mobile Phone *', '手机号码 *')}
              </label>
              <div
                dir="ltr"
                className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden"
              >
                <span className="p-3 text-slate-400">
                  <Phone className="w-4 h-4" />
                </span>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+201012345678"
                  className="w-full py-2.5 px-2 bg-transparent text-sm font-semibold outline-none text-navy-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tx('رقم واتساب للإشعارات', 'WhatsApp for Alerts', 'WhatsApp 号码')}
              </label>
              <div
                dir="ltr"
                className="flex items-center border rounded-xl bg-slate-50 focus-within:border-gold-500 overflow-hidden"
              >
                <span className="p-3 text-slate-400">
                  <Phone className="w-4 h-4 text-emerald-500" />
                </span>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+201012345678"
                  className="w-full py-2.5 px-2 bg-transparent text-sm font-semibold outline-none text-navy-950"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tx('كلمة المرور *', 'Password *', '密码 *')}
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tx('6 أحرف أو أرقام على الأقل', 'At least 6 characters')}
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
              ? tx('جاري إنشاء الحساب...', 'Creating account...', '正在创建...')
              : tx(`تأكيد التسجيل وبدء الاستيراد ${isRTL ? '⬅' : '➔'}`, `Create Account & Start Importing ➔`)}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 pt-1">
          {tx('لديك حساب بالفعل؟', 'Already have an account?', '已有账户？')}{' '}
          <Link href="/login" className="text-gold-600 hover:underline font-bold">
            {tx('تسجيل الدخول', 'Sign In', '登录')}
          </Link>
        </div>
      </div>
    </div>
  );
}

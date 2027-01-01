'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Ship,
  Calculator,
  Search,
  Package,
  ShieldCheck,
  Globe,
  Bell,
  Menu,
  X,
  User,
  Phone,
  Check,
  Home,
  LogOut,
  ShoppingBag,
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import VisionShipLogo from '@/components/ui/VisionShipLogo';
import {
  ModernHomeIcon,
  ModernMarketIcon,
  ModernQuoteIcon,
  ModernRadarTrackIcon,
  ModernPortalCubeIcon,
  ModernErpShieldIcon,
} from '@/components/ui/ModernIcons';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t, tx, foreignLangCode } = useTranslation();

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  const syncUserFromStorage = useCallback(() => {
    const savedUser = localStorage.getItem('vision_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch {
        setCurrentUser(null);
      }
    } else {
      setCurrentUser(null);
    }
  }, []);

  // Re-sync auth state immediately on every route transition & custom auth event
  useEffect(() => {
    syncUserFromStorage();
  }, [pathname, syncUserFromStorage]);

  useEffect(() => {
    window.addEventListener('storage', syncUserFromStorage);
    window.addEventListener('vision-auth-change', syncUserFromStorage);

    const fetchNotifications = async () => {
      try {
        const res = await fetch('/api/notifications');
        const data = await res.json();
        if (data.success) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {}
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 25000);
    return () => {
      window.removeEventListener('storage', syncUserFromStorage);
      window.removeEventListener('vision-auth-change', syncUserFromStorage);
      clearInterval(interval);
    };
  }, [syncUserFromStorage]);

  const handleLogout = async () => {
    await fetch('/api/auth?action=logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('vision_user');
    setCurrentUser(null);
    window.dispatchEvent(new Event('vision-auth-change'));
    router.push('/login');
  };

  const handleMarkAllRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true, userId: currentUser?.id }),
      });
      setUnreadCount(0);
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
    } catch {}
  };

  const isStaff =
    currentUser && ['ADMIN', 'PRICING', 'OPERATIONS', 'FINANCE'].includes(currentUser.role);

  const navLinks = [
    { href: '/', label: tx('الرئيسية', 'Home', '首页'), icon: ModernHomeIcon },
    {
      href: '/market',
      label: tx('متجر المصانع', 'Factory Market', '认证工厂商城'),
      icon: ModernMarketIcon,
      badge: '3D',
    },
    { href: '/schedules', label: tx('مواعيد الإبحار', 'Schedules', '船期表'), icon: ModernRadarTrackIcon },
    { href: '/quote', label: tx('طلب تسعير', 'Get Quote', '申请报价'), icon: ModernQuoteIcon },
    { href: '/track', label: tx('تتبع شحنتك', 'Track Cargo', '货物追踪'), icon: ModernRadarTrackIcon },
    ...(currentUser
      ? [{ href: '/portal', label: tx('بوابتي', 'My Portal', '客户中心'), icon: ModernPortalCubeIcon }]
      : []),
    ...(isStaff
      ? [
          {
            href: '/admin',
            label: tx('الإدارة', 'ERP Admin', '管理后台'),
            icon: ModernErpShieldIcon,
            badge: 'ERP',
          },
        ]
      : []),
  ];

  return (
    <>
      {/* Top Bar - Desktop Only (Luminous Royal Blue) */}
      <div className="hidden lg:block bg-gradient-to-r from-[#061A3E] via-[#0B2E6B] to-[#061A3E] text-sky-100 text-xs py-1.5 px-6 border-b border-sky-400/25 relative z-30">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-gold-300 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>
                {tx(
                  'خط التجارة والملاحة المباشر: الصين ➔ مصر • السعودية • الإمارات',
                  'Direct Trade & Maritime Line: China ➔ Egypt • Saudi Arabia • UAE',
                  '中东直航专线：中国 ➔ 埃及 • 沙特 • 阿联酋'
                )}
              </span>
            </span>
            <span className="text-navy-700">|</span>
            <span className="flex items-center gap-1.5 text-slate-400">
              <Phone className="w-3.5 h-3.5 text-gold-400" />
              <span className="ltr-num">+20 100 000 0001</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {foreignLangCode && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-bold">
                Auto ({foreignLangCode.toUpperCase()})
              </span>
            )}
            <div
              dir="ltr"
              className="flex items-center gap-1 text-slate-300 bg-navy-900/90 px-2 py-0.5 rounded-full border border-gold-500/25 text-[11px]"
            >
              <Globe className="w-3.5 h-3.5 text-gold-400 mr-0.5" />
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2 py-0.5 rounded-full transition ${
                  lang === 'ar' && !foreignLangCode
                    ? 'bg-gradient-to-r from-gold-500 to-gold-300 text-navy-950 font-black'
                    : 'hover:text-white'
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded-full transition ${
                  lang === 'en' && !foreignLangCode
                    ? 'bg-gradient-to-r from-gold-500 to-gold-300 text-navy-950 font-black'
                    : 'hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('zh')}
                className={`px-2 py-0.5 rounded-full transition ${
                  lang === 'zh' && !foreignLangCode
                    ? 'bg-gradient-to-r from-gold-500 to-gold-300 text-navy-950 font-black'
                    : 'hover:text-white'
                }`}
              >
                中文
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Luminous Royal-Blue Glass Header (z-30 so z-[90] drawers & modals always overlay cleanly!) */}
      <header className="sticky top-0 z-30 luminous-blue-bar backdrop-blur-2xl border-b text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20 gap-2">
            {/* Brand Logo - Sleek Golden Ocean-Liner Prow + Strictly LTR Wordmark */}
            <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
              <VisionShipLogo className="w-11 h-10 sm:w-13 sm:h-11 group-hover:scale-105 transition-transform" />
              <div>
                <div dir="ltr" className="flex items-center gap-1.5 leading-none">
                  <span className="text-base sm:text-xl font-black tracking-tight text-white">
                    VISION
                  </span>
                  <span className="text-base sm:text-xl font-black gold-foil-text">
                    SHIPPING
                  </span>
                </div>
                <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium mt-0.5 hidden xl:block">
                  {tx(
                    'التجارة والشحن البحري • الصين ➔ الشرق الأوسط',
                    'Global Trade & Maritime Logistics',
                    '远景国际海运与供应链'
                  )}
                </p>
              </div>
            </Link>

            {/* Desktop Navigation Links (xl & lg responsive without wrapping/collision) */}
            <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 bg-[#082456]/80 p-1 rounded-2xl border border-sky-400/25 shadow-inner min-w-0">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-[11px] xl:text-xs font-bold whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-gold-500 to-gold-300 text-navy-950 shadow-md font-black'
                        : 'text-slate-200 hover:text-white hover:bg-navy-800/80'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-navy-950' : 'text-gold-400'}`} />
                    <span>{link.label}</span>
                    {link.badge && (
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-mono font-black ${
                          isActive ? 'bg-navy-950 text-gold-300' : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        }`}
                      >
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* Language Switcher moved into Mobile Drawer to keep mobile top bar ultra-clean & calm */}
              <div
                dir="ltr"
                className="hidden sm:flex lg:hidden items-center bg-navy-900/90 border border-gold-500/25 rounded-xl p-0.5 text-[10px] font-bold"
              >
                <button
                  type="button"
                  onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                  className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-gold-500 to-gold-300 text-navy-950 font-black"
                >
                  {lang === 'ar' ? 'EN' : 'عربي'}
                </button>
              </div>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                  className="p-2 sm:p-2.5 rounded-xl bg-navy-900 hover:bg-navy-800 border border-navy-800 text-slate-200 relative transition active:scale-95"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-gold-400" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-red-500 text-white font-bold text-[9px] sm:text-[10px] rounded-full flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifDropdownOpen && (
                  <div className="absolute end-0 mt-2 w-72 sm:w-96 dark-sapphire-glass-strong text-white rounded-2xl shadow-2xl border border-sky-400/30 p-4 z-50 animate-slideDown">
                    <div className="flex items-center justify-between border-b border-sky-400/20 pb-2.5 mb-3">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-gold-400" />
                        <h4 className="font-bold text-sm text-white">{t('notifications')}</h4>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs text-gold-400 hover:text-gold-300 font-semibold flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {t('markAllRead')}
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {notifications.length > 0 ? (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-2.5 rounded-xl text-xs transition border ${
                              n.isRead
                                ? 'bg-[#061838]/75 border-sky-400/15 text-slate-300'
                                : 'bg-gold-500/15 border-gold-400/40 text-white font-medium'
                            }`}
                          >
                            <div className="font-bold text-white flex items-center justify-between gap-2">
                              <span className="truncate">{n.title}</span>
                              <span className="text-[10px] text-sky-300/80 font-mono shrink-0">
                                {new Date(n.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 mt-0.5">{n.message}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-xs text-slate-400 py-6">{t('noNotifications')}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Authenticated User Pill or Login CTA */}
              {currentUser ? (
                <div className="hidden sm:flex items-center gap-1.5">
                  <Link
                    href={isStaff ? '/admin' : '/portal'}
                    className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 bg-navy-900 hover:bg-navy-800 border border-gold-500/30 rounded-xl transition text-xs font-bold text-gold-300"
                  >
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950 flex items-center justify-center font-black text-xs shrink-0">
                      {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="hidden xl:inline-block max-w-[140px] truncate">
                      {String(currentUser.name || '').split(' - ')[0]}
                    </span>
                  </Link>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="hidden sm:flex p-2 bg-navy-900 hover:bg-red-950/60 border border-navy-800 text-slate-300 hover:text-red-300 rounded-xl transition"
                    title={tx('تسجيل الخروج', 'Sign Out', '退出登录')}
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="hidden sm:flex py-2 px-4 bg-gradient-to-r from-gold-500 to-gold-300 hover:from-gold-400 hover:to-gold-200 text-navy-950 font-black text-xs rounded-xl transition shadow-gold-glow items-center gap-1.5 active:scale-95 whitespace-nowrap"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{tx('دخول', 'Sign In', '登录')}</span>
                </Link>
              )}

              {/* Mobile / Tablet Drawer Toggle */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl bg-navy-900 border border-navy-800 text-slate-200 active:scale-95 shrink-0"
                aria-label="Menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5 text-gold-400" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile/Tablet Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-navy-950 border-b border-navy-800 px-4 pt-3 pb-6 space-y-2 animate-fadeIn shadow-2xl">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-gold-500 to-gold-300 text-navy-950 font-black shadow-lg'
                      : 'text-slate-200 hover:bg-navy-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-navy-950' : 'text-gold-400'}`} />
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="bg-navy-900 text-gold-400 border border-gold-500/30 text-[10px] px-2 py-0.5 rounded-full font-mono">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
            {/* Mobile / Tablet Language & Quick Links inside Drawer */}
            <div className="pt-3 mt-2 border-t border-sky-400/20 flex items-center justify-between gap-2">
              <div dir="ltr" className="flex items-center gap-1 bg-navy-900 p-1 rounded-xl border border-gold-500/25 text-xs">
                {(['ar', 'en', 'zh'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      setLang(code);
                      setMobileMenuOpen(false);
                    }}
                    className={`px-3 py-1 rounded-lg font-bold transition ${
                      lang === code ? 'bg-gold-400 text-navy-950 font-black' : 'text-slate-300'
                    }`}
                  >
                    {code === 'ar' ? 'عربي' : code === 'en' ? 'EN' : '中文'}
                  </button>
                ))}
              </div>
              {currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-red-950/60 border border-red-400/30 text-red-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{tx('خروج', 'Logout')}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom App Dock (Luminous Royal Blue) */}
      <nav
        aria-label="Mobile Navigation Dock"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 luminous-blue-bar backdrop-blur-2xl border-t px-2 pt-1 pb-[calc(env(safe-area-inset-bottom,0px)+8px)]"
      >
        <div className="max-w-md mx-auto flex items-center justify-around relative">
          <Link
            href="/"
            className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
              pathname === '/' ? 'text-gold-400 font-black' : 'text-slate-400'
            }`}
          >
            <ModernHomeIcon className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">{tx('الرئيسية', 'Home', '首页')}</span>
          </Link>

          <Link
            href="/market"
            className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
              pathname === '/market' ? 'text-gold-400 font-black' : 'text-slate-300'
            }`}
          >
            <ModernMarketIcon className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">{tx('المتجر', 'Market', '商城')}</span>
          </Link>

          <div className="relative -top-3 flex flex-col items-center">
            <Link
              href="/quote"
              className="w-12 h-12 rounded-full bg-gradient-to-tr from-gold-500 via-gold-300 to-amber-400 text-navy-950 flex items-center justify-center shadow-gold-glow border-[3px] border-navy-950 transition-transform active:scale-90"
            >
              <Calculator className="w-5 h-5 stroke-[2.5]" />
            </Link>
            <span className="text-[10px] font-black text-gold-300 mt-0.5">
              {tx('طلب شحنة', 'Quote', '报价')}
            </span>
          </div>

          <Link
            href="/track"
            className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
              pathname === '/track' ? 'text-gold-400 font-black' : 'text-slate-300'
            }`}
          >
            <ModernRadarTrackIcon className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">{tx('تتبع', 'Track', '追踪')}</span>
          </Link>

          <Link
            href={isStaff ? '/admin' : currentUser ? '/portal' : '/login'}
            className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
              pathname === '/portal' || pathname === '/login' || pathname === '/admin'
                ? 'text-gold-400 font-black'
                : 'text-slate-400'
            }`}
          >
            {isStaff ? (
              <ModernErpShieldIcon className="w-5 h-5" />
            ) : currentUser ? (
              <ModernPortalCubeIcon className="w-5 h-5" />
            ) : (
              <User className="w-5 h-5" />
            )}
            <span className="text-[10px] mt-0.5">
              {isStaff
                ? tx('الإدارة', 'ERP', '后台')
                : currentUser
                ? tx('حسابي', 'Portal', '我的')
                : tx('دخول', 'Login', '登录')}
            </span>
          </Link>
        </div>
      </nav>
    </>
  );
}

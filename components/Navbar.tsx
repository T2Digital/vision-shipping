'use client';

import React, { useState, useEffect } from 'react';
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
  ChevronDown
} from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useTranslation();
  
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  useEffect(() => {
    // Check localStorage for logged-in user
    const savedUser = localStorage.getItem('vision_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        console.error(e);
      }
    }

    // Fetch notifications
    const fetchNotifications = async () => {
      try {
        const res = await fetch('/api/notifications');
        const data = await res.json();
        if (data.success) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch (e) {
        console.error(e);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 25000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('vision_user');
    setCurrentUser(null);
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
    } catch (e) {
      console.error(e);
    }
  };

  const isStaff = currentUser && ['ADMIN', 'PRICING', 'OPERATIONS', 'FINANCE'].includes(currentUser.role);

  // Dynamic Navigation Links
  const navLinks = [
    { href: '/', label: t('navHome'), icon: Home },
    { href: '/quote', label: t('navQuote'), icon: Calculator },
    { href: '/track', label: t('navTrack'), icon: Search },
    ...(currentUser ? [{ href: '/portal', label: t('navPortal'), icon: Package }] : []),
    ...(isStaff ? [{ href: '/admin', label: t('navAdmin'), icon: ShieldCheck, badge: t('navStaff') }] : []),
  ];

  return (
    <>
      {/* Top Bar - Desktop Only (Hidden on Mobile to save screen space) */}
      <div className="hidden md:block bg-navy-950 text-slate-300 text-xs py-1.5 px-4 border-b border-navy-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-gold-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              خط الشحن البحري المباشر: الصين 🇨🇳 ➔ مصر 🇪🇬
            </span>
            <span className="text-slate-600">|</span>
            <span className="flex items-center gap-1 text-slate-400">
              <Phone className="w-3.5 h-3.5 text-gold-400" />
              خدمة العملاء: +20 100 000 0001
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Language Selector */}
            <div className="flex items-center gap-1 text-slate-300 bg-navy-900 px-2 py-0.5 rounded-full border border-navy-700 shadow-inner text-[11px]">
              <Globe className="w-3.5 h-3.5 text-gold-400" />
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2 py-0.5 rounded-full transition ${lang === 'ar' ? 'bg-gold-500 text-navy-950 font-black' : 'hover:text-white'}`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded-full transition ${lang === 'en' ? 'bg-gold-500 text-navy-950 font-black' : 'hover:text-white'}`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('zh')}
                className={`px-2 py-0.5 rounded-full transition ${lang === 'zh' ? 'bg-gold-500 text-navy-950 font-black' : 'hover:text-white'}`}
              >
                中文
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main App Bar - Ultra Clean & Mobile Optimized */}
      <header className="sticky top-0 z-40 bg-navy-950/95 backdrop-blur-xl border-b border-navy-800 shadow-lg text-white">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-gold-400 via-amber-500 to-gold-600 flex items-center justify-center shadow-lg shadow-gold-500/20 group-hover:scale-105 transition-transform">
                <Ship className="w-5 h-5 sm:w-7 sm:h-7 text-navy-950" />
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1">
                  <span className="text-base sm:text-xl font-black tracking-tight text-white">VISION</span>
                  <span className="text-base sm:text-xl font-black text-gold-400">SHIPPING</span>
                </div>
                <p className="text-[9px] sm:text-[11px] text-slate-300 tracking-wider font-medium hidden xs:block">
                  منصة الشحن البحري • الصين ➔ مصر
                </p>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1 bg-navy-900/60 p-1.5 rounded-2xl border border-navy-800">
              {navLinks.map((link) => {
                const Icon = link.icon;
                const isActive = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-gold-500 text-navy-950 shadow-md font-bold'
                        : 'text-slate-200 hover:text-white hover:bg-navy-800'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${isActive ? 'text-navy-950' : 'text-gold-400'}`} />
                    <span>{link.label}</span>
                    {link.badge && (
                      <span className="bg-emerald-500 text-white text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">
                        {link.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Header Right Actions */}
            <div className="flex items-center gap-1.5 sm:gap-3">
              {/* Compact Mobile Language Switcher */}
              <div className="md:hidden flex items-center bg-navy-900/80 border border-navy-800 rounded-xl p-0.5 text-[10px] font-bold">
                <button
                  onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
                  className="px-2 py-1 rounded-lg bg-gold-500 text-navy-950"
                >
                  {lang === 'ar' ? 'EN' : 'العربية'}
                </button>
              </div>

              {/* Notification Bell */}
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

                {/* Notifications Dropdown */}
                {notifDropdownOpen && (
                  <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-72 sm:w-96 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-scaleIn">
                    <div className="flex items-center justify-between border-b pb-2 mb-3">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-gold-600" />
                        <h4 className="font-bold text-sm text-navy-950">{t('notifications')}</h4>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs text-gold-600 hover:underline font-semibold flex items-center gap-1"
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
                              n.isRead ? 'bg-slate-50 border-slate-100 text-slate-600' : 'bg-gold-50/50 border-gold-200 text-navy-950 font-medium'
                            }`}
                          >
                            <div className="font-bold text-navy-950 flex items-center justify-between">
                              <span>{n.title}</span>
                              <span className="text-[10px] text-slate-400 font-normal">
                                {new Date(n.createdAt).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5">{n.message}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-xs text-slate-400 py-6">{t('noNotifications')}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile or Login Button */}
              {currentUser ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/portal"
                    className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-2 bg-navy-900 hover:bg-navy-800 border border-navy-800 rounded-xl transition text-xs font-bold text-gold-400"
                  >
                    <div className="w-7 h-7 rounded-lg bg-gold-500 text-navy-950 flex items-center justify-center font-bold text-xs shrink-0">
                      {currentUser.name ? currentUser.name.charAt(0) : 'U'}
                    </div>
                    <span className="hidden sm:inline-block max-w-[100px] truncate">{currentUser.name}</span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="hidden sm:flex p-2 bg-navy-900 hover:bg-navy-800 border border-navy-800 text-slate-300 rounded-xl transition"
                    title="تسجيل الخروج"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="py-1.5 px-3 sm:py-2 sm:px-4 bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-black text-xs sm:text-sm rounded-xl transition shadow-md flex items-center gap-1.5 active:scale-95"
                >
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>دخول</span>
                </Link>
              )}

              {/* Mobile Menu Toggle Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 rounded-xl bg-navy-900 border border-navy-800 text-slate-200 active:scale-95"
                aria-label="القائمة"
              >
                {mobileMenuOpen ? <X className="w-5 h-5 text-gold-400" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu Sheet */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-navy-950/98 border-b border-navy-800 px-4 pt-3 pb-6 space-y-2 animate-fadeIn shadow-2xl">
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
                      ? 'bg-gold-500 text-navy-950 shadow-lg'
                      : 'text-slate-200 hover:bg-navy-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-navy-950' : 'text-gold-400'}`} />
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="bg-emerald-500 text-white text-[10px] px-2 py-0.5 rounded-full font-mono">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {/* Direct WhatsApp Call link in Mobile Drawer */}
            <div className="pt-2 border-t border-navy-800 flex items-center justify-between px-2 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                متاحون الآن على واتساب
              </span>
              <a
                href="https://wa.me/201000000001"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-400 font-bold hover:underline"
              >
                محادثة فورية 💬
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 📱 Mobile Bottom App Bar (Native App Dock with Elevated Center FAB) */}
      {/* ========================================================================= */}
      <nav 
        aria-label="شريط التنقل السفلي للهواتف" 
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-navy-950/95 backdrop-blur-2xl border-t border-navy-800/80 px-2 pt-1 pb-[calc(env(safe-area-inset-bottom,0px)+8px)] shadow-2xl"
      >
        <div className="max-w-md mx-auto flex items-center justify-around relative">
          {/* Tab 1: Home */}
          <Link
            href="/"
            className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
              pathname === '/' ? 'text-gold-400 font-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className={`p-1 rounded-xl transition ${pathname === '/' ? 'bg-gold-500/15' : ''}`}>
              <Home className="w-5 h-5" />
            </div>
            <span className="text-[10px] tracking-tight mt-0.5">الرئيسية</span>
          </Link>

          {/* Tab 2: Track */}
          <Link
            href="/track"
            className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
              pathname === '/track' ? 'text-gold-400 font-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className={`p-1 rounded-xl transition ${pathname === '/track' ? 'bg-gold-500/15' : ''}`}>
              <Search className="w-5 h-5" />
            </div>
            <span className="text-[10px] tracking-tight mt-0.5">تتبع</span>
          </Link>

          {/* Center Elevated Floating Action Button (FAB): Request Quote */}
          <div className="relative -top-5 flex flex-col items-center">
            <Link
              href="/quote"
              className="w-14 h-14 rounded-full bg-gradient-to-tr from-gold-500 via-amber-400 to-gold-300 text-navy-950 flex items-center justify-center shadow-xl shadow-gold-500/40 border-[3.5px] border-navy-950 transition-transform active:scale-90 hover:scale-105"
              aria-label="طلب عرض سعر جديد"
            >
              <Calculator className="w-6 h-6 stroke-[2.5]" />
            </Link>
            <span className="text-[10px] font-black text-gold-400 tracking-tight mt-1">
              طلب شحنة
            </span>
          </div>

          {/* Tab 4: Portal */}
          <Link
            href={currentUser ? '/portal' : '/login'}
            className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
              pathname === '/portal' ? 'text-gold-400 font-black' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className={`p-1 rounded-xl transition ${pathname === '/portal' ? 'bg-gold-500/15' : ''}`}>
              <Package className="w-5 h-5" />
            </div>
            <span className="text-[10px] tracking-tight mt-0.5">شحناتي</span>
          </Link>

          {/* Tab 5: Admin or Profile */}
          {isStaff ? (
            <Link
              href="/admin"
              className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
                pathname === '/admin' ? 'text-gold-400 font-black' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className={`p-1 rounded-xl transition ${pathname === '/admin' ? 'bg-gold-500/15' : ''}`}>
                <ShieldCheck className="w-5 h-5 text-gold-400" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5">الإدارة</span>
            </Link>
          ) : (
            <Link
              href={currentUser ? '/portal' : '/login'}
              className={`flex flex-col items-center justify-center w-16 py-1 transition-all active:scale-90 ${
                pathname === '/login' ? 'text-gold-400 font-black' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className={`p-1 rounded-xl transition ${pathname === '/login' ? 'bg-gold-500/15' : ''}`}>
                <User className="w-5 h-5" />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5">
                {currentUser ? 'حسابي' : 'دخول'}
              </span>
            </Link>
          )}
        </div>
      </nav>
    </>
  );
}

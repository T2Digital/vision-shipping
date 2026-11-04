'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Ship, 
  Calculator, 
  Search, 
  User, 
  ShieldCheck, 
  Globe, 
  Menu, 
  X,
  Phone,
  Package,
  Home,
  Bell,
  LogOut,
  Check
} from 'lucide-react';
import { useTranslation, Language } from '@/lib/i18n';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang, t } = useTranslation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auth state
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Notifications state
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);

  useEffect(() => {
    // Check logged in user from localStorage
    const savedUser = localStorage.getItem('vision_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        console.error(e);
      }
    }

    // Fetch initial notifications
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
    const interval = setInterval(fetchNotifications, 20000);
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

  // Dynamic Navigation Links strictly based on role
  const navLinks = [
    { href: '/', label: t('navHome'), icon: Home },
    { href: '/quote', label: t('navQuote'), icon: Calculator },
    { href: '/track', label: t('navTrack'), icon: Search },
    ...(currentUser ? [{ href: '/portal', label: t('navPortal'), icon: Package }] : []),
    ...(isStaff ? [{ href: '/admin', label: t('navAdmin'), icon: ShieldCheck, badge: t('navStaff') }] : []),
  ];

  return (
    <>
      {/* Top Bar for contact info & language */}
      <div className="bg-navy-950 text-slate-300 text-xs py-1.5 px-4 border-b border-navy-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-gold-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              {t('directLine')}
            </span>
            <span className="hidden sm:inline-block text-slate-400">|</span>
            <span className="hidden sm:flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-gold-400" />
              {t('customerSupport')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Language Selector */}
            <div className="flex items-center gap-1 text-slate-300 bg-navy-900 px-2.5 py-0.5 rounded-full border border-navy-700 shadow-inner">
              <Globe className="w-3.5 h-3.5 text-gold-400" />
              <button 
                type="button"
                onClick={() => setLang('ar')} 
                className={`px-1.5 rounded transition ${lang === 'ar' ? 'bg-gold-500 text-navy-950 font-bold' : 'hover:text-white'}`}>
                العربية
              </button>
              <span className="text-slate-600">/</span>
              <button 
                type="button"
                onClick={() => setLang('en')} 
                className={`px-1.5 rounded transition ${lang === 'en' ? 'bg-gold-500 text-navy-950 font-bold' : 'hover:text-white'}`}>
                EN
              </button>
              <span className="text-slate-600">/</span>
              <button 
                type="button"
                onClick={() => setLang('zh')} 
                className={`px-1.5 rounded transition ${lang === 'zh' ? 'bg-gold-500 text-navy-950 font-bold' : 'hover:text-white'}`}>
                中文
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <header className="sticky top-0 z-40 bg-navy-900/95 backdrop-blur-md border-b border-navy-800 shadow-lg text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-400 to-amber-600 flex items-center justify-center shadow-lg shadow-gold-500/20 group-hover:scale-105 transition-transform">
                <Ship className="w-7 h-7 text-navy-950" />
              </div>
              <div className="text-right">
                <div className="flex items-center gap-1.5">
                  <span className="text-xl font-black tracking-tight text-white">VISION</span>
                  <span className="text-xl font-black text-gold-400">SHIPPING</span>
                </div>
                <p className="text-[11px] text-slate-300 tracking-wider font-medium">
                  {t('brandTagline')}
                </p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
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
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Notification Bell with Badge */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
                  className="p-2.5 rounded-xl bg-navy-800 hover:bg-navy-700 text-slate-200 relative transition"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5 text-gold-400" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white font-bold text-[10px] rounded-full flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown */}
                {notifDropdownOpen && (
                  <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-80 sm:w-96 bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-scaleIn">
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
                            className={`p-3 rounded-xl border text-xs transition ${
                              n.isRead ? 'bg-slate-50 border-slate-200 opacity-75' : 'bg-amber-50/70 border-gold-300 font-semibold'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-1">
                              <strong className="text-navy-950 text-xs">{n.title}</strong>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-slate-600 mt-1 leading-relaxed text-[11px]">{n.message}</p>
                            {n.link && (
                              <Link
                                href={n.link}
                                onClick={() => setNotifDropdownOpen(false)}
                                className="text-gold-700 hover:underline text-[10px] font-bold mt-1.5 flex items-center gap-1"
                              >
                                <span>عرض التفاصيل</span>
                                <span>➔</span>
                              </Link>
                            )}
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-xs text-slate-400 py-6">{t('noNotifications')}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Account / Login State */}
              {currentUser ? (
                <div className="flex items-center gap-2">
                  <Link
                    href="/portal"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-navy-800 hover:bg-navy-700 border border-navy-700 text-xs font-bold text-gold-400"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline-block truncate max-w-[100px]">{currentUser.name}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    title={t('navLogout')}
                    className="p-2 rounded-xl bg-navy-800 hover:bg-red-950 hover:text-red-400 text-slate-400 transition"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-gold-500 to-amber-500 hover:from-gold-400 hover:to-amber-400 text-navy-950 font-bold text-xs shadow-md transition"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{t('navLogin')}</span>
                </Link>
              )}

              {/* Mobile Menu Hamburger */}
              <div className="flex md:hidden">
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-2 rounded-lg bg-navy-800 text-slate-300 hover:text-white focus:outline-none"
                >
                  {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-navy-950 border-b border-navy-800 px-4 pt-3 pb-6 space-y-2 animate-fadeIn">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-base font-semibold ${
                    isActive
                      ? 'bg-gold-500 text-navy-950 font-bold'
                      : 'text-slate-200 hover:bg-navy-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${isActive ? 'text-navy-950' : 'text-gold-400'}`} />
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="bg-emerald-500 text-white text-xs px-2 py-0.5 rounded font-mono">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar (PWA Style) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-navy-950/95 backdrop-blur-lg border-t border-navy-800 py-2 px-3 flex items-center justify-around text-slate-400 shadow-2xl mobile-safe-area">
        <Link 
          href="/" 
          className={`flex flex-col items-center gap-1 text-xs ${pathname === '/' ? 'text-gold-400 font-bold' : 'hover:text-slate-200'}`}>
          <Home className="w-5 h-5" />
          <span>{t('navHome')}</span>
        </Link>
        <Link 
          href="/portal" 
          className={`flex flex-col items-center gap-1 text-xs ${pathname === '/portal' ? 'text-gold-400 font-bold' : 'hover:text-slate-200'}`}>
          <Package className="w-5 h-5" />
          <span>{t('navPortal')}</span>
        </Link>
        <Link 
          href="/quote" 
          className="flex flex-col items-center -mt-6">
          <div className="w-12 h-12 rounded-full bg-gradient-to-r from-gold-500 to-amber-500 text-navy-950 flex items-center justify-center shadow-lg shadow-gold-500/40 border-4 border-navy-950">
            <Calculator className="w-6 h-6" />
          </div>
          <span className="text-[11px] font-bold text-gold-400 mt-1">{t('navQuote')}</span>
        </Link>
        <Link 
          href="/track" 
          className={`flex flex-col items-center gap-1 text-xs ${pathname === '/track' ? 'text-gold-400 font-bold' : 'hover:text-slate-200'}`}>
          <Search className="w-5 h-5" />
          <span>{t('navTrack')}</span>
        </Link>
        {isStaff ? (
          <Link 
            href="/admin" 
            className={`flex flex-col items-center gap-1 text-xs ${pathname === '/admin' ? 'text-gold-400 font-bold' : 'hover:text-slate-200'}`}>
            <ShieldCheck className="w-5 h-5 text-gold-400" />
            <span>{t('navAdmin')}</span>
          </Link>
        ) : (
          <Link 
            href={currentUser ? '/portal' : '/login'} 
            className={`flex flex-col items-center gap-1 text-xs ${pathname === '/login' || pathname === '/portal' ? 'text-gold-400 font-bold' : 'hover:text-slate-200'}`}>
            <User className="w-5 h-5" />
            <span>{currentUser ? t('navPortal') : t('login')}</span>
          </Link>
        )}
      </div>
    </>
  );
}

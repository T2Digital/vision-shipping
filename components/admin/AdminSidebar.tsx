'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, LogOut, Ship, X } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';

export interface AdminNavModuleItem {
  id: string;
  label: string;
  icon: any;
  badge?: number;
}

interface AdminSidebarProps {
  isRTL: boolean;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  currentUser: any;
  role: string;
  navModules: AdminNavModuleItem[];
  activeModule: string;
  onSelectModule: (id: any) => void;
  onLogout: () => void;
}

export default function AdminSidebar({
  isRTL,
  sidebarOpen,
  setSidebarOpen,
  currentUser,
  role,
  navModules,
  activeModule,
  onSelectModule,
  onLogout,
}: AdminSidebarProps) {
  const { tx } = useTranslation();

  return (
    <aside
      className={`fixed inset-y-0 ${
        isRTL ? 'right-0 border-l' : 'left-0 border-r'
      } z-50 w-72 luminous-blue-bar text-white border-sky-400/25 flex flex-col justify-between transition-transform duration-300 lg:static lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : isRTL ? 'translate-x-full' : '-translate-x-full'
      }`}
    >
      <div className="p-5 space-y-6 overflow-y-auto">
        {/* Brand Logo */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3" dir="ltr">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-gold-400 to-amber-600 text-navy-950 flex items-center justify-center shadow-lg">
              <Ship className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-base tracking-tight">
                VISION <span className="text-gold-400">ERP</span>
              </div>
              <span className="text-[10px] text-slate-400 block">
                {tx('نظام القيادة والتشغيل الموحد', 'Enterprise Command Suite')}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Authenticated Staff Card */}
        <div className="p-3.5 rounded-2xl bg-navy-900 border border-navy-800 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-white truncate">
              {currentUser?.name || tx('جاري التحقق...', 'Verifying...')}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-gold-500 text-navy-950 text-[9px] font-black shrink-0">
              {role}
            </span>
          </div>
          <div className="text-[10px] font-mono text-slate-400 truncate">{currentUser?.email}</div>
        </div>

        {/* Navigation Modules */}
        <nav className="space-y-1.5">
          {navModules.map((mod) => {
            const Icon = mod.icon;
            const active = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => {
                  onSelectModule(mod.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-bold text-start transition-all ${
                  active
                    ? 'bg-gradient-to-r from-gold-500 to-amber-400 text-navy-950 font-black shadow-lg'
                    : 'text-slate-300 hover:bg-navy-900 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 text-start">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-navy-950' : 'text-gold-400'}`} />
                  <span className="leading-snug">{mod.label}</span>
                </div>
                {mod.badge !== undefined && mod.badge > 0 && (
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-black ${
                      active ? 'bg-navy-950 text-gold-400' : 'bg-navy-800 text-gold-400'
                    }`}
                  >
                    {mod.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-navy-800 space-y-2">
        <Link
          href="/"
          target="_blank"
          className="w-full py-2.5 px-3 rounded-xl bg-navy-900 hover:bg-navy-800 text-slate-300 text-xs font-bold flex items-center justify-between transition"
        >
          <span>{tx('معاينة واجهة المنصة', 'Open Public Storefront')}</span>
          <ExternalLink className="w-3.5 h-3.5 text-gold-400" />
        </Link>
        <button
          type="button"
          onClick={onLogout}
          className="w-full py-2.5 px-3 rounded-xl bg-red-950/50 hover:bg-red-900/60 text-red-300 text-xs font-bold flex items-center justify-center gap-2 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{tx('تسجيل الخروج الآمن', 'Sign Out')}</span>
        </button>
      </div>
    </aside>
  );
}

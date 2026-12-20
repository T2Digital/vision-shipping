'use client';

import React from 'react';
import Link from 'next/link';
import { Ship, MapPin, ShieldCheck, Clock, Award, ShoppingBag } from 'lucide-react';
import { useTranslation } from '@/lib/i18n';
import VisionShipLogo from '@/components/ui/VisionShipLogo';

export default function Footer() {
  const { tx } = useTranslation();

  return (
    <footer className="aurora-hero-bg text-slate-200 pt-14 pb-28 lg:pb-12 border-t border-sky-400/30 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[620px] h-40 bg-sky-400/20 blur-3xl rounded-full" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Col 1: Brand Identity */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <VisionShipLogo className="w-12 h-11" />
              <div>
                <div dir="ltr" className="text-lg font-black text-white tracking-tight">
                  VISION <span className="gold-foil-text">SHIPPING</span>
                </div>
                <p className="text-xs text-gold-400 font-semibold">
                  {tx(
                    'التجارة والشحن البحري الدولي',
                    'Global Trade & Maritime Logistics',
                    '国际海运与跨境供应链'
                  )}
                </p>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-4">
              {tx(
                'منظومتك الإقليمية المتكاملة للاستيراد من مصانعنا المعتمدة بالصين والشحن البحري والتوصيل الداخلي حتى باب مخزنك في مصر، السعودية، والإمارات.',
                'Your integrated regional platform for direct sourcing from verified Chinese factories, sea freight, customs clearance, and door-to-door delivery across Egypt, Saudi Arabia, and UAE.',
                '连接中国认证工厂与埃及、沙特、阿联酋的跨境采购、海运清关及门到门派送一体化平台。'
              )}
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>
                {tx(
                  'دعم لوجستي مباشر على مدار الساعة 24/7',
                  '24/7 Live Regional Logistics Support',
                  '7×24小时专属跨境物流客服'
                )}
              </span>
            </div>
          </div>

          {/* Col 2: Quick Platform Links (NO /admin link exposed to public!) */}
          <div>
            <h4 className="text-white font-black text-sm sm:text-base mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-gold-400 rounded-full" />
              <span>{tx('خدمات المنصة', 'Platform Services', '平台核心服务')}</span>
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link href="/market" className="hover:text-gold-400 transition flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-gold-400 shrink-0" />
                  <span>
                    {tx(
                      'متجر الموردين والمصانع المعتمدة',
                      'Verified Chinese Suppliers Market',
                      '中国认证工厂直采商城'
                    )}
                  </span>
                </Link>
              </li>
              <li>
                <Link href="/quote" className="hover:text-gold-400 transition flex items-center gap-2">
                  <span className="text-gold-400 font-bold">•</span>
                  <span>
                    {tx(
                      'حاسبة الحاويات 3D وطلب عرض سعر',
                      '3D Container Simulator & Freight Quote',
                      '3D装柜模拟与海运报价'
                    )}
                  </span>
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-gold-400 transition flex items-center gap-2">
                  <span className="text-gold-400 font-bold">•</span>
                  <span>
                    {tx(
                      'التتبع التفاعلي عبر 11 مرحلة',
                      '11-Stage Sea-to-Door Live Tracking',
                      '11节点海陆联运实时追踪'
                    )}
                  </span>
                </Link>
              </li>
              <li>
                <Link href="/portal" className="hover:text-gold-400 transition flex items-center gap-2">
                  <span className="text-gold-400 font-bold">•</span>
                  <span>
                    {tx(
                      'بوابة التاجر وماركة الشحن الصينية',
                      'Merchant Portal & China Shipping Mark',
                      '客户中心与专属入仓唛头'
                    )}
                  </span>
                </Link>
              </li>
              <li className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-sky-200/85">
                <Link href="/about" className="hover:text-gold-400 transition">{tx('من نحن', 'About')}</Link>
                <span>•</span>
                <Link href="/contact" className="hover:text-gold-400 transition">{tx('تواصل معنا', 'Contact')}</Link>
                <span>•</span>
                <Link href="/faq" className="hover:text-gold-400 transition">{tx('الأسئلة الشائعة', 'FAQ')}</Link>
                <span>•</span>
                <Link href="/terms" className="hover:text-gold-400 transition">{tx('الشروط', 'Terms')}</Link>
                <span>•</span>
                <Link href="/privacy" className="hover:text-gold-400 transition">{tx('الخصوصية', 'Privacy')}</Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Regional Hubs */}
          <div>
            <h4 className="text-white font-black text-sm sm:text-base mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-gold-400 rounded-full" />
              <span>{tx('المراكز والمستودعات الإقليمية', 'Regional Hubs & Warehouses', '全球集运仓与分拨中心')}</span>
            </h4>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">
                    {tx('مراكز الصين (Yiwu • Guangzhou • Shenzhen)', 'China Consolidation Hubs', '中国三大集运中心')}
                  </strong>
                  <span className="text-slate-400">
                    {tx(
                      'استلام، فحص الجودة والتصوير، وتجميع الحاويات',
                      'Factory pickup, QC inspection, & container consolidation',
                      '义乌 • 广州 • 深圳（收货验货与装柜）'
                    )}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white block">
                    {tx('موانئ ومخازن مصر والسعودية والإمارات', 'Egypt • Saudi Arabia • UAE Hubs', '埃及 • 沙特 • 阿联酋分拨仓')}
                  </strong>
                  <span className="text-slate-400">
                    {tx(
                      'الإسكندرية والسخنة • جدة والدمام • جبل علي بدبي',
                      'Alexandria & Sokhna • Jeddah & Dammam • Jebel Ali Dubai',
                      '亚历山大/苏赫奈 • 吉达/达曼 • 迪拜杰贝阿里'
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Col 4: Guarantees */}
          <div>
            <h4 className="text-white font-black text-sm sm:text-base mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-gold-400 rounded-full" />
              <span>{tx('ضمانات فيجن الذهبية', 'Vision Enterprise Guarantees', '远景服务保障')}</span>
            </h4>
            <div className="space-y-2.5 text-xs text-slate-200">
              <div className="flex items-center gap-2.5 bg-navy-900/75 p-2.5 rounded-xl border border-navy-800">
                <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" />
                <span>{tx('فحص مصنعي وتوثيق بالصور قبل الشحن', 'Pre-shipment QC & photo verification', '装柜前严格验货与拍照留档')}</span>
              </div>
              <div className="flex items-center gap-2.5 bg-navy-900/75 p-2.5 rounded-xl border border-navy-800">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{tx('رحلات بحرية أسبوعية وتوصيل لباب المخزن', 'Weekly sailings & last-mile courier link', '每周固定船期与本地派送到门')}</span>
              </div>
              <div className="flex items-center gap-2.5 bg-navy-900/75 p-2.5 rounded-xl border border-navy-800">
                <Award className="w-4 h-4 text-gold-400 shrink-0" />
                <span>{tx('امتثال جمركي كامل (نافذة ACID وفسح سابر)', 'Full ACID & SABER customs compliance', '全面支持埃及ACID与沙特SABER清关')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-navy-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <p>
            © {new Date().getFullYear()} <span dir="ltr">VISION SHIPPING & TRADE</span>.{' '}
            {tx('جميع الحقوق محفوظة.', 'All rights reserved.', '版权所有')}
          </p>
          <p dir="ltr" className="font-mono text-[11px] text-slate-400">
            China ➔ Egypt • Saudi Arabia • UAE | Spatial 3D Logistics Platform
          </p>
        </div>
      </div>
    </footer>
  );
}

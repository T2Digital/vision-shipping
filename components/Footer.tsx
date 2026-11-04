import React from 'react';
import Link from 'next/link';
import { Ship, MapPin, Phone, Mail, ShieldCheck, Clock, Award, Globe } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300 pt-16 pb-24 md:pb-12 border-t border-navy-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          {/* Col 1: About */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gold-500 flex items-center justify-center text-navy-950 font-black shadow-md">
                <Ship className="w-6 h-6" />
              </div>
              <div className="text-right">
                <span className="text-lg font-black text-white">VISION SHIPPING</span>
                <p className="text-xs text-gold-400 font-semibold">فيجن للشحن البحري الدولي</p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              شريكك اللوجستي الموثوق في الشحن البحري من جميع موانئ ومخازن الصين إلى مصر (الإسكندرية، السخنة، بورسعيد، دمياط). تجميع، فحص، شحن وتوصيل حتى باب مخزنك.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              خدمة عملاء على مدار الساعة طوال أيام الأسبوع
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-gold-400 rounded-full"></span>
              روابط المنصة
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/quote" className="hover:text-gold-400 transition flex items-center gap-2">
                  <span>←</span> طلب عرض سعر شحن (FCL / LCL)
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-gold-400 transition flex items-center gap-2">
                  <span>←</span> تتبع شحنتك بالمراحل الـ 11
                </Link>
              </li>
              <li>
                <Link href="/portal" className="hover:text-gold-400 transition flex items-center gap-2">
                  <span>←</span> بوابة العميل وإدارة الشحنات
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-gold-400 transition flex items-center gap-2">
                  <span>←</span> بوابة الإدارة والعمليات البحرية
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Branches / China & Egypt */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-gold-400 rounded-full"></span>
              مكاتبنا ومستودعاتنا
            </h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-1" />
                <div>
                  <strong className="text-white block text-xs">مستودع الصين (Yiwu & Guangzhou):</strong>
                  <span className="text-xs text-slate-400">سوق التجارة الدولي - إيوو / حي باييون - كوانزو</span>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-400 shrink-0 mt-1" />
                <div>
                  <strong className="text-white block text-xs">مقر مصر ومستودعات التوزيع:</strong>
                  <span className="text-xs text-slate-400">الإسكندرية (الميناء) / القاهرة / العاشر من رمضان</span>
                </div>
              </div>
            </div>
          </div>

          {/* Col 4: Trust & Guarantees */}
          <div>
            <h4 className="text-white font-bold text-base mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 bg-gold-400 rounded-full"></span>
              ضمانات فيجن
            </h4>
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-center gap-2 bg-navy-900/60 p-2.5 rounded-lg border border-navy-800">
                <ShieldCheck className="w-4 h-4 text-gold-400 shrink-0" />
                <span>فحص وتصوير البضاعة قبل الشحن</span>
              </div>
              <div className="flex items-center gap-2 bg-navy-900/60 p-2.5 rounded-lg border border-navy-800">
                <Clock className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>مواعيد إبحار منتظمة أسبوعياً</span>
              </div>
              <div className="flex items-center gap-2 bg-navy-900/60 p-2.5 rounded-lg border border-navy-800">
                <Award className="w-4 h-4 text-gold-400 shrink-0" />
                <span>عقد رسمي ومسؤولية كاملة عن الحاوية</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-navy-900 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} فيجن للشحن البحري (VISION SHIPPING). جميع الحقوق محفوظة.</p>
          <p className="flex items-center gap-2">
            <span>From China to Egypt ... Your Cargo, Our Vision</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { X, Upload, Trash2, Save } from 'lucide-react';

interface ProductEditModalProps {
  product: any | null;
  onClose: () => void;
  onSaved: () => void;
  onUpload: (file: File) => Promise<string | null>;
  toast: (title: string, desc: string, type: 'success' | 'error' | 'info') => void;
}

export function ProductEditModal({
  product,
  onClose,
  onSaved,
  onUpload,
  toast,
}: ProductEditModalProps) {
  const [form, setForm] = useState({
    titleAr: '',
    titleEn: '',
    basePriceUSD: '0',
    moq: '10',
    stockEgypt: '0',
    stockSaudi: '0',
    stockUAE: '0',
    isFeatured: false,
    isActive: true,
    imageUrl: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!product) return;
    setForm({
      titleAr: product.titleAr || '',
      titleEn: product.titleEn || '',
      basePriceUSD: String(product.basePriceUSD ?? 0),
      moq: String(product.moq ?? 10),
      stockEgypt: String(product.stockEgypt ?? 0),
      stockSaudi: String(product.stockSaudi ?? 0),
      stockUAE: String(product.stockUAE ?? 0),
      isFeatured: Boolean(product.isFeatured),
      isActive: product.isActive !== false,
      imageUrl: Array.isArray(product.images) ? product.images[0] || '' : '',
    });
  }, [product]);

  if (!product) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: any = {
        id: product.id,
        titleAr: form.titleAr,
        titleEn: form.titleEn,
        basePriceUSD: Number(form.basePriceUSD),
        moq: Number(form.moq),
        stockEgypt: Number(form.stockEgypt),
        stockSaudi: Number(form.stockSaudi),
        stockUAE: Number(form.stockUAE),
        isFeatured: form.isFeatured,
        isActive: form.isActive,
      };
      if (form.imageUrl) {
        payload.images = [form.imageUrl];
      }

      const res = await fetch('/api/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        toast('تم تحديث المنتج بنجاح', product.sku, 'success');
        onSaved();
        onClose();
      } else {
        toast('فشل تحديث المنتج', data.error || '', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`هل أنت متأكد من حذف المنتج "${product.titleAr}"؟`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(product.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        toast('تم حذف المنتج', product.sku, 'success');
        onSaved();
        onClose();
      } else {
        toast('تعذر حذف المنتج', data.error || '', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-slate-900"
      >
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <span className="text-[10px] font-mono text-amber-600 font-bold">{product.sku}</span>
            <h3 className="text-base font-black text-navy-950">تعديل بيانات وسعر ومخزون المنتج</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            required
            placeholder="اسم المنتج بالعربية"
            value={form.titleAr}
            onChange={(e) => setForm({ ...form, titleAr: e.target.value })}
            className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
          />
          <input
            type="text"
            placeholder="Product Name (EN)"
            value={form.titleEn}
            onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
            className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
          />

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <div>
              <label className="text-[10px] text-slate-500 font-bold block mb-1">السعر USD</label>
              <input
                type="number"
                step="0.01"
                value={form.basePriceUSD}
                onChange={(e) => setForm({ ...form, basePriceUSD: e.target.value })}
                className="w-full p-2 rounded-xl border bg-slate-50 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 font-bold block mb-1">MOQ</label>
              <input
                type="number"
                value={form.moq}
                onChange={(e) => setForm({ ...form, moq: e.target.value })}
                className="w-full p-2 rounded-xl border bg-slate-50 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 font-bold block mb-1">مصر</label>
              <input
                type="number"
                value={form.stockEgypt}
                onChange={(e) => setForm({ ...form, stockEgypt: e.target.value })}
                className="w-full p-2 rounded-xl border bg-slate-50 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 font-bold block mb-1">السعودية</label>
              <input
                type="number"
                value={form.stockSaudi}
                onChange={(e) => setForm({ ...form, stockSaudi: e.target.value })}
                className="w-full p-2 rounded-xl border bg-slate-50 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500 font-bold block mb-1">الإمارات</label>
              <input
                type="number"
                value={form.stockUAE}
                onChange={(e) => setForm({ ...form, stockUAE: e.target.value })}
                className="w-full p-2 rounded-xl border bg-slate-50 text-xs font-bold"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              <span>مفعّل في المتجر</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
              />
              <span>منتج مميز بالرئيسية</span>
            </label>
          </div>

          <label className="cursor-pointer py-2 px-3 rounded-xl bg-slate-100 border text-xs font-bold inline-flex items-center gap-2">
            <Upload className="w-4 h-4" />
            <span>{form.imageUrl ? 'تغيير صورة المنتج' : 'رفع صورة المنتج'}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const url = await onUpload(f);
                if (url) setForm({ ...form, imageUrl: url });
              }}
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t">
          <button
            type="button"
            disabled={saving}
            onClick={handleDelete}
            className="py-2 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-black flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف المنتج</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="py-2 px-6 rounded-xl bg-navy-950 text-gold-400 text-xs font-black flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

interface SupplierEditModalProps {
  supplier: any | null;
  onClose: () => void;
  onSaved: () => void;
  toast: (title: string, desc: string, type: 'success' | 'error' | 'info') => void;
}

export function SupplierEditModal({
  supplier,
  onClose,
  onSaved,
  toast,
}: SupplierEditModalProps) {
  const [form, setForm] = useState({
    nameAr: '',
    nameEn: '',
    city: '',
    specialtyAr: '',
    wechatId: '',
    contractBadge: '',
    isActive: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!supplier) return;
    setForm({
      nameAr: supplier.nameAr || '',
      nameEn: supplier.nameEn || '',
      city: supplier.city || '',
      specialtyAr: supplier.specialtyAr || '',
      wechatId: supplier.wechatId || '',
      contractBadge: supplier.contractBadge || '',
      isActive: supplier.isActive !== false,
    });
  }, [supplier]);

  if (!supplier) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/suppliers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: supplier.id, ...form }),
      });
      const data = await res.json();
      if (data.success) {
        toast('تم تحديث بيانات المورد', supplier.code, 'success');
        onSaved();
        onClose();
      } else {
        toast('فشل التحديث', data.error || '', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`هل أنت متأكد من حذف/أرشفة المورد "${supplier.nameAr}"؟`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/suppliers?id=${encodeURIComponent(supplier.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (data.success) {
        toast(
          data.archived ? 'تم أرشفة المورد (مرتبط بمنتجات)' : 'تم حذف المورد',
          supplier.code,
          'success'
        );
        onSaved();
        onClose();
      } else {
        toast('تعذر التنفيذ', data.error || '', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 text-slate-900"
      >
        <div className="flex items-center justify-between border-b pb-3">
          <div>
            <span className="text-[10px] font-mono text-gold-600 font-bold">{supplier.code}</span>
            <h3 className="text-base font-black text-navy-950">تعديل بيانات المورد الصيني</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            required
            placeholder="اسم المصنع بالعربية"
            value={form.nameAr}
            onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
            className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="الاسم بالإنجليزية"
              value={form.nameEn}
              onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
              className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
            />
            <input
              type="text"
              placeholder="المدينة (Yiwu / Shenzhen)"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
            />
          </div>
          <input
            type="text"
            placeholder="التخصص الصناعي"
            value={form.specialtyAr}
            onChange={(e) => setForm({ ...form, specialtyAr: e.target.value })}
            className="w-full p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="WeChat ID"
              value={form.wechatId}
              onChange={(e) => setForm({ ...form, wechatId: e.target.value })}
              className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
            />
            <input
              type="text"
              placeholder="شارة التعاقد"
              value={form.contractBadge}
              onChange={(e) => setForm({ ...form, contractBadge: e.target.value })}
              className="p-2.5 rounded-xl border bg-slate-50 text-xs font-bold"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            <span>مورد نشط وظاهر في المتجر</span>
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t">
          <button
            type="button"
            disabled={saving}
            onClick={handleDelete}
            className="py-2 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-black flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>حذف / أرشفة</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="py-2 px-6 rounded-xl bg-navy-950 text-gold-400 text-xs font-black flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

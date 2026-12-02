import { useState, useEffect } from 'react';
import { Save, Upload, Eye, EyeOff } from 'lucide-react';
import type { StoreSettings } from '../../types/jewelry';
import { uploadFileToCloud } from '../../lib/formatters';

interface AdminSettingsTabProps {
  settings: StoreSettings;
  getAccessToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

export default function AdminSettingsTab({
  settings,
  getAccessToken,
  onRefresh,
  notify,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'logo' | 'hero' | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logo' | 'hero'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('انتهت الجلسة، يرجى إعادة تسجيل الدخول');
      const url = await uploadFileToCloud(file, token, 'branding');
      if (field === 'logo') {
        setForm((prev) => ({ ...prev, logo_url: url }));
      } else {
        setForm((prev) => ({ ...prev, hero_image_url: url }));
      }
      notify('تم رفع الصورة بنجاح، اضغط حفظ التعديلات لاعتمادها');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل رفع الصورة', true);
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل حفظ إعدادات المتجر');
      await onRefresh();
      notify('تم حفظ ونشر إعدادات المتجر بنجاح على الواجهة مباشرة!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'حدث خطأ', true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
      {/* 1. Global Pricing Control Card */}
      <div className="p-6 rounded-2xl bg-[#1A160D] border border-[#D4AF37]/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif-ar text-2xl font-bold text-[#F3E5AB]">
              التحكم المركزي في إظهار الأسعار
            </h3>
            <p className="text-xs sm:text-sm text-[#CFC7B4] mt-0.5">
              يمكنك إظهار الأسعار للعملاء أو إخفاؤها بالكامل عند تقلب أسعار الذهب اليومية دون تعديل كل منتج
            </p>
          </div>

          <button
            type="button"
            onClick={() => setForm({ ...form, show_prices: !form.show_prices })}
            className={`px-5 py-3 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition cursor-pointer shrink-0 ${
              form.show_prices
                ? 'gold-gradient-bg text-[#0A0A0C]'
                : 'bg-[#0A0A0E] text-[#FAF7F0] border border-[#D4AF37]/40'
            }`}
          >
            {form.show_prices ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span>
              {form.show_prices ? 'الأسعار مفعّلة وظاهرة حالياً' : 'الأسعار مخفية حالياً'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">رمز العملة المعتمدة</label>
            <input
              type="text"
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              placeholder="ر.س / د.إ / د.ك / ج.م"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">
              العبارة البديلة عند إخفاء السعر أو عدم تحديده
            </label>
            <input
              type="text"
              value={form.price_placeholder}
              onChange={(e) => setForm({ ...form, price_placeholder: e.target.value })}
              placeholder="السعر عند الطلب"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>
        </div>
      </div>

      {/* 2. Store Identity & Logo */}
      <div className="p-6 rounded-2xl bg-[#13131A] border border-[#D4AF37]/25 space-y-4">
        <h3 className="font-serif-ar text-2xl font-bold text-[#FAF7F0]">
          هوية المتجر والشعار الرسمي
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">اسم المتجر *</label>
            <input
              type="text"
              required
              value={form.store_name}
              onChange={(e) => setForm({ ...form, store_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">الشعار اللفظي (Tagline)</label>
            <input
              type="text"
              value={form.store_tagline}
              onChange={(e) => setForm({ ...form, store_tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-[#E5DEC9] mb-1">شريط الإعلان العلوي الذهبي</label>
            <input
              type="text"
              value={form.announcement_text}
              onChange={(e) => setForm({ ...form, announcement_text: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-2">
            {form.logo_url && (
              <img
                src={form.logo_url}
                alt="شعار المتجر"
                className="w-16 h-16 rounded-xl object-cover border border-[#D4AF37]"
              />
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E1E28] border border-[#D4AF37]/40 text-xs text-[#F3E5AB] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>
                {uploadingField === 'logo' ? 'جاري رفع الشعار...' : 'رفع شعار مخصص للمتجر'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'logo')}
                className="hidden"
              />
            </label>
            {form.logo_url && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logo_url: '' })}
                className="text-xs text-rose-300 underline cursor-pointer"
              >
                استخدام الشعار الماسي الافتراضي
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Homepage Hero Content */}
      <div className="p-6 rounded-2xl bg-[#13131A] border border-[#D4AF37]/25 space-y-4">
        <h3 className="font-serif-ar text-2xl font-bold text-[#FAF7F0]">
          محتوى الواجهة الرئيسية (Hero Banner)
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">الشارة الترحيبية العلوية</label>
            <input
              type="text"
              value={form.hero_badge}
              onChange={(e) => setForm({ ...form, hero_badge: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">نص زر التصفح الرئيسي</label>
            <input
              type="text"
              value={form.hero_cta_text}
              onChange={(e) => setForm({ ...form, hero_cta_text: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-[#E5DEC9] mb-1">العنوان الترحيبي الرئيسي</label>
            <input
              type="text"
              value={form.hero_title}
              onChange={(e) => setForm({ ...form, hero_title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-[#E5DEC9] mb-1">الوصف الترحيبي الفرعي</label>
            <textarea
              rows={2}
              value={form.hero_subtitle}
              onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
            {form.hero_image_url && (
              <img
                src={form.hero_image_url}
                alt="Hero"
                className="w-20 h-20 rounded-xl object-cover border border-[#D4AF37]"
              />
            )}
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E1E28] border border-[#D4AF37]/40 text-xs text-[#F3E5AB] cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>
                {uploadingField === 'hero'
                  ? 'جاري الرفع...'
                  : 'تغيير الصورة الرئيسية للواجهة'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'hero')}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* 4. Contact Numbers & Website Info */}
      <div className="p-6 rounded-2xl bg-[#13131A] border border-[#D4AF37]/25 space-y-4">
        <h3 className="font-serif-ar text-2xl font-bold text-[#FAF7F0]">
          أرقام التواصل ومعلومات الموقع التعريفية
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">رقم الهاتف الرئيسي</label>
            <input
              type="text"
              dir="ltr"
              value={form.phone_primary}
              onChange={(e) => setForm({ ...form, phone_primary: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right"
            />
          </div>
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">رقم الهاتف الإضافي</label>
            <input
              type="text"
              dir="ltr"
              value={form.phone_secondary}
              onChange={(e) => setForm({ ...form, phone_secondary: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right"
            />
          </div>
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">رقم الواتساب (مع رمز الدولة)</label>
            <input
              type="text"
              dir="ltr"
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              placeholder="966508429910"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-[#E5DEC9] mb-1">عنوان المعرض</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#E5DEC9] mb-1">ساعات العمل</label>
            <input
              type="text"
              value={form.working_hours}
              onChange={(e) => setForm({ ...form, working_hours: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs text-[#E5DEC9] mb-1">عنوان قسم التعريف بالدار</label>
            <input
              type="text"
              value={form.about_title}
              onChange={(e) => setForm({ ...form, about_title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs text-[#E5DEC9] mb-1">نبذة المتجر وقصة الدار</label>
            <textarea
              rows={3}
              value={form.about_text}
              onChange={(e) => setForm({ ...form, about_text: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs text-[#E5DEC9] mb-1">نص حقوق الملكية أسفل الموقع</label>
            <input
              type="text"
              value={form.footer_note}
              onChange={(e) => setForm({ ...form, footer_note: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
            />
          </div>
        </div>
      </div>

      <div className="sticky bottom-4 z-20 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm sm:text-base shadow-2xl hover:brightness-105 transition cursor-pointer disabled:opacity-60"
        >
          <Save className="w-5 h-5" />
          <span>{saving ? 'جاري الحفظ والمزامنة...' : 'حفظ كافة إعدادات المتجر ونشرها فوراً'}</span>
        </button>
      </div>
    </form>
  );
}

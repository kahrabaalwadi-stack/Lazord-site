import { useState } from 'react';
import { Plus, Edit3, Trash2, Upload, X } from 'lucide-react';
import type { Category } from '../../types/jewelry';
import { uploadFileToCloud } from '../../lib/formatters';

interface AdminCategoriesTabProps {
  categories: Category[];
  getAccessToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

export default function AdminCategoriesTab({
  categories,
  getAccessToken,
  onRefresh,
  notify,
}: AdminCategoriesTabProps) {
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing({
      name: '',
      slug: '',
      description: '',
      image_url: '/images/cat-rings.jpg',
      sort_order: categories.length + 1,
      is_active: true,
    });
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('يرجى تسجيل الدخول مجدداً');
      const url = await uploadFileToCloud(file, token, 'categories');
      setEditing({ ...editing, image_url: url });
      notify('تم رفع صورة القسم بنجاح');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل رفع الصورة', true);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name?.trim()) {
      notify('يرجى إدخال اسم القسم', true);
      return;
    }
    setSaving(true);
    try {
      const token = await getAccessToken();
      const method = editing.id ? 'PUT' : 'POST';
      const res = await fetch('/api/categories', {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editing),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل حفظ القسم');
      setEditing(null);
      await onRefresh();
      notify('تم حفظ بيانات القسم بنجاح');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'حدث خطأ', true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا القسم؟')) return;
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/categories', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error('تعذر حذف القسم');
      await onRefresh();
      notify('تم حذف القسم');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل الحذف', true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-serif-ar text-2xl font-bold text-[#FAF7F0]">
            أقسام وتصنيفات المجوهرات
          </h3>
          <p className="text-xs text-[#A39B8B]">
            تحكم في الخواتم، العقود، السلاسل، الأساور، الإكسسوارات أو أضف أقساماً جديدة
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-xs sm:text-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة قسم جديد</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-2xl bg-[#13131A] border border-[#D4AF37]/25 overflow-hidden flex items-center gap-4 p-3.5"
          >
            <img
              src={cat.image_url || '/images/cat-rings.jpg'}
              alt={cat.name}
              className="w-20 h-20 rounded-xl object-cover border border-[#D4AF37]/35 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-serif-ar text-xl font-bold text-[#FAF7F0] truncate">
                  {cat.name}
                </h4>
                {!cat.is_active && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-400">
                    مخفي
                  </span>
                )}
              </div>
              <p className="text-xs text-[#A39B8B] line-clamp-1 mt-0.5">
                {cat.description || 'قسم مجوهرات فاخرة'}
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={() => setEditing({ ...cat })}
                  className="px-3 py-1 rounded-lg bg-[#1D1D26] border border-white/10 text-xs text-[#F3E5AB] inline-flex items-center gap-1 hover:border-[#D4AF37] cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(cat.id)}
                  className="p-1.5 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-3xl bg-[#13131A] border border-[#D4AF37]/45 p-6 space-y-4 text-[#FAF7F0]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-ar text-2xl font-bold text-[#F3E5AB]">
                {editing.id ? 'تعديل القسم' : 'إضافة قسم جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1.5 rounded-full border border-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs text-[#E5DEC9] mb-1">اسم القسم *</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                placeholder="مثال: خواتم، أطقم ملكية..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#E5DEC9] mb-1">وصف مختصر</label>
              <input
                type="text"
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="تشكيلة خواتم ذهب عيار ٢١ و١٨"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#E5DEC9] mb-1">ترتيب الظهور</label>
                <input
                  type="number"
                  value={editing.sort_order ?? 1}
                  onChange={(e) =>
                    setEditing({ ...editing, sort_order: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
                />
              </div>

              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.is_active !== false}
                    onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>القسم مفعّل في المتجر</span>
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-[#E5DEC9]">صورة القسم</label>
              <div className="flex items-center gap-3">
                {editing.image_url && (
                  <img
                    src={editing.image_url}
                    alt=""
                    className="w-14 h-14 rounded-xl object-cover border border-[#D4AF37]/40"
                  />
                )}
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E1E28] border border-[#D4AF37]/40 text-xs text-[#F3E5AB] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'جاري الرفع...' : 'رفع صورة للقسم'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadImage}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-white/15 text-xs cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="px-5 py-2 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-xs cursor-pointer"
              >
                {saving ? 'جاري الحفظ...' : 'حفظ القسم'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

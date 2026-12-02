import { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  X,
  Star,
  Eye,
  EyeOff,
  Scale,
  Link as LinkIcon,
} from 'lucide-react';
import type { Category, Product, StoreSettings } from '../../types/jewelry';
import { formatPrice, formatWeight, uploadFileToCloud } from '../../lib/formatters';

interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  getAccessToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

interface ProductDraft {
  id?: number;
  name: string;
  description: string;
  category_id: string;
  weight_grams: string;
  karat: string;
  price: string;
  show_product_price: boolean;
  images: string[];
  is_best_seller: boolean;
  in_stock: boolean;
  sku: string;
}

const EMPTY_DRAFT: ProductDraft = {
  name: '',
  description: '',
  category_id: '',
  weight_grams: '',
  karat: 'عيار ٢١',
  price: '',
  show_product_price: true,
  images: [],
  is_best_seller: false,
  in_stock: true,
  sku: '',
};

export default function AdminProductsTab({
  products,
  categories,
  settings,
  getAccessToken,
  onRefresh,
  notify,
}: AdminProductsTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [catFilter, setCatFilter] = useState<string>('all');

  const filteredProducts =
    catFilter === 'all'
      ? products
      : products.filter((p) => String(p.category_id) === catFilter);

  const openCreate = () => {
    setDraft({
      ...EMPTY_DRAFT,
      category_id: categories[0] ? String(categories[0].id) : '',
      sku: `GLD-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setNewImageUrl('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setDraft({
      id: p.id,
      name: p.name,
      description: p.description || '',
      category_id: p.category_id ? String(p.category_id) : '',
      weight_grams: String(p.weight_grams || ''),
      karat: p.karat || 'عيار ٢١',
      price: p.price !== null && p.price !== undefined ? String(p.price) : '',
      show_product_price: p.show_product_price,
      images: Array.isArray(p.images) ? [...p.images] : [],
      is_best_seller: p.is_best_seller,
      in_stock: p.in_stock,
      sku: p.sku || '',
    });
    setNewImageUrl('');
    setModalOpen(true);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('انتهت الجلسة، يرجى إعادة تسجيل الدخول');

      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadFileToCloud(file, token, 'products');
        uploadedUrls.push(url);
      }
      setDraft((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
      notify(`تم رفع ${uploadedUrls.length} صورة بنجاح إلى السحابة`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل رفع الصورة', true);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addManualImageUrl = () => {
    if (!newImageUrl.trim()) return;
    setDraft((prev) => ({
      ...prev,
      images: [...prev.images, newImageUrl.trim()],
    }));
    setNewImageUrl('');
  };

  const removeImageAt = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== idx),
    }));
  };

  const setAsPrimaryImage = (idx: number) => {
    setDraft((prev) => {
      const copy = [...prev.images];
      const [chosen] = copy.splice(idx, 1);
      return { ...prev, images: [chosen, ...copy] };
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      notify('اسم القطعة مطلوب', true);
      return;
    }
    if (!draft.weight_grams || Number(draft.weight_grams) <= 0) {
      notify('يرجى إدخال وزن صحيح بالجرام', true);
      return;
    }

    setSaving(true);
    try {
      const token = await getAccessToken();
      const method = draft.id ? 'PUT' : 'POST';
      const res = await fetch('/api/products', {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: draft.id,
          name: draft.name.trim(),
          description: draft.description.trim(),
          category_id: draft.category_id ? Number(draft.category_id) : null,
          weight_grams: Number(draft.weight_grams),
          karat: draft.karat.trim(),
          price: draft.price.trim() === '' ? null : Number(draft.price),
          show_product_price: draft.show_product_price,
          images: draft.images.length > 0 ? draft.images : ['/images/ring-royal-1.jpg'],
          is_best_seller: draft.is_best_seller,
          in_stock: draft.in_stock,
          sku: draft.sku.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'فشل حفظ المنتج');

      setModalOpen(false);
      await onRefresh();
      notify(draft.id ? 'تم تحديث بيانات القطعة بنجاح' : 'تمت إضافة القطعة الجديدة للمتجر');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'حدث خطأ', true);
    } finally {
      setSaving(false);
    }
  };

  const quickToggle = async (product: Product, field: 'is_best_seller' | 'show_product_price' | 'in_stock') => {
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/products', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: product.id,
          [field]: !product[field],
        }),
      });
      if (!res.ok) throw new Error('تعذر التحديث السريع');
      await onRefresh();
      notify('تم تحديث حالة القطعة فوراً');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطأ في التحديث', true);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('هل تريد حذف هذه القطعة نهائياً من المتجر؟')) return;
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/products', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id }),
      });
      if (!res.ok) throw new Error('تعذر حذف القطعة');
      await onRefresh();
      notify('تم حذف القطعة من المتجر');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل الحذف', true);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
              catFilter === 'all'
                ? 'gold-gradient-bg text-[#0A0A0C]'
                : 'bg-[#14141C] text-[#C8BFA8] border border-white/10'
            }`}
          >
            الكل ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(String(c.id))}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
                catFilter === String(c.id)
                  ? 'gold-gradient-bg text-[#0A0A0C]'
                  : 'bg-[#14141C] text-[#C8BFA8] border border-white/10'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-xs sm:text-sm shadow-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة قطعة مجوهرات جديدة</span>
        </button>
      </div>

      {/* Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredProducts.map((p) => (
          <div
            key={p.id}
            className="p-4 rounded-2xl bg-[#13131A] border border-[#D4AF37]/25 flex flex-col justify-between gap-4"
          >
            <div className="flex gap-3.5">
              <img
                src={p.images?.[0] || '/images/ring-royal-1.jpg'}
                alt={p.name}
                className="w-20 h-20 rounded-xl object-cover border border-[#D4AF37]/35 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#D4AF37] font-semibold">
                    {p.categories?.name || 'بدون قسم'}
                  </span>
                  <span className="text-[11px] text-[#8D8575]">
                    {p.images?.length || 1} صور
                  </span>
                </div>
                <h4 className="font-serif-ar text-lg font-bold text-[#FAF7F0] truncate">
                  {p.name}
                </h4>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#CFC7B4]">
                  <span className="inline-flex items-center gap-1 text-[#F3E5AB]">
                    <Scale className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {formatWeight(p.weight_grams)}
                  </span>
                  <span>• {p.karat}</span>
                </div>
                <div className="text-xs font-bold text-[#D4AF37]">
                  {p.price !== null && p.price !== undefined
                    ? formatPrice(p.price, settings.currency)
                    : 'بدون سعر محدد (السعر عند الطلب)'}
                </div>
              </div>
            </div>

            {/* Quick Control Toggles & Edit/Delete */}
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => quickToggle(p, 'is_best_seller')}
                  title="تعيين ضمن الأكثر مبيعاً"
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1 border transition cursor-pointer ${
                    p.is_best_seller
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#F3E5AB]'
                      : 'bg-[#0C0C10] border-white/10 text-[#8D8575]'
                  }`}
                >
                  <Star className="w-3 h-3" />
                  <span>الأكثر مبيعاً</span>
                </button>

                <button
                  type="button"
                  onClick={() => quickToggle(p, 'show_product_price')}
                  title="إظهار أو إخفاء سعر هذه القطعة"
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] inline-flex items-center gap-1 border transition cursor-pointer ${
                    p.show_product_price
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#0C0C10] border-white/10 text-[#8D8575]'
                  }`}
                >
                  {p.show_product_price ? (
                    <Eye className="w-3 h-3" />
                  ) : (
                    <EyeOff className="w-3 h-3" />
                  )}
                  <span>{p.show_product_price ? 'السعر ظاهر' : 'السعر مخفي'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="p-2 rounded-lg bg-[#1D1D26] border border-white/10 text-[#F3E5AB] hover:border-[#D4AF37] cursor-pointer"
                  title="تعديل القطعة"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="p-2 rounded-lg bg-rose-950/50 border border-rose-500/30 text-rose-300 hover:bg-rose-900/60 cursor-pointer"
                  title="حذف القطعة"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-2xl rounded-3xl bg-[#13131A] border border-[#D4AF37]/50 p-5 sm:p-7 space-y-5 text-[#FAF7F0] my-auto max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-serif-ar text-2xl font-bold text-[#F3E5AB]">
                {draft.id ? 'تعديل قطعة المجوهرات' : 'إضافة قطعة مجوهرات جديدة'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-full border border-white/15 hover:border-[#D4AF37] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#E5DEC9] mb-1">اسم القطعة *</label>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  placeholder="مثال: خاتم الأميرة الملكي ذهب عيار ٢١"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-[#E5DEC9] mb-1">القسم / الفئة *</label>
                <select
                  value={draft.category_id}
                  onChange={(e) => setDraft({ ...draft, category_id: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
                >
                  <option value="">اختر الفئة</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[#E5DEC9] mb-1">الوزن بالجرام (جم) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.1"
                  required
                  dir="ltr"
                  value={draft.weight_grams}
                  onChange={(e) => setDraft({ ...draft, weight_grams: e.target.value })}
                  placeholder="8.45"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right"
                />
              </div>

              <div>
                <label className="block text-xs text-[#E5DEC9] mb-1">العيار / النقاء</label>
                <input
                  type="text"
                  value={draft.karat}
                  onChange={(e) => setDraft({ ...draft, karat: e.target.value })}
                  placeholder="عيار ٢١ / عيار ١٨"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-[#E5DEC9] mb-1">
                  السعر ({settings.currency}) — اختياري (اتركه فارغاً للسعر عند الطلب)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  dir="ltr"
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  placeholder="اختياري — مثال: 4250"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right"
                />
              </div>

              <div>
                <label className="block text-xs text-[#E5DEC9] mb-1">رمز القطعة المرجعي (SKU)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={draft.sku}
                  onChange={(e) => setDraft({ ...draft, sku: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-5">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.show_product_price}
                    onChange={(e) =>
                      setDraft({ ...draft, show_product_price: e.target.checked })
                    }
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>إظهار سعر هذه القطعة</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.is_best_seller}
                    onChange={(e) =>
                      setDraft({ ...draft, is_best_seller: e.target.checked })
                    }
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>ضمن الأكثر مبيعاً</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.in_stock}
                    onChange={(e) => setDraft({ ...draft, in_stock: e.target.checked })}
                    className="accent-[#D4AF37] w-4 h-4"
                  />
                  <span>متوفرة بالمخزون</span>
                </label>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs text-[#E5DEC9] mb-1">الوصف وتفاصيل الصياغة</label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  placeholder="اكتب وصفاً فاخراً للقطعة وتفاصيل الأحجار أو التصميم..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm"
                />
              </div>
            </div>

            {/* Multi-Image Cloud Upload & Gallery Manager */}
            <div className="p-4 rounded-2xl bg-[#0B0B0F] border border-[#D4AF37]/30 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-[#F3E5AB]">صور القطعة المتعددة</h4>
                  <p className="text-[11px] text-[#8D8575]">
                    ارفع صورة أو عدة صور مباشرة إلى التخزين السحابي (الصورة الأولى هي الرئيسية)
                  </p>
                </div>

                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-xs cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'جاري الرفع...' : 'رفع صور من جهازك'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Optional Image URL Input */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <LinkIcon className="w-3.5 h-3.5 text-[#D4AF37] absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    dir="ltr"
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="أو الصق رابط صورة مباشر https://..."
                    className="w-full pr-9 pl-3 py-2 rounded-xl bg-[#14141C] border border-white/10 text-xs text-right"
                  />
                </div>
                <button
                  type="button"
                  onClick={addManualImageUrl}
                  className="px-3.5 py-2 rounded-xl bg-[#1E1E28] border border-[#D4AF37]/40 text-xs text-[#F3E5AB] cursor-pointer"
                >
                  إضافة الرابط
                </button>
              </div>

              {/* Preview Uploaded Images */}
              {draft.images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5 pt-2">
                  {draft.images.map((img, idx) => (
                    <div
                      key={idx}
                      className={`relative rounded-xl overflow-hidden aspect-square border-2 ${
                        idx === 0 ? 'border-[#D4AF37]' : 'border-white/15'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                      {idx === 0 ? (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#0A0A0C]/85 text-[10px] text-[#F3E5AB]">
                          الرئيسية
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAsPrimaryImage(idx)}
                          className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-[#0A0A0C]/85 text-[10px] text-white hover:text-[#D4AF37] cursor-pointer"
                        >
                          تعيين رئيسية
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImageAt(idx)}
                        className="absolute top-1 left-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 rounded-xl border border-white/15 text-xs hover:bg-white/5 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="px-6 py-2.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-xs sm:text-sm cursor-pointer disabled:opacity-60"
              >
                {saving ? 'جاري الحفظ...' : draft.id ? 'حفظ تعديلات القطعة' : 'نشر القطعة في المتجر'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

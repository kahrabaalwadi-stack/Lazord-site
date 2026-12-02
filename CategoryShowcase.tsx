import { useStore } from '../contexts/StoreContext';

export default function CategoryShowcase() {
  const { categories, products, activeCategorySlug, setActiveCategorySlug } = useStore();

  const visibleCategories = categories.filter((c) => c.is_active);
  if (visibleCategories.length === 0) return null;

  const getCategoryCount = (catId: number) =>
    products.filter((p) => p.category_id === catId).length;

  const handleSelect = (slug: string) => {
    setActiveCategorySlug(slug);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="py-14 sm:py-18 bg-[#0E0E12] border-b border-[#D4AF37]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold text-[#D4AF37] tracking-wider uppercase">
              أقسام الدار الفاخرة
            </span>
            <h2 className="font-serif-ar text-2xl sm:text-4xl font-bold text-[#FAF7F0] mt-1">
              تصفحي حسب فئة المجوهرات
            </h2>
          </div>
          <button
            type="button"
            onClick={() => handleSelect('all')}
            className="self-start sm:self-auto text-xs sm:text-sm text-[#F3E5AB] hover:text-[#D4AF37] underline underline-offset-8 cursor-pointer"
          >
            عرض كافة القطع ({products.length})
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
          {visibleCategories.map((cat) => {
            const isSelected = activeCategorySlug === cat.slug;
            const count = getCategoryCount(cat.id);

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelect(cat.slug)}
                className={`group relative rounded-2xl overflow-hidden text-right transition-all duration-300 cursor-pointer aspect-[4/5] border ${
                  isSelected
                    ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/50'
                    : 'border-[#D4AF37]/25 hover:border-[#D4AF37]/80'
                }`}
              >
                <img
                  src={cat.image_url || '/images/cat-rings.jpg'}
                  alt={cat.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/35 to-transparent" />

                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0A0A0C]/80 backdrop-blur-sm border border-[#D4AF37]/40 text-[11px] text-[#F3E5AB]">
                  {count} {count === 1 ? 'قطعة' : 'قطع'}
                </div>

                <div className="absolute bottom-0 inset-x-0 p-4">
                  <h3 className="font-serif-ar text-xl sm:text-2xl font-bold text-[#FAF7F0] group-hover:text-[#F3E5AB] transition">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="text-xs text-[#D3CBB8] line-clamp-1 mt-0.5">{cat.description}</p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

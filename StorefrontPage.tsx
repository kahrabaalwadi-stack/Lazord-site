import { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  Phone,
  MapPin,
  Clock,
  MessageCircle,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import Navbar from '../components/Navbar';
import HeroSection from '../components/HeroSection';
import CategoryShowcase from '../components/CategoryShowcase';
import ProductCard from '../components/ProductCard';
import ProductDetailModal from '../components/ProductDetailModal';
import CartDrawer from '../components/CartDrawer';
import BrandLogo from '../components/BrandLogo';
import { formatWeight } from '../lib/formatters';

export default function StorefrontPage() {
  const {
    settings,
    categories,
    products,
    loading,
    error,
    refreshAll,
    activeCategorySlug,
    setActiveCategorySlug,
    cartCount,
    cartTotalWeight,
    setIsCartOpen,
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'weight_asc' | 'weight_desc' | 'price_asc'>(
    'newest'
  );

  const activeCategories = useMemo(
    () => categories.filter((c) => c.is_active),
    [categories]
  );

  const bestSellers = useMemo(
    () => products.filter((p) => p.is_best_seller).slice(0, 4),
    [products]
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (activeCategorySlug !== 'all') {
      const targetCat = categories.find((c) => c.slug === activeCategorySlug);
      if (targetCat) {
        list = list.filter((p) => p.category_id === targetCat.id);
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          (p.karat || '').toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
      );
    }

    if (sortBy === 'weight_asc') {
      list.sort((a, b) => Number(a.weight_grams) - Number(b.weight_grams));
    } else if (sortBy === 'weight_desc') {
      list.sort((a, b) => Number(b.weight_grams) - Number(a.weight_grams));
    } else if (sortBy === 'price_asc' && settings.show_prices) {
      list.sort((a, b) => Number(a.price || 9999999) - Number(b.price || 9999999));
    }

    return list;
  }, [products, categories, activeCategorySlug, searchQuery, sortBy, settings.show_prices]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0A0A0C] text-[#FAF7F0]">
      <Navbar />
      <HeroSection />
      <CategoryShowcase />

      {/* Warm Ivory Luxury Section: Best-Selling Products */}
      {bestSellers.length > 0 && (
        <section id="bestsellers-section" className="ivory-surface py-16 sm:py-20 border-b border-[#D4AF37]/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0A0A0C] text-[#F3E5AB] text-xs font-semibold mb-3">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>مختارات النخبة</span>
              </div>
              <h2 className="font-serif-ar text-3xl sm:text-4xl font-bold text-[#0A0A0C]">
                المجوهرات الأكثر مبيعاً وطلباً
              </h2>
              <p className="text-sm sm:text-base text-[#595347] mt-2">
                قطع استثنائية حازت على إعجاب عملائنا بفضل دقة صياغتها وتوازن أوزانها الفاخر
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} variant="ivory" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Main Storefront Catalog Section */}
      <section id="catalog-section" className="py-16 sm:py-20 bg-[#0A0A0C] flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-[#D4AF37]">الكتالوج الكامل</span>
              <h2 className="font-serif-ar text-3xl sm:text-4xl font-bold text-[#FAF7F0] mt-1">
                تشكيلة المجوهرات الذهبية الفاخرة
              </h2>
            </div>

            {/* Search & Sort Controls */}
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحثي عن خاتم، عقد، عيار..."
                  className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#14141B] border border-[#D4AF37]/30 text-sm text-[#FAF7F0] placeholder:text-[#7E786B] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="relative">
                <SlidersHorizontal className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'newest' | 'weight_asc' | 'weight_desc' | 'price_asc'
                    )
                  }
                  className="w-full sm:w-auto pr-10 pl-4 py-2.5 rounded-xl bg-[#14141B] border border-[#D4AF37]/30 text-sm text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="newest">الترتيب: الأحدث أولاً</option>
                  <option value="weight_asc">الوزن: من الأقل إلى الأعلى</option>
                  <option value="weight_desc">الوزن: من الأعلى إلى الأقل</option>
                  {settings.show_prices && (
                    <option value="price_asc">السعر: من الأقل إلى الأعلى</option>
                  )}
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setActiveCategorySlug('all')}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold shrink-0 transition cursor-pointer ${
                activeCategorySlug === 'all'
                  ? 'gold-gradient-bg text-[#0A0A0C]'
                  : 'bg-[#14141B] text-[#D8D0BE] border border-[#D4AF37]/25 hover:border-[#D4AF37]'
              }`}
            >
              جميع الأقسام ({products.length})
            </button>
            {activeCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategorySlug(cat.slug)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold shrink-0 transition cursor-pointer ${
                  activeCategorySlug === cat.slug
                    ? 'gold-gradient-bg text-[#0A0A0C]'
                    : 'bg-[#14141B] text-[#D8D0BE] border border-[#D4AF37]/25 hover:border-[#D4AF37]'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Loading / Error / Products Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <div
                  key={n}
                  className="rounded-2xl bg-[#14141B] border border-[#D4AF37]/15 h-96 animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="p-8 rounded-2xl bg-[#161316] border border-rose-500/30 text-center space-y-3">
              <p className="text-rose-200 text-sm">{error}</p>
              <button
                type="button"
                onClick={refreshAll}
                className="px-5 py-2 rounded-xl gold-gradient-bg text-[#0A0A0C] text-xs font-bold cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 rounded-3xl bg-[#121217] border border-[#D4AF37]/20 text-center space-y-3">
              <p className="font-serif-ar text-2xl text-[#FAF7F0]">
                لا توجد قطع مطابقة لبحثك حالياً
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategorySlug('all');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 rounded-xl gold-gradient-bg text-[#0A0A0C] text-xs font-bold cursor-pointer"
              >
                إظهار جميع المجوهرات
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} variant="dark" />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Store Identity, Heritage & Contact Footer */}
      <footer id="about-section" className="bg-[#070709] border-t border-[#D4AF37]/30 pt-16 pb-24 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-[#D4AF37]/20">
            {/* Store Story */}
            <div className="lg:col-span-6 space-y-4">
              <BrandLogo settings={settings} />
              {settings.about_title && (
                <h3 className="font-serif-ar text-2xl font-bold text-[#F3E5AB] pt-2">
                  {settings.about_title}
                </h3>
              )}
              {settings.about_text && (
                <p className="text-sm text-[#BDB5A2] leading-relaxed">{settings.about_text}</p>
              )}
            </div>

            {/* Contact & Showroom Information */}
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-5 rounded-2xl bg-[#111116] border border-[#D4AF37]/25 space-y-3">
                <h4 className="font-serif-ar text-lg font-bold text-[#F3E5AB]">أرقام التواصل المباشر</h4>
                {settings.phone_primary && (
                  <a
                    href={`tel:${settings.phone_primary.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2.5 text-sm text-[#FAF7F0] hover:text-[#D4AF37]"
                  >
                    <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span dir="ltr">{settings.phone_primary}</span>
                  </a>
                )}
                {settings.phone_secondary && (
                  <a
                    href={`tel:${settings.phone_secondary.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2.5 text-sm text-[#D0C8B6] hover:text-[#D4AF37]"
                  >
                    <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span dir="ltr">{settings.phone_secondary}</span>
                  </a>
                )}
                {settings.whatsapp_number && (
                  <a
                    href={`https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs font-semibold hover:bg-emerald-900/60 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>تواصل عبر واتساب</span>
                  </a>
                )}
              </div>

              <div className="p-5 rounded-2xl bg-[#111116] border border-[#D4AF37]/25 space-y-3">
                <h4 className="font-serif-ar text-lg font-bold text-[#F3E5AB]">موقع المعرض والمواعيد</h4>
                {settings.address && (
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#D0C8B6]">
                    <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>{settings.address}</span>
                  </div>
                )}
                {settings.working_hours && (
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#D0C8B6]">
                    <Clock className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>{settings.working_hours}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#8D8575]">
            <p>{settings.footer_note}</p>
            <p>مرتبط سحابياً بتحديث فوري للأوزان والطلبات</p>
          </div>
        </div>
      </footer>

      {/* Mobile Sticky Bottom Cart Pill */}
      {cartCount > 0 && (
        <div className="sm:hidden fixed bottom-4 inset-x-4 z-30">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full py-3.5 px-5 rounded-2xl gold-gradient-bg text-[#0A0A0C] font-bold shadow-2xl flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              <span>عرض السلة وإتمام الطلب ({cartCount})</span>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-[#0A0A0C] text-[#F3E5AB]">
              {formatWeight(cartTotalWeight)}
            </span>
          </button>
        </div>
      )}

      <ProductDetailModal />
      <CartDrawer />
    </div>
  );
}

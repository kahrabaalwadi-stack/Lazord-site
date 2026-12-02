import { useState } from 'react';
import { Scale, ShoppingBag, Eye, Images, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '../types/jewelry';
import type { Product } from './jewelry';
import { useStore } from './StoreContext';
import { formatPrice, formatWeight, shouldDisplayProductPrice } from './formatters';

interface ProductCardProps {
  product: Product;
  variant?: 'dark' | 'ivory';
}

export default function ProductCard({ product, variant = 'dark' }: ProductCardProps) {
  const { settings, addToCart, setSelectedProduct } = useStore();
  const [imgIndex, setImgIndex] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : ['/images/ring-royal-1.jpg'];

  const showPrice = shouldDisplayProductPrice(product, settings);
  const isIvory = variant === 'ivory';

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product.in_stock) return;
    addToCart(product, 1, false);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImgIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImgIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div
      onClick={() => setSelectedProduct(product)}
      className={`group rounded-2xl overflow-hidden transition-all duration-300 flex flex-col cursor-pointer ${
        isIvory
          ? 'bg-white text-[#0E0E11] border border-[#D4AF37]/40 shadow-[0_10px_30px_rgba(10,10,12,0.08)] hover:shadow-[0_16px_38px_rgba(170,130,32,0.18)]'
          : 'bg-[#121217] text-[#FAF7F0] border border-[#D4AF37]/25 hover:border-[#D4AF37]/70 gold-border-glow'
      }`}
    >
      {/* Image Container */}
      <div className="relative aspect-square overflow-hidden bg-[#18181F]">
        <img
          src={images[imgIndex] || images[0]}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Top Badges */}
        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          {product.is_best_seller && (
            <span className="px-2.5 py-1 rounded-full gold-gradient-bg text-[#0A0A0C] text-[11px] font-bold shadow">
              الأكثر مبيعاً
            </span>
          )}
          {!product.in_stock && (
            <span className="px-2.5 py-1 rounded-full bg-rose-950/90 text-rose-200 border border-rose-500/40 text-[11px] font-bold">
              نفذت الكمية
            </span>
          )}
        </div>

        {/* Multi-image indicator badge */}
        {images.length > 1 && (
          <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0A0A0C]/80 backdrop-blur-sm border border-[#D4AF37]/35 text-[#F3E5AB] text-[11px] flex items-center gap-1">
            <Images className="w-3 h-3 text-[#D4AF37]" />
            <span>{images.length} صور</span>
          </div>
        )}

        {/* Quick Multi-Image Cycle Arrows */}
        {images.length > 1 && (
          <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 flex items-center justify-between opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={prevImage}
              aria-label="الصورة السابقة"
              className="w-7 h-7 rounded-full bg-[#0A0A0C]/80 text-[#FAF7F0] border border-[#D4AF37]/40 flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#0A0A0C] transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextImage}
              aria-label="الصورة التالية"
              className="w-7 h-7 rounded-full bg-[#0A0A0C]/80 text-[#FAF7F0] border border-[#D4AF37]/40 flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#0A0A0C] transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Prominent Weight & Karat Bar */}
        <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#0A0A0C]/85 backdrop-blur-md border border-[#D4AF37]/35 text-xs text-[#FAF7F0]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#F3E5AB]">
            <Scale className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>الوزن: {formatWeight(product.weight_grams)}</span>
          </span>
          {product.karat && (
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-[#D4AF37]/20 text-[#F3E5AB] font-medium">
              {product.karat}
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          {product.categories?.name && (
            <p
              className={`text-[11px] font-semibold mb-1 ${
                isIvory ? 'text-[#9A7418]' : 'text-[#D4AF37]'
              }`}
            >
              {product.categories.name}
            </p>
          )}
          <h3 className="font-serif-ar text-lg sm:text-xl font-bold leading-snug line-clamp-1">
            {product.name}
          </h3>
          {product.description && (
            <p
              className={`text-xs mt-1.5 line-clamp-2 leading-relaxed ${
                isIvory ? 'text-[#524E46]' : 'text-[#B5AD9C]'
              }`}
            >
              {product.description}
            </p>
          )}
        </div>

        <div className="space-y-3 pt-2 border-t border-[#D4AF37]/20">
          {/* Controlled Optional Price Row */}
          <div className="flex items-center justify-between">
            <span className={`text-xs ${isIvory ? 'text-[#666055]' : 'text-[#A39B8B]'}`}>
              السعر:
            </span>
            {showPrice ? (
              <span
                className={`font-serif-ar text-lg sm:text-xl font-bold ${
                  isIvory ? 'text-[#8C6711]' : 'text-[#F3E5AB]'
                }`}
              >
                {formatPrice(product.price, settings.currency)}
              </span>
            ) : (
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                  isIvory
                    ? 'bg-[#FAF7F0] text-[#7B5B12] border border-[#D4AF37]/40'
                    : 'bg-[#1C1A14] text-[#E6C762] border border-[#D4AF37]/30'
                }`}
              >
                {settings.price_placeholder || 'السعر عند الطلب'}
              </span>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-5 gap-2">
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={!product.in_stock}
              className={`col-span-4 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition cursor-pointer ${
                !product.in_stock
                  ? 'bg-neutral-700/40 text-neutral-400 cursor-not-allowed'
                  : justAdded
                  ? 'bg-emerald-600 text-white'
                  : 'gold-gradient-bg text-[#0A0A0C] hover:brightness-105 shadow-sm'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>أضيفت للسلة</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  <span>إضافة للسلة</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedProduct(product);
              }}
              title="معاينة الصور والتفاصيل"
              className={`col-span-1 inline-flex items-center justify-center rounded-xl border transition cursor-pointer ${
                isIvory
                  ? 'border-[#0E0E11]/20 text-[#0E0E11] hover:border-[#D4AF37] hover:bg-[#FAF7F0]'
                  : 'border-[#D4AF37]/35 text-[#F3E5AB] hover:bg-[#D4AF37]/15'
              }`}
            >
              <Eye className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

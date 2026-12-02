import { useState, useEffect } from 'react';
import {
  X,
  Scale,
  Award,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  ZoomIn,
  MessageCircle,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { formatPrice, formatWeight, shouldDisplayProductPrice } from '../lib/formatters';

export default function ProductDetailModal() {
  const { selectedProduct, setSelectedProduct, settings, addToCart } = useStore();
  const [activeIdx, setActiveIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setActiveIdx(0);
    setQuantity(1);
    setZoomed(false);
  }, [selectedProduct]);

  if (!selectedProduct) return null;

  const images =
    Array.isArray(selectedProduct.images) && selectedProduct.images.length > 0
      ? selectedProduct.images
      : ['/images/ring-royal-1.jpg'];

  const showPrice = shouldDisplayProductPrice(selectedProduct, settings);

  const handleOrderNow = () => {
    addToCart(selectedProduct, quantity, true);
    setSelectedProduct(null);
  };

  const whatsappUrl = settings.whatsapp_number
    ? `https://wa.me/${settings.whatsapp_number.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
        `مرحباً ${settings.store_name}، أرغب بالاستفسار عن قطعة: ${selectedProduct.name} (الوزن: ${selectedProduct.weight_grams} جم)`
      )}`
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto"
      onClick={() => setSelectedProduct(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl rounded-3xl bg-[#111116] border border-[#D4AF37]/45 text-[#FAF7F0] shadow-2xl overflow-hidden my-auto"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={() => setSelectedProduct(null)}
          className="absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-[#0A0A0C]/85 border border-[#D4AF37]/45 text-[#FAF7F0] flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#0A0A0C] transition cursor-pointer"
          aria-label="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Gallery Column */}
          <div className="md:col-span-6 bg-[#0A0A0C] p-4 sm:p-6 flex flex-col gap-3 border-b md:border-b-0 md:border-l border-[#D4AF37]/20">
            <div className="relative aspect-square rounded-2xl overflow-hidden border border-[#D4AF37]/30 bg-[#16161D]">
              <img
                src={images[activeIdx] || images[0]}
                alt={selectedProduct.name}
                onClick={() => setZoomed(!zoomed)}
                className={`w-full h-full object-cover transition-transform duration-300 cursor-zoom-in ${
                  zoomed ? 'scale-150 cursor-zoom-out' : 'scale-100'
                }`}
              />

              <button
                type="button"
                onClick={() => setZoomed(!zoomed)}
                className="absolute bottom-3 left-3 px-2.5 py-1.5 rounded-lg bg-[#0A0A0C]/80 border border-[#D4AF37]/35 text-[11px] text-[#F3E5AB] flex items-center gap-1"
              >
                <ZoomIn className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>{zoomed ? 'تصغير' : 'تكبير'}</span>
              </button>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((prev) => (prev - 1 + images.length) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0A0A0C]/80 border border-[#D4AF37]/45 text-[#FAF7F0] flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#0A0A0C] transition"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIdx((prev) => (prev + 1) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0A0A0C]/80 border border-[#D4AF37]/45 text-[#FAF7F0] flex items-center justify-center hover:bg-[#D4AF37] hover:text-[#0A0A0C] transition"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails Strip */}
            {images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveIdx(idx);
                      setZoomed(false);
                    }}
                    className={`w-16 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition cursor-pointer ${
                      activeIdx === idx
                        ? 'border-[#D4AF37] scale-105'
                        : 'border-white/15 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img src={imgUrl} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Specifications & Order Column */}
          <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {selectedProduct.categories?.name && (
                  <span className="px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-xs text-[#F3E5AB]">
                    {selectedProduct.categories.name}
                  </span>
                )}
                {selectedProduct.is_best_seller && (
                  <span className="px-3 py-1 rounded-full gold-gradient-bg text-[#0A0A0C] text-xs font-bold">
                    الأكثر مبيعاً
                  </span>
                )}
                {selectedProduct.sku && (
                  <span className="text-xs text-[#9C9484] font-mono">
                    رمز: {selectedProduct.sku}
                  </span>
                )}
              </div>

              <h2 className="font-serif-ar text-2xl sm:text-3xl font-bold text-[#FAF7F0]">
                {selectedProduct.name}
              </h2>

              {/* Price Display Box */}
              <div className="p-4 rounded-2xl bg-[#FAF7F0] text-[#0A0A0C] border border-[#D4AF37] flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#6B6456] font-medium">السعر المعتمد</p>
                  {showPrice ? (
                    <p className="font-serif-ar text-2xl sm:text-3xl font-bold text-[#8B6510]">
                      {formatPrice(selectedProduct.price, settings.currency)}
                    </p>
                  ) : (
                    <p className="font-serif-ar text-xl font-bold text-[#8B6510]">
                      {settings.price_placeholder || 'السعر عند الطلب'}
                    </p>
                  )}
                </div>
                <div className="text-left">
                  <p className="text-xs text-[#6B6456]">الوزن الصافي</p>
                  <p className="text-lg font-bold text-[#0A0A0C]">
                    {formatWeight(selectedProduct.weight_grams)}
                  </p>
                </div>
              </div>

              {/* Jewelry Weight & Karat Details */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#181820] border border-[#D4AF37]/25 flex items-center gap-3">
                  <Scale className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <div>
                    <p className="text-[11px] text-[#A39B8B]">وزن الذهب / القطعة</p>
                    <p className="text-sm font-bold text-[#FAF7F0]">
                      {formatWeight(selectedProduct.weight_grams)}
                    </p>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#181820] border border-[#D4AF37]/25 flex items-center gap-3">
                  <Award className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <div>
                    <p className="text-[11px] text-[#A39B8B]">العيار والنقاء</p>
                    <p className="text-sm font-bold text-[#FAF7F0]">
                      {selectedProduct.karat || 'عيار ٢١'}
                    </p>
                  </div>
                </div>
              </div>

              {selectedProduct.description && (
                <div>
                  <h4 className="text-xs font-bold text-[#D4AF37] mb-1">تفاصيل الصياغة والقطعة</h4>
                  <p className="text-sm text-[#D5CEBC] leading-relaxed">
                    {selectedProduct.description}
                  </p>
                </div>
              )}
            </div>

            {/* Quantity & Add to Cart Controls */}
            <div className="space-y-3 pt-4 border-t border-[#D4AF37]/20">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[#C8BFA8]">الكمية المطلوبة:</span>
                <div className="inline-flex items-center gap-3 bg-[#181820] border border-[#D4AF37]/35 rounded-xl px-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="text-[#F3E5AB] hover:text-[#D4AF37] p-1 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-6 text-center font-bold text-sm">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="text-[#F3E5AB] hover:text-[#D4AF37] p-1 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={!selectedProduct.in_stock}
                onClick={handleOrderNow}
                className="w-full py-3.5 px-5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg hover:brightness-105 transition disabled:opacity-50 cursor-pointer"
              >
                <ShoppingBag className="w-5 h-5" />
                <span>
                  {selectedProduct.in_stock
                    ? 'أضف إلى السلة وأكمل الطلب'
                    : 'غير متوفر حالياً'}
                </span>
              </button>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-950/50 border border-emerald-500/35 text-emerald-200 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 hover:bg-emerald-900/50 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>استفسار مباشر عبر واتساب</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

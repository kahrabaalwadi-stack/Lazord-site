import { useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  Scale,
  User,
  Phone,
  FileText,
} from 'lucide-react';
import { useStore } from '../contexts/StoreContext';
import { formatPrice, formatWeight, shouldDisplayProductPrice } from '../lib/formatters';
import type { Order } from '../types/jewelry';

export default function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    cartTotalWeight,
    settings,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!isCartOpen) return null;

  const pricedTotal = cart.reduce((sum, item) => {
    if (shouldDisplayProductPrice(item.product, settings) && item.product.price) {
      return sum + Number(item.product.price) * item.quantity;
    }
    return sum;
  }, 0);

  const allItemsPriced =
    cart.length > 0 &&
    cart.every((item) => shouldDisplayProductPrice(item.product, settings));

  const handleClose = () => {
    setIsCartOpen(false);
    setConfirmedOrder(null);
    setFormError(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (customerName.trim().length < 2) {
      setFormError('يرجى كتابة الاسم الكامل (حرفان على الأقل)');
      return;
    }

    const digitsOnly = customerPhone.replace(/[^0-9+]/g, '');
    if (digitsOnly.length < 8) {
      setFormError('يرجى إدخال رقم هاتف صحيح للتواصل وتأكيد الطلب');
      return;
    }

    if (cart.length === 0) {
      setFormError('سلة المشتريات فارغة');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_notes: customerNotes.trim(),
        prices_shown_at_order: settings.show_prices,
        currency: settings.currency,
        items: cart.map((c) => ({
          product_id: c.product.id,
          name: c.product.name,
          sku: c.product.sku,
          karat: c.product.karat,
          weight_grams: c.product.weight_grams,
          price: c.product.price,
          show_price: shouldDisplayProductPrice(c.product, settings),
          quantity: c.quantity,
          image: c.product.images?.[0] || '',
        })),
      };

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر إرسال الطلب، يرجى المحاولة مرة أخرى');
      }

      setConfirmedOrder(data);
      clearCart();
      setCustomerName('');
      setCustomerPhone('');
      setCustomerNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'حدث خطأ أثناء إرسال الطلب');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#0F0F14] border-r border-[#D4AF37]/40 h-full flex flex-col text-[#FAF7F0] shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 bg-[#14141B] border-b border-[#D4AF37]/25 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-serif-ar text-xl font-bold">سلة المجوهرات وإتمام الطلب</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-full border border-[#D4AF37]/30 hover:border-[#D4AF37] text-[#FAF7F0] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {confirmedOrder ? (
            <div className="my-6 p-6 rounded-2xl bg-[#FAF7F0] text-[#0A0A0C] border-2 border-[#D4AF37] text-center space-y-4 shadow-xl">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-600 text-white flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-serif-ar text-2xl font-bold text-[#0A0A0C]">
                تم استلام طلبك بنجاح!
              </h3>
              <p className="text-sm text-[#4A453B] leading-relaxed">
                شكراً لثقتك بـ <strong>{settings.store_name}</strong>. تم حفظ طلبك وسيقوم فريقنا
                بالتواصل معك قريباً لتأكيد التفاصيل والتوصيل.
              </p>

              <div className="p-4 rounded-xl bg-white border border-[#D4AF37]/45 text-right space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span className="text-[#6E6759]">رقم الطلب المرجعي:</span>
                  <span className="font-mono font-bold text-[#8C6711]">
                    {confirmedOrder.order_number}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6759]">الاسم:</span>
                  <span className="font-bold">{confirmedOrder.customer_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6759]">رقم الهاتف:</span>
                  <span dir="ltr" className="font-bold">
                    {confirmedOrder.customer_phone}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#6E6759]">إجمالي الوزن التقديري:</span>
                  <span className="font-bold">
                    {formatWeight(confirmedOrder.total_weight_grams)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 rounded-xl bg-[#0A0A0C] text-[#F3E5AB] font-bold text-sm hover:bg-[#19191F] transition cursor-pointer"
              >
                العودة إلى المتجر
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-[#181820] border border-[#D4AF37]/30 flex items-center justify-center text-[#D4AF37]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="font-serif-ar text-2xl text-[#FAF7F0]">سلة المشتريات فارغة</h3>
              <p className="text-sm text-[#A39B8B] max-w-xs mx-auto">
                تصفحي تشكيلتنا الفاخرة من الخواتم والعقود والأساور وأضيفي القطع المفضلة لديكِ.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="px-6 py-2.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm cursor-pointer"
              >
                تصفح المجوهرات
              </button>
            </div>
          ) : (
            <>
              {/* Cart Items List */}
              <div className="space-y-3">
                {cart.map(({ product, quantity }) => {
                  const showPrice = shouldDisplayProductPrice(product, settings);
                  return (
                    <div
                      key={product.id}
                      className="p-3.5 rounded-2xl bg-[#16161E] border border-[#D4AF37]/25 flex gap-3.5 items-center"
                    >
                      <img
                        src={product.images?.[0] || '/images/ring-royal-1.jpg'}
                        alt={product.name}
                        className="w-18 h-18 rounded-xl object-cover border border-[#D4AF37]/30 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-serif-ar font-bold text-base text-[#FAF7F0] truncate">
                          {product.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#BFB7A4] mt-0.5">
                          <span className="inline-flex items-center gap-1 text-[#F3E5AB]">
                            <Scale className="w-3 h-3 text-[#D4AF37]" />
                            {formatWeight(product.weight_grams)}
                          </span>
                          {product.karat && <span>• {product.karat}</span>}
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          {showPrice ? (
                            <span className="text-sm font-bold text-[#D4AF37]">
                              {formatPrice(Number(product.price) * quantity, settings.currency)}
                            </span>
                          ) : (
                            <span className="text-[11px] text-[#E6C762]">
                              {settings.price_placeholder || 'السعر عند الطلب'}
                            </span>
                          )}

                          <div className="inline-flex items-center gap-2 bg-[#0E0E13] border border-[#D4AF37]/30 rounded-lg px-2 py-1">
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, quantity - 1)}
                              className="text-[#F3E5AB] hover:text-[#D4AF37] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold w-4 text-center">{quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(product.id, quantity + 1)}
                              className="text-[#F3E5AB] hover:text-[#D4AF37] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                        title="حذف من السلة"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Cart Totals Summary */}
              <div className="p-4 rounded-2xl bg-[#FAF7F0] text-[#0A0A0C] border border-[#D4AF37] space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#595347]">إجمالي الوزن التقديري للقطع:</span>
                  <span className="font-bold">{formatWeight(cartTotalWeight)}</span>
                </div>
                {settings.show_prices && pricedTotal > 0 && (
                  <div className="flex items-center justify-between pt-2 border-t border-[#D4AF37]/30">
                    <span className="font-bold">
                      {allItemsPriced ? 'الإجمالي الكلي:' : 'إجمالي القطع المسعّرة:'}
                    </span>
                    <span className="font-serif-ar text-xl font-bold text-[#8C6711]">
                      {formatPrice(pricedTotal, settings.currency)}
                    </span>
                  </div>
                )}
                {!allItemsPriced && (
                  <p className="text-[11px] text-[#7A6226]">
                    * سيتم تأكيد السعر النهائي معك هاتفياً حسب وزن الذهب الدقيق وقت الاعتماد.
                  </p>
                )}
              </div>

              {/* Simple Order Submission Form (Full Name + Phone Number) */}
              <form
                onSubmit={handleSubmitOrder}
                className="p-5 rounded-2xl bg-[#15151D] border border-[#D4AF37]/35 space-y-4"
              >
                <div>
                  <h3 className="font-serif-ar text-xl font-bold text-[#F3E5AB]">
                    بيانات إرسال الطلب السريع
                  </h3>
                  <p className="text-xs text-[#A39B8B] mt-0.5">
                    أدخلي الاسم الكامل ورقم الجوال فقط وسنتواصل معك فوراً لتأكيد الطلب
                  </p>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                    الاسم الكامل <span className="text-[#D4AF37]">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="مثال: سارة عبد العزيز"
                      className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/30 text-sm text-[#FAF7F0] placeholder:text-[#6E685C] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                    رقم الهاتف / الجوال <span className="text-[#D4AF37]">*</span>
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+966 5X XXX XXXX"
                      className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/30 text-sm text-right text-[#FAF7F0] placeholder:text-[#6E685C] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                    ملاحظات إضافية كالمدينة أو المقاس (اختياري)
                  </label>
                  <div className="relative">
                    <FileText className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-3.5" />
                    <textarea
                      rows={2}
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      placeholder="مثال: مقاس الخاتم 7، التوصيل لمدينة الرياض..."
                      className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/30 text-sm text-[#FAF7F0] placeholder:text-[#6E685C] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm sm:text-base shadow-lg hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'جاري حفظ وإرسال الطلب...' : 'تأكيد وإرسال الطلب الآن'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

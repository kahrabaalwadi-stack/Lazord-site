import { useState } from 'react';
import {
  Phone,
  MessageCircle,
  Trash2,
  Scale,
  Search,
  Check,
  Edit3,
  Clock,
} from 'lucide-react';
import type { Order, OrderStatus } from '../../types/jewelry';
import {
  formatArabicDate,
  formatPrice,
  formatWeight,
  ORDER_STATUS_META,
} from '../../lib/formatters';

interface AdminOrdersTabProps {
  orders: Order[];
  loading: boolean;
  getAccessToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

export default function AdminOrdersTab({
  orders,
  loading,
  getAccessToken,
  onRefresh,
  notify,
}: AdminOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_phone.toLowerCase().includes(q) ||
        o.order_number.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const totalWeightAll = orders.reduce((s, o) => s + Number(o.total_weight_grams || 0), 0);

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    setBusyId(orderId);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/orders', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id: orderId, status }),
      });
      if (!res.ok) throw new Error('تعذر تحديث حالة الطلب');
      await onRefresh();
      notify('تم تحديث حالة الطلب بنجاح');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'خطأ أثناء التحديث', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveOrderDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    setBusyId(editingOrder.id);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/orders', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: editingOrder.id,
          customer_name: editingOrder.customer_name,
          customer_phone: editingOrder.customer_phone,
          customer_notes: editingOrder.customer_notes,
          admin_notes: editingOrder.admin_notes,
          status: editingOrder.status,
        }),
      });
      if (!res.ok) throw new Error('تعذر حفظ تعديلات الطلب');
      setEditingOrder(null);
      await onRefresh();
      notify('تم حفظ بيانات الطلب');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'حدث خطأ', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteOrder = async (orderId: number) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا الطلب نهائياً؟')) return;
    setBusyId(orderId);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/orders', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ id: orderId }),
      });
      if (!res.ok) throw new Error('تعذر حذف الطلب');
      await onRefresh();
      notify('تم حذف الطلب بنجاح');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'فشل الحذف', true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#14141C] border border-[#D4AF37]/25">
          <p className="text-xs text-[#A39B8B]">إجمالي الطلبات المستلمة</p>
          <p className="font-serif-ar text-3xl font-bold text-[#FAF7F0] mt-1">{orders.length}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#1A160D] border border-[#D4AF37]/50">
          <p className="text-xs text-[#F3E5AB]">طلبات جديدة بانتظار المراجعة</p>
          <p className="font-serif-ar text-3xl font-bold text-[#D4AF37] mt-1">{pendingCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#14141C] border border-[#D4AF37]/25">
          <p className="text-xs text-[#A39B8B]">طلبات مؤكدة ومكتملة</p>
          <p className="font-serif-ar text-3xl font-bold text-emerald-400 mt-1">
            {orders.filter((o) => o.status === 'confirmed' || o.status === 'completed').length}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-[#14141C] border border-[#D4AF37]/25">
          <p className="text-xs text-[#A39B8B]">إجمالي أوزان الذهب المطلوبة</p>
          <p className="font-serif-ar text-2xl font-bold text-[#F3E5AB] mt-1">
            {formatWeight(totalWeightAll)}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { key: 'all', label: 'الكل' },
            { key: 'pending', label: 'قيد المراجعة' },
            { key: 'confirmed', label: 'مؤكد' },
            { key: 'shipped', label: 'جاري التوصيل' },
            { key: 'completed', label: 'مكتمل' },
            { key: 'cancelled', label: 'ملغي' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition cursor-pointer ${
                statusFilter === tab.key
                  ? 'gold-gradient-bg text-[#0A0A0C]'
                  : 'bg-[#14141C] text-[#C8BFA8] border border-white/10 hover:border-[#D4AF37]/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم العميل، الهاتف، رقم الطلب..."
            className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-[#14141C] border border-[#D4AF37]/30 text-xs sm:text-sm text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
          />
        </div>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="p-12 text-center text-sm text-[#D4AF37]">جاري تحميل الطلبات...</div>
      ) : filtered.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#14141C] border border-[#D4AF37]/20 text-center text-sm text-[#A39B8B]">
          لا توجد طلبات مطابقة حالياً.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
            const cleanDigits = order.customer_phone.replace(/[^0-9]/g, '');

            return (
              <div
                key={order.id}
                className="p-5 rounded-2xl bg-[#13131A] border border-[#D4AF37]/30 space-y-4 shadow-md"
              >
                {/* Order Top Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#F3E5AB]">
                        #{order.order_number}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs border font-medium ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#9C9484]">
                        <Clock className="w-3.5 h-3.5" />
                        {formatArabicDate(order.created_at)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 pt-1">
                      <span className="font-serif-ar text-xl font-bold text-[#FAF7F0]">
                        {order.customer_name}
                      </span>
                      <a
                        href={`tel:${order.customer_phone}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 text-sm text-[#D4AF37] font-semibold hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{order.customer_phone}</span>
                      </a>
                      {cleanDigits.length >= 8 && (
                        <a
                          href={`https://wa.me/${cleanDigits}?text=${encodeURIComponent(
                            `مرحباً ${order.customer_name}، نتواصل معك بخصوص طلب المجوهرات رقم ${order.order_number}`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs hover:bg-emerald-900/60"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>واتساب العميل</span>
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Quick Status Selector & Edit/Delete */}
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={busyId === order.id}
                      value={order.status}
                      onChange={(e) =>
                        handleStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      className="px-3 py-2 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/40 text-xs text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                    >
                      <option value="pending">جديد • قيد المراجعة</option>
                      <option value="confirmed">مؤكد</option>
                      <option value="shipped">جاري التوصيل</option>
                      <option value="completed">مكتمل</option>
                      <option value="cancelled">ملغي</option>
                    </select>

                    <button
                      type="button"
                      onClick={() => setEditingOrder({ ...order })}
                      className="p-2 rounded-xl bg-[#1D1D26] border border-white/10 text-[#F3E5AB] hover:border-[#D4AF37] cursor-pointer"
                      title="تعديل بيانات الطلب أو إضافة ملاحظة"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={busyId === order.id}
                      onClick={() => handleDeleteOrder(order.id)}
                      className="p-2 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-300 hover:bg-rose-900/60 cursor-pointer"
                      title="حذف الطلب"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Ordered Items Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {(Array.isArray(order.items) ? order.items : []).map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-[#0C0C10] border border-white/10 flex items-center gap-3"
                    >
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover border border-[#D4AF37]/30 shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 text-xs">
                        <p className="font-bold text-[#FAF7F0] truncate">{item.name}</p>
                        <p className="text-[#BFB7A4]">
                          الكمية: <strong>{item.quantity}</strong> • الوزن:{' '}
                          {formatWeight(item.weight_grams)} {item.karat ? `(${item.karat})` : ''}
                        </p>
                        {item.price ? (
                          <p className="text-[#D4AF37] font-semibold">
                            {formatPrice(item.price * item.quantity, order.currency || 'ر.س')}
                          </p>
                        ) : (
                          <p className="text-[#9C9484]">سعر عند التأكيد</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Order Footer Summary & Notes */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#CFC7B4]">
                  <div className="space-y-1">
                    {order.customer_notes && (
                      <p>
                        <strong className="text-[#F3E5AB]">ملاحظة العميل:</strong>{' '}
                        {order.customer_notes}
                      </p>
                    )}
                    {order.admin_notes && (
                      <p className="text-amber-300">
                        <strong>ملاحظة الإدارة:</strong> {order.admin_notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 bg-[#FAF7F0] text-[#0A0A0C] px-3.5 py-2 rounded-xl font-bold">
                    <span className="inline-flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-[#8C6711]" />
                      إجمالي الوزن: {formatWeight(order.total_weight_grams)}
                    </span>
                    {order.total_price ? (
                      <span className="text-[#8C6711]">
                        | {formatPrice(order.total_price, order.currency || 'ر.س')}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveOrderDetails}
            className="w-full max-w-lg rounded-2xl bg-[#14141C] border border-[#D4AF37]/45 p-6 space-y-4 text-[#FAF7F0]"
          >
            <h3 className="font-serif-ar text-2xl font-bold text-[#F3E5AB]">
              تعديل الطلب #{editingOrder.order_number}
            </h3>

            <div>
              <label className="block text-xs text-[#C8BFA8] mb-1">اسم العميل</label>
              <input
                type="text"
                required
                value={editingOrder.customer_name}
                onChange={(e) =>
                  setEditingOrder({ ...editingOrder, customer_name: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/30 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#C8BFA8] mb-1">رقم الهاتف</label>
              <input
                type="text"
                required
                dir="ltr"
                value={editingOrder.customer_phone}
                onChange={(e) =>
                  setEditingOrder({ ...editingOrder, customer_phone: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/30 text-sm text-right"
              />
            </div>

            <div>
              <label className="block text-xs text-[#C8BFA8] mb-1">ملاحظات العميل</label>
              <textarea
                rows={2}
                value={editingOrder.customer_notes || ''}
                onChange={(e) =>
                  setEditingOrder({ ...editingOrder, customer_notes: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/30 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-[#F3E5AB] mb-1">
                ملاحظات الإدارة الخاصة (لحفظ تفاصيل الاتفاق أو الشحن)
              </label>
              <textarea
                rows={2}
                value={editingOrder.admin_notes || ''}
                onChange={(e) =>
                  setEditingOrder({ ...editingOrder, admin_notes: e.target.value })
                }
                placeholder="مثال: تم الاتصال وتأكيد مقاس الخاتم وموعد التسليم..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#0B0B0F] border border-[#D4AF37]/40 text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2.5 rounded-xl border border-white/15 text-xs hover:bg-white/5 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={busyId === editingOrder.id}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-xs cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>حفظ التغييرات</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

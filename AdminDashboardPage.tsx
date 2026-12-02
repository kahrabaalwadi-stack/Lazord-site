import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Gem,
  LayoutGrid,
  Settings,
  LogOut,
  ExternalLink,
  RefreshCw,
  UserCheck,
  Crown,
  ShieldCheck,
} from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import type { AdminAccessRequest, AdminRoleRecord, Order } from '../types/jewelry';
import BrandLogo from '../components/BrandLogo';
import AdminOrdersTab from '../components/admin/AdminOrdersTab';
import AdminProductsTab from '../components/admin/AdminProductsTab';
import AdminCategoriesTab from '../components/admin/AdminCategoriesTab';
import AdminSettingsTab from '../components/admin/AdminSettingsTab';
import AdminRequestsTab from '../components/admin/AdminRequestsTab';

type AdminTab = 'orders' | 'products' | 'categories' | 'settings' | 'admin_requests';

export default function AdminDashboardPage() {
  const { user, adminRole, isSuperAdmin, signOut, getAccessToken } = useAuth();
  const { settings, categories, products, refreshAll } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  const [accessRequests, setAccessRequests] = useState<AdminAccessRequest[]>([]);
  const [adminMembers, setAdminMembers] = useState<AdminRoleRecord[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(false);

  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);

  const notify = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('تعذر تحميل الطلبات');
      const data = await res.json();
      if (Array.isArray(data)) setOrders(data);
    } catch (err) {
      console.error('Admin orders error:', err);
    } finally {
      setOrdersLoading(false);
    }
  }, [getAccessToken]);

  const fetchAdminRequests = useCallback(async () => {
    if (!isSuperAdmin) return;
    setRequestsLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/admin-requests', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.requests)) setAccessRequests(data.requests);
      if (Array.isArray(data.admins)) setAdminMembers(data.admins);
    } catch (err) {
      console.error('Admin requests fetch error:', err);
    } finally {
      setRequestsLoading(false);
    }
  }, [getAccessToken, isSuperAdmin]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (isSuperAdmin) {
      fetchAdminRequests();
    }
  }, [isSuperAdmin, fetchAdminRequests]);

  // Real-time live listener for new customer orders (and access requests for Super Admin)
  useEffect(() => {
    const channel = supabase
      .channel('admin-orders-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          fetchOrders();
          if (payload.eventType === 'INSERT') {
            notify('وصل طلب مجوهرات جديد الآن!');
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'admin_access_requests' },
        (payload) => {
          if (isSuperAdmin) {
            fetchAdminRequests();
            if (payload.eventType === 'INSERT') {
              notify('وصل طلب صلاحية إدارة جديد للمراجعة');
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchOrders, fetchAdminRequests, isSuperAdmin, notify]);

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const pendingAdminRequestsCount = accessRequests.filter((r) => r.status === 'pending').length;

  const handleFullRefresh = async () => {
    await Promise.all([
      refreshAll(),
      fetchOrders(),
      isSuperAdmin ? fetchAdminRequests() : Promise.resolve(),
    ]);
    notify('تمت مزامنة كافة البيانات السحابية');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#FAF7F0] flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-2xl border ${
            toast.isError
              ? 'bg-rose-950 text-rose-200 border-rose-500/50'
              : 'bg-[#FAF7F0] text-[#0A0A0C] border-[#D4AF37]'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Top Admin Header */}
      <header className="sticky top-0 z-30 bg-[#101016]/95 backdrop-blur-md border-b border-[#D4AF37]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo settings={settings} compact />
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold ${
                isSuperAdmin
                  ? 'bg-[#1D170B] border-[#D4AF37]/50 text-[#F3E5AB]'
                  : 'bg-emerald-950/60 border-emerald-500/35 text-emerald-300'
              }`}
            >
              {isSuperAdmin ? (
                <>
                  <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>المدير العام الأساسي</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>مشرف معتمد ({adminRole})</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={handleFullRefresh}
              className="p-2.5 rounded-xl bg-[#181822] border border-white/10 text-[#F3E5AB] hover:border-[#D4AF37] cursor-pointer"
              title="تحديث البيانات"
            >
              <RefreshCw className="w-4 h-4" />
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF7F0] text-[#0A0A0C] font-bold text-xs hover:bg-white transition"
            >
              <span>معاينة المتجر</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/50 border border-rose-500/30 text-rose-200 text-xs hover:bg-rose-900/60 cursor-pointer"
              title={user?.email || 'تسجيل الخروج'}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shrink-0 transition cursor-pointer ${
              activeTab === 'orders'
                ? 'gold-gradient-bg text-[#0A0A0C]'
                : 'bg-[#16161F] text-[#D8D0BE] border border-white/10 hover:border-[#D4AF37]/40'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>طلبات العملاء</span>
            {pendingOrdersCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#0A0A0C] text-[#F3E5AB] text-[11px]">
                {pendingOrdersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shrink-0 transition cursor-pointer ${
              activeTab === 'products'
                ? 'gold-gradient-bg text-[#0A0A0C]'
                : 'bg-[#16161F] text-[#D8D0BE] border border-white/10 hover:border-[#D4AF37]/40'
            }`}
          >
            <Gem className="w-4 h-4" />
            <span>المنتجات والأوزان والأسعار ({products.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shrink-0 transition cursor-pointer ${
              activeTab === 'categories'
                ? 'gold-gradient-bg text-[#0A0A0C]'
                : 'bg-[#16161F] text-[#D8D0BE] border border-white/10 hover:border-[#D4AF37]/40'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>الأقسام والفئات ({categories.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shrink-0 transition cursor-pointer ${
              activeTab === 'settings'
                ? 'gold-gradient-bg text-[#0A0A0C]'
                : 'bg-[#16161F] text-[#D8D0BE] border border-white/10 hover:border-[#D4AF37]/40'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>هوية المتجر ومحتوى الواجهة</span>
          </button>

          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setActiveTab('admin_requests')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shrink-0 transition cursor-pointer ${
                activeTab === 'admin_requests'
                  ? 'gold-gradient-bg text-[#0A0A0C]'
                  : 'bg-[#1A160D] text-[#F3E5AB] border border-[#D4AF37]/45 hover:border-[#D4AF37]'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>طلبات وصلاحيات المشرفين</span>
              {pendingAdminRequestsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px]">
                  {pendingAdminRequestsCount}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {activeTab === 'orders' && (
          <AdminOrdersTab
            orders={orders}
            loading={ordersLoading}
            getAccessToken={getAccessToken}
            onRefresh={fetchOrders}
            notify={notify}
          />
        )}

        {activeTab === 'products' && (
          <AdminProductsTab
            products={products}
            categories={categories}
            settings={settings}
            getAccessToken={getAccessToken}
            onRefresh={refreshAll}
            notify={notify}
          />
        )}

        {activeTab === 'categories' && (
          <AdminCategoriesTab
            categories={categories}
            getAccessToken={getAccessToken}
            onRefresh={refreshAll}
            notify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <AdminSettingsTab
            settings={settings}
            getAccessToken={getAccessToken}
            onRefresh={refreshAll}
            notify={notify}
          />
        )}

        {activeTab === 'admin_requests' && isSuperAdmin && (
          <AdminRequestsTab
            requests={accessRequests}
            admins={adminMembers}
            loading={requestsLoading}
            getAccessToken={getAccessToken}
            onRefresh={fetchAdminRequests}
            notify={notify}
          />
        )}
      </main>
    </div>
  );
}

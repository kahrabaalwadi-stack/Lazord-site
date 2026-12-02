import { useState } from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Ban,
  Crown,
  Mail,
} from 'lucide-react';
import type { AdminAccessRequest, AdminRoleRecord } from '../../types/jewelry';
import { formatArabicDate } from '../../lib/formatters';

interface AdminRequestsTabProps {
  requests: AdminAccessRequest[];
  admins: AdminRoleRecord[];
  loading: boolean;
  getAccessToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}

const REQUEST_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  pending: {
    label: 'قيد الانتظار (Pending)',
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
  },
  approved: {
    label: 'تمت الموافقة (Approved)',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  rejected: {
    label: 'مرفوض (Rejected)',
    cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40',
  },
  revoked: {
    label: 'ملغى الصلاحية (Revoked)',
    cls: 'bg-neutral-500/20 text-neutral-300 border-neutral-500/40',
  },
};

export default function AdminRequestsTab({
  requests,
  admins,
  loading,
  getAccessToken,
  onRefresh,
  notify,
}: AdminRequestsTabProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredRequests =
    statusFilter === 'all'
      ? requests
      : requests.filter((r) => r.status === statusFilter);

  const handleRequestAction = async (requestId: number, action: 'approve' | 'reject') => {
    setBusyKey(`req-${requestId}`);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin-requests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, requestId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر تنفيذ العملية');

      await onRefresh();
      notify(
        action === 'approve'
          ? 'تمت الموافقة ومنح صلاحية مشرف (Admin) بنجاح'
          : 'تم رفض طلب الصلاحية'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'حدث خطأ', true);
    } finally {
      setBusyKey(null);
    }
  };

  const handleRevokeAdmin = async (roleRecord: AdminRoleRecord) => {
    if (roleRecord.role === 'super_admin') return;
    if (
      !window.confirm(
        `هل أنت متأكد من إلغاء صلاحيات المشرف (${roleRecord.email})؟ سيتم منعه فوراً من الوصول إلى لوحة التحكم.`
      )
    ) {
      return;
    }

    setBusyKey(`role-${roleRecord.id}`);
    try {
      const token = await getAccessToken();
      const res = await fetch('/api/admin-requests', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'revoke', roleId: roleRecord.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'تعذر إلغاء الصلاحية');

      await onRefresh();
      notify('تم إلغاء صلاحية المشرف بنجاح');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'حدث خطأ', true);
    } finally {
      setBusyKey(null);
    }
  };

  const activeAdmins = admins.filter((a) => a.is_active);

  return (
    <div className="space-y-8">
      {/* Section 1: Pending & Historical Admin Access Requests */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif-ar text-2xl font-bold text-[#F3E5AB]">
              طلبات الحصول على صلاحية إدارة (Admin Requests)
            </h3>
            <p className="text-xs text-[#A39B8B]">
              قسم حصري للمدير العام الأساسي لمراجعة طلبات المشرفين الجدد وقبولها أو رفضها
            </p>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto">
            {[
              { key: 'all', label: `الكل (${requests.length})` },
              {
                key: 'pending',
                label: `قيد الانتظار (${requests.filter((r) => r.status === 'pending').length})`,
              },
              { key: 'approved', label: 'المعتمدة' },
              { key: 'rejected', label: 'المرفوضة' },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
                  statusFilter === f.key
                    ? 'gold-gradient-bg text-[#0A0A0C]'
                    : 'bg-[#14141C] text-[#C8BFA8] border border-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-[#D4AF37]">
            جاري تحميل طلبات المشرفين...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#13131A] border border-[#D4AF37]/20 text-center text-sm text-[#A39B8B]">
            لا توجد طلبات صلاحية إدارة مطابقة حالياً.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRequests.map((reqItem) => {
              const badge =
                REQUEST_STATUS_BADGE[reqItem.status] || REQUEST_STATUS_BADGE.pending;
              const isBusy = busyKey === `req-${reqItem.id}`;

              return (
                <div
                  key={reqItem.id}
                  className="p-4 sm:p-5 rounded-2xl bg-[#13131A] border border-[#D4AF37]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-[#FAF7F0]">
                        <Mail className="w-4 h-4 text-[#D4AF37]" />
                        <span dir="ltr">{reqItem.email}</span>
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs border font-medium ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {reqItem.applicant_name && (
                      <p className="text-xs text-[#E5DEC9]">
                        الاسم المقدم: <strong>{reqItem.applicant_name}</strong>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#9C9484]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        تاريخ الطلب: {formatArabicDate(reqItem.requested_at)}
                      </span>
                      {reqItem.reviewed_at && (
                        <span>آخر تحديث: {formatArabicDate(reqItem.reviewed_at)}</span>
                      )}
                    </div>
                  </div>

                  {/* Approve / Reject Controls */}
                  <div className="flex items-center gap-2.5 shrink-0">
                    {reqItem.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRequestAction(reqItem.id, 'approve')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>موافقة ومنح صلاحية مشرف</span>
                      </button>
                    )}

                    {reqItem.status === 'pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRequestAction(reqItem.id, 'reject')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 hover:bg-rose-900/70 text-rose-200 font-bold text-xs transition cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>رفض</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Active Administrators & Privilege Revocation */}
      <div className="p-6 rounded-2xl bg-[#13131A] border border-[#D4AF37]/30 space-y-4">
        <div>
          <h3 className="font-serif-ar text-2xl font-bold text-[#FAF7F0]">
            المشرفون المعتمدون حالياً ({activeAdmins.length})
          </h3>
          <p className="text-xs text-[#A39B8B]">
            حساب المدير العام الأساسي محمي دائماً؛ ويمكنك سحب وإلغاء صلاحية أي مشرف آخر فوراً
          </p>
        </div>

        <div className="space-y-2.5">
          {activeAdmins.map((adm) => {
            const isSuper = adm.role === 'super_admin';
            const isBusy = busyKey === `role-${adm.id}`;

            return (
              <div
                key={adm.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSuper
                    ? 'bg-[#1A160D] border-[#D4AF37]/60'
                    : 'bg-[#0C0C10] border-white/10'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  {isSuper ? (
                    <Crown className="w-5 h-5 text-[#D4AF37]" />
                  ) : (
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  )}
                  <div>
                    <p dir="ltr" className="font-mono text-sm font-bold text-[#FAF7F0] text-right">
                      {adm.email}
                    </p>
                    <p className="text-[11px] text-[#A39B8B]">
                      {isSuper
                        ? 'المدير العام الأساسي (Super Admin) — حساب محمي غير قابل للإزالة'
                        : `مشرف معتمد (Admin) • منذ ${formatArabicDate(adm.created_at)}`}
                    </p>
                  </div>
                </div>

                {isSuper ? (
                  <span className="self-start sm:self-auto px-3 py-1 rounded-full gold-gradient-bg text-[#0A0A0C] text-xs font-bold">
                    المالك الرئيسي المحمي
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRevokeAdmin(adm)}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs font-semibold hover:bg-rose-900/70 transition cursor-pointer disabled:opacity-50"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>إلغاء صلاحية الإدارة</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

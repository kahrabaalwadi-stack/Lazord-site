import supabase from './db-client.js';
import { verifyAdminRole } from './_admin-guard.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const guard = await verifyAdminRole(req);
    if (guard.ok) {
      return res.status(200).json({
        authorized: true,
        role: guard.role,
        userId: guard.user.id,
        email: guard.user.email,
      });
    }

    // If token is valid for an authenticated non-admin user, check if they have a pending/rejected request
    const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
    const token = String(authHeader).replace(/^Bearer\s+/i, '').trim();
    if (token) {
      const { data: authData } = await supabase.auth.getUser(token);
      const user = authData?.user;
      if (user) {
        const { data: reqRow } = await supabase
          .from('admin_access_requests')
          .select('status, requested_at')
          .or(`user_id.eq.${user.id},email.eq.${String(user.email || '').toLowerCase()}`)
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (reqRow?.status === 'pending') {
          return res.status(403).json({
            authorized: false,
            role: null,
            requestStatus: 'pending',
            error:
              'طلب صلاحية الإدارة الخاص بك قيد المراجعة حالياً (Pending). لا يمكنك الدخول إلى لوحة التحكم قبل موافقة المدير العام.',
          });
        }

        if (reqRow?.status === 'rejected') {
          return res.status(403).json({
            authorized: false,
            role: null,
            requestStatus: 'rejected',
            error: 'تم رفض طلب صلاحية الإدارة الخاص بهذا الحساب.',
          });
        }

        if (reqRow?.status === 'revoked') {
          return res.status(403).json({
            authorized: false,
            role: null,
            requestStatus: 'revoked',
            error: 'تم إلغاء صلاحيات الإدارة الخاصة بهذا الحساب من قِبل المدير العام.',
          });
        }
      }
    }

    return res.status(guard.status).json({
      authorized: false,
      role: null,
      requestStatus: 'none',
      error: guard.error,
    });
  } catch (err) {
    console.error('Admin session API error:', err);
    return res.status(500).json({ error: err.message || 'خطأ في التحقق من الصلاحية' });
  }
}

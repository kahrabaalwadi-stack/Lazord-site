import supabase from './db-client.js';

// Immutable Supabase Auth UUID of the sole initial Super Admin (basem123@gmail.com)
const INITIAL_SUPER_ADMIN_UID = 'e2c361d4-d4d5-4604-9c12-21474450ab6d';
const LEGACY_DEMO_UID = '85d57c48-3c86-4213-8f23-72e508130e8b';

let legacyPurged = false;

async function ensureLegacyDemoPurged() {
  if (legacyPurged || !supabase.auth?.admin?.deleteUser) return;
  legacyPurged = true;
  try {
    await supabase.from('admin_roles').delete().eq('user_id', LEGACY_DEMO_UID);
    await supabase.auth.admin.deleteUser(LEGACY_DEMO_UID);
  } catch {
    // Already removed
  }
}

/**
 * Cryptographically verifies:
 * 1. Valid Supabase Auth JWT + verified email
 * 2. Server-only `user.app_metadata.role` (unwritable by any client token)
 * 3. Matching active record in `admin_roles` bound by `user.id`
 * 4. Strict enforcement that ONLY INITIAL_SUPER_ADMIN_UID can hold 'super_admin'
 */
export async function verifyAdminRole(req, { requireSuper = false } = {}) {
  await ensureLegacyDemoPurged();

  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  const token = String(authHeader).replace(/^Bearer\s+/i, '').trim();

  if (!token) {
    return {
      ok: false,
      status: 401,
      error: 'يرجى تسجيل الدخول للوصول إلى لوحة الإدارة',
    };
  }

  const { data: authData, error: authError } = await supabase.auth.getUser(token);
  const user = authData?.user;

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      error: 'جلسة المصادقة غير صالحة أو منتهية الصلاحية',
    };
  }

  if (!user.email_confirmed_at) {
    return {
      ok: false,
      status: 403,
      error: 'يجب التحقق من البريد الإلكتروني للحساب أولاً',
    };
  }

  const { data: roleRow, error: roleError } = await supabase
    .from('admin_roles')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (roleError || !roleRow) {
    return {
      ok: false,
      status: 403,
      error: 'غير مصرح لهذا الحساب بالوصول إلى لوحة الإدارة',
    };
  }

  // Enforce that ONLY the initial Super Admin UUID can ever hold super_admin
  if (roleRow.role === 'super_admin' && user.id !== INITIAL_SUPER_ADMIN_UID) {
    await supabase.from('admin_roles').delete().eq('id', roleRow.id);
    return {
      ok: false,
      status: 403,
      error: 'رفض أمني: محاولة انتحال صلاحية المدير العام غير مصرح بها',
    };
  }

  // One-time server-side stamp of app_metadata.role on the initial Super Admin UUID
  let effectiveAppRole = user.app_metadata?.role;
  if (
    user.id === INITIAL_SUPER_ADMIN_UID &&
    roleRow.role === 'super_admin' &&
    effectiveAppRole !== 'super_admin' &&
    supabase.auth?.admin?.updateUserById
  ) {
    await supabase.auth.admin.updateUserById(INITIAL_SUPER_ADMIN_UID, {
      app_metadata: { role: 'super_admin' },
    });
    effectiveAppRole = 'super_admin';
  }

  // Require cryptographic match with server-controlled app_metadata.role
  // (Prevents any client-side self-modification of roles or approval status)
  if (effectiveAppRole !== roleRow.role || (effectiveAppRole !== 'super_admin' && effectiveAppRole !== 'admin')) {
    if (user.id !== INITIAL_SUPER_ADMIN_UID) {
      await supabase.from('admin_roles').delete().eq('id', roleRow.id);
    }
    return {
      ok: false,
      status: 403,
      error: 'لا يمتلك هذا الحساب صلاحية إدارة موثقة من الخادم',
    };
  }

  if (requireSuper && roleRow.role !== 'super_admin') {
    return {
      ok: false,
      status: 403,
      error: 'هذه العملية مخصصة للمدير العام الأساسي (Super Admin) فقط',
    };
  }

  return {
    ok: true,
    user,
    role: roleRow.role,
    roleRow,
  };
}

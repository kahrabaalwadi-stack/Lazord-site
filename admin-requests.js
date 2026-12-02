import supabase from './db-client.js';
import { verifyAdminRole } from './_admin-guard.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function findAuthUserByEmail(email) {
  if (!supabase.auth?.admin?.listUsers) return null;
  try {
    let page = 1;
    while (page <= 10) {
      const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
      if (error || !data?.users?.length) break;
      const match = data.users.find(
        (u) => String(u.email || '').toLowerCase() === email.toLowerCase()
      );
      if (match) return match;
      if (data.users.length < 200) break;
      page += 1;
    }
  } catch {
    return null;
  }
  return null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    // Public Endpoint: Submit an Admin Access Request (Saved strictly as Pending with ZERO privileges)
    if (req.method === 'POST') {
      const rawEmail = String(req.body?.email || '').trim().toLowerCase();
      const applicantName = String(req.body?.applicant_name || '').trim();
      const rawPassword = req.body?.password ? String(req.body.password) : '';

      if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
        return res.status(400).json({ error: 'يرجى إدخال عنوان بريد إلكتروني صحيح' });
      }

      if (rawPassword && rawPassword.length < 8) {
        return res
          .status(400)
          .json({ error: 'يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل' });
      }

      // 1. Protect existing Super Admin and active Admins
      const { data: existingAdmin } = await supabase
        .from('admin_roles')
        .select('id, role, is_active')
        .eq('email', rawEmail)
        .maybeSingle();

      if (existingAdmin && existingAdmin.role === 'super_admin') {
        return res.status(403).json({ error: 'حساب المدير العام محمي ولا يقبل طلبات خارجية' });
      }

      if (existingAdmin && existingAdmin.is_active) {
        return res
          .status(400)
          .json({ error: 'هذا البريد الإلكتروني يمتلك صلاحية إدارة فعّالة بالفعل' });
      }

      // 2. Prevent duplicate pending requests
      const { data: pendingReq } = await supabase
        .from('admin_access_requests')
        .select('id, status')
        .eq('email', rawEmail)
        .eq('status', 'pending')
        .maybeSingle();

      if (pendingReq) {
        return res
          .status(400)
          .json({ error: 'يوجد طلب صلاحية إدارة قيد الانتظار بالفعل لهذا البريد الإلكتروني' });
      }

      // 3. Provision or link unprivileged Auth identity (app_metadata.role = 'pending_applicant' — NO admin access)
      let applicantUserId = null;
      const existingUser = await findAuthUserByEmail(rawEmail);

      if (existingUser) {
        applicantUserId = existingUser.id;
        if (rawPassword && !existingAdmin && supabase.auth?.admin?.updateUserById) {
          await supabase.auth.admin.updateUserById(existingUser.id, {
            password: rawPassword,
            email_confirm: true,
            app_metadata: { role: 'pending_applicant' },
          });
        }
      } else if (rawPassword && supabase.auth?.admin?.createUser) {
        const { data: created, error: createErr } = await supabase.auth.admin.createUser({
          email: rawEmail,
          password: rawPassword,
          email_confirm: true,
          app_metadata: { role: 'pending_applicant' },
        });
        if (!createErr && created?.user) {
          applicantUserId = created.user.id;
        }
      }

      const { data: inserted, error: insertError } = await supabase
        .from('admin_access_requests')
        .insert({
          user_id: applicantUserId,
          email: rawEmail,
          applicant_name: applicantName,
          status: 'pending',
          requested_at: new Date().toISOString(),
        })
        .select('id, email, applicant_name, status, requested_at')
        .single();

      if (insertError) throw insertError;

      return res.status(201).json({
        ok: true,
        request: inserted,
        message:
          'تم استلام طلب صلاحية الإدارة بنجاح وحالته الآن قيد الانتظار (Pending) لحين مراجعة المدير العام.',
      });
    }

    // Super Admin ONLY Endpoints below: GET, PUT, DELETE
    const guard = await verifyAdminRole(req, { requireSuper: true });
    if (!guard.ok) {
      return res.status(guard.status).json({ error: guard.error });
    }

    if (req.method === 'GET') {
      const [{ data: requests, error: reqErr }, { data: admins, error: admErr }] =
        await Promise.all([
          supabase
            .from('admin_access_requests')
            .select('*')
            .order('requested_at', { ascending: false }),
          supabase
            .from('admin_roles')
            .select('*')
            .order('id', { ascending: true }),
        ]);

      if (reqErr) throw reqErr;
      if (admErr) throw admErr;

      return res.status(200).json({
        requests: requests || [],
        admins: admins || [],
      });
    }

    if (req.method === 'PUT') {
      const { action, requestId, roleId } = req.body || {};
      const now = new Date().toISOString();

      if (action === 'approve') {
        if (!requestId) {
          return res.status(400).json({ error: 'معرف الطلب مطلوب للموافقة' });
        }

        const { data: reqRow, error: findErr } = await supabase
          .from('admin_access_requests')
          .select('*')
          .eq('id', requestId)
          .single();

        if (findErr || !reqRow) {
          return res.status(404).json({ error: 'لم يتم العثور على الطلب' });
        }

        let targetUserId = reqRow.user_id;
        if (!targetUserId) {
          const found = await findAuthUserByEmail(reqRow.email);
          if (found) {
            targetUserId = found.id;
          } else if (supabase.auth?.admin?.createUser) {
            const { data: created, error: createErr } = await supabase.auth.admin.createUser({
              email: reqRow.email,
              email_confirm: true,
              app_metadata: { role: 'admin' },
            });
            if (createErr) throw createErr;
            targetUserId = created?.user?.id || null;
          }
        }

        if (!targetUserId) {
          return res.status(400).json({
            error: 'تعذر ربط الحساب بمعرف مصادقة موثق',
          });
        }

        const { data: existingRole } = await supabase
          .from('admin_roles')
          .select('*')
          .eq('user_id', targetUserId)
          .maybeSingle();

        if (existingRole?.role === 'super_admin') {
          return res.status(403).json({ error: 'لا يمكن تعديل صلاحيات المدير العام الأساسي' });
        }

        // Trusted server-side role assignment in app_metadata
        if (supabase.auth?.admin?.updateUserById) {
          const { error: metaErr } = await supabase.auth.admin.updateUserById(targetUserId, {
            email_confirm: true,
            app_metadata: { role: 'admin' },
          });
          if (metaErr) throw metaErr;
        }

        if (existingRole) {
          const { error: updRoleErr } = await supabase
            .from('admin_roles')
            .update({
              role: 'admin',
              is_active: true,
              granted_by: guard.user.id,
              updated_at: now,
            })
            .eq('id', existingRole.id);
          if (updRoleErr) throw updRoleErr;
        } else {
          const { error: insRoleErr } = await supabase.from('admin_roles').insert({
            user_id: targetUserId,
            email: reqRow.email,
            role: 'admin',
            is_active: true,
            granted_by: guard.user.id,
            created_at: now,
            updated_at: now,
          });
          if (insRoleErr) throw insRoleErr;
        }

        const { data: updatedReq, error: updReqErr } = await supabase
          .from('admin_access_requests')
          .update({
            user_id: targetUserId,
            status: 'approved',
            reviewed_at: now,
            reviewed_by: guard.user.id,
          })
          .eq('id', requestId)
          .select('*')
          .single();

        if (updReqErr) throw updReqErr;
        return res.status(200).json({ ok: true, request: updatedReq });
      }

      if (action === 'reject') {
        if (!requestId) {
          return res.status(400).json({ error: 'معرف الطلب مطلوب للرفض' });
        }

        const { data: reqRow, error: findErr } = await supabase
          .from('admin_access_requests')
          .select('*')
          .eq('id', requestId)
          .single();

        if (findErr || !reqRow) {
          return res.status(404).json({ error: 'لم يتم العثور على الطلب' });
        }

        if (reqRow.user_id) {
          const { data: existingRole } = await supabase
            .from('admin_roles')
            .select('*')
            .eq('user_id', reqRow.user_id)
            .maybeSingle();

          if (existingRole?.role === 'super_admin') {
            return res.status(403).json({ error: 'حساب المدير العام الأساسي محمي من التعديل' });
          }

          if (existingRole) {
            await supabase
              .from('admin_roles')
              .update({ is_active: false, updated_at: now })
              .eq('id', existingRole.id);
          }

          if (supabase.auth?.admin?.updateUserById) {
            await supabase.auth.admin.updateUserById(reqRow.user_id, {
              app_metadata: { role: 'rejected' },
            });
          }
        }

        const { data: updatedReq, error: updReqErr } = await supabase
          .from('admin_access_requests')
          .update({
            status: 'rejected',
            reviewed_at: now,
            reviewed_by: guard.user.id,
          })
          .eq('id', requestId)
          .select('*')
          .single();

        if (updReqErr) throw updReqErr;
        return res.status(200).json({ ok: true, request: updatedReq });
      }

      if (action === 'revoke') {
        if (!roleId) {
          return res.status(400).json({ error: 'معرف صلاحية المشرف مطلوب' });
        }

        const { data: targetRole, error: roleFindErr } = await supabase
          .from('admin_roles')
          .select('*')
          .eq('id', roleId)
          .single();

        if (roleFindErr || !targetRole) {
          return res.status(404).json({ error: 'لم يتم العثور على سجل المشرف' });
        }

        if (targetRole.role === 'super_admin') {
          return res
            .status(403)
            .json({ error: 'لا يمكن إلغاء أو تغيير صلاحيات المدير العام الأساسي' });
        }

        const { error: revokeErr } = await supabase
          .from('admin_roles')
          .update({ is_active: false, updated_at: now })
          .eq('id', targetRole.id);

        if (revokeErr) throw revokeErr;

        if (supabase.auth?.admin?.updateUserById) {
          await supabase.auth.admin.updateUserById(targetRole.user_id, {
            app_metadata: { role: 'revoked' },
          });
        }

        await supabase
          .from('admin_access_requests')
          .update({
            status: 'revoked',
            reviewed_at: now,
            reviewed_by: guard.user.id,
          })
          .eq('user_id', targetRole.user_id);

        return res.status(200).json({ ok: true });
      }

      return res.status(400).json({ error: 'إجراء غير صالح' });
    }

    if (req.method === 'DELETE') {
      const requestId = req.body?.requestId || req.query?.requestId;
      if (!requestId) return res.status(400).json({ error: 'معرف الطلب مطلوب' });

      const { data: reqRow } = await supabase
        .from('admin_access_requests')
        .select('*')
        .eq('id', requestId)
        .maybeSingle();

      if (reqRow?.user_id) {
        const { data: rRow } = await supabase
          .from('admin_roles')
          .select('*')
          .eq('user_id', reqRow.user_id)
          .maybeSingle();

        if (rRow?.role === 'super_admin') {
          return res.status(403).json({ error: 'حساب المدير العام محمي' });
        }
        if (rRow) {
          await supabase.from('admin_roles').delete().eq('id', rRow.id);
        }
        if (supabase.auth?.admin?.deleteUser) {
          await supabase.auth.admin.deleteUser(reqRow.user_id);
        }
      }

      await supabase.from('admin_access_requests').delete().eq('id', requestId);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Admin requests API error:', err);
    return res.status(500).json({ error: err.message || 'خطأ في الخادم' });
  }
}

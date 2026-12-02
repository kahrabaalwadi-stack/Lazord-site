import { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  UserPlus,
  User,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import supabase from '../lib/supabase';
import { signInWithGoogle } from '../lib/googleAuth';
import { useAuth } from '../contexts/AuthContext';
import { useStore } from '../contexts/StoreContext';
import BrandLogo from '../components/BrandLogo';

type ViewMode = 'login' | 'request_access' | 'forgot_password';

export default function AdminLoginPage() {
  const {
    user,
    adminRole,
    loading,
    denialMessage,
    clearDenialMessage,
    passwordRecoveryMode,
    clearPasswordRecoveryMode,
    refreshAdminRole,
  } = useAuth();
  const { settings } = useStore();

  const [mode, setMode] = useState<ViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [applicantName, setApplicantName] = useState('');
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!loading && user && (adminRole === 'super_admin' || adminRole === 'admin') && !passwordRecoveryMode) {
    return <Navigate to="/admin" replace />;
  }

  const switchMode = (nextMode: ViewMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
    clearDenialMessage();
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    clearDenialMessage();

    if (!email.trim() || password.length < 6) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني وكلمة المرور بشكل صحيح');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message === 'Invalid login credentials'
            ? 'بيانات الدخول غير صحيحة أو الحساب غير معتمد'
            : err.message
          : 'تعذر تسجيل الدخول'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestAccessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    clearDenialMessage();

    if (!email.trim()) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني لتقديم الطلب');
      return;
    }

    if (password && password.length < 8) {
      setErrorMsg('يجب أن لا تقل كلمة المرور عن ٨ أحرف');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/admin-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          applicant_name: applicantName.trim(),
          password: password || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'تعذر إرسال طلب الصلاحية');
      }

      setInfoMsg(
        data.message ||
          'تم حفظ طلب صلاحية الإدارة بحالة قيد الانتظار (Pending). سيتمكن حسابك من الدخول فور موافقة المدير العام.'
      );
      setPassword('');
      setApplicantName('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'فشل إرسال الطلب');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim()) {
      setErrorMsg('يرجى إدخال البريد الإلكتروني المعتمد');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/admin/login`,
        }
      );
      if (error) throw error;
      setInfoMsg(
        'إذا كان البريد مسجلاً ومعتمداً، فقد تم إرسال رابط التحقق وتعيين كلمة المرور إلى بريدك الإلكتروني.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إرسال رابط استعادة كلمة المرور');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateRecoveredPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newRecoveryPassword.length < 8) {
      setErrorMsg('يرجى اختيار كلمة مرور قوية لا تقل عن ٨ أحرف');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newRecoveryPassword,
      });
      if (error) throw error;
      clearPasswordRecoveryMode();
      await refreshAdminRole();
      setInfoMsg('تم تحديث كلمة المرور بنجاح!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحديث كلمة المرور');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#FAF7F0] flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo settings={settings} compact />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#F3E5AB] hover:text-[#D4AF37] border border-[#D4AF37]/30 px-3 py-2 rounded-xl"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للمتجر</span>
          </Link>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-[#121218] border border-[#D4AF37]/40 shadow-2xl space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/45 flex items-center justify-center text-[#D4AF37]">
              {mode === 'request_access' ? (
                <UserPlus className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>
            <h1 className="font-serif-ar text-2xl sm:text-3xl font-bold text-[#FAF7F0]">
              {passwordRecoveryMode
                ? 'تعيين كلمة مرور جديدة'
                : mode === 'request_access'
                ? 'طلب صلاحية إدارة المتجر'
                : mode === 'forgot_password'
                ? 'استعادة أو تفعيل كلمة المرور'
                : 'بوابة الإدارة المعتمدة'}
            </h1>
            <p className="text-xs sm:text-sm text-[#A39B8B]">
              {passwordRecoveryMode
                ? 'أدخل كلمة المرور الجديدة لحسابك المعتمد'
                : mode === 'request_access'
                ? 'يتم حفظ الطلب بحالة انتظار (Pending) ولا يُمنح الوصول إلا بعد اعتماد المدير العام الأساسي'
                : 'الدخول مقتصر حصرياً على المدير العام والمشرفين المعتمدين'}
            </p>
          </div>

          {/* Mode Switcher Tabs (Sign In vs Request Admin Access) */}
          {!passwordRecoveryMode && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#0A0A0E] border border-[#D4AF37]/25">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  mode === 'login'
                    ? 'gold-gradient-bg text-[#0A0A0C]'
                    : 'text-[#C8BFA8] hover:text-[#FAF7F0]'
                }`}
              >
                تسجيل دخول المشرفين
              </button>
              <button
                type="button"
                onClick={() => switchMode('request_access')}
                className={`py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  mode === 'request_access'
                    ? 'gold-gradient-bg text-[#0A0A0C]'
                    : 'text-[#C8BFA8] hover:text-[#FAF7F0]'
                }`}
              >
                طلب صلاحية إدارة
              </button>
            </div>
          )}

          {/* Server Denial / Error / Info Banners */}
          {denialMessage && (
            <div className="p-3.5 rounded-xl bg-amber-950/75 border border-amber-500/45 text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{denialMessage}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2">
              <Clock className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* Password Recovery Form */}
          {passwordRecoveryMode ? (
            <form onSubmit={handleUpdateRecoveredPassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                  كلمة المرور الجديدة (٨ أحرف على الأقل)
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    dir="ltr"
                    value={newRecoveryPassword}
                    onChange={(e) => setNewRecoveryPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm shadow-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'جاري التحديث...' : 'حفظ كلمة المرور والدخول'}
              </button>
            </form>
          ) : mode === 'login' ? (
            <>
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                    البريد الإلكتروني المعتمد
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-[#E5DEC9]">كلمة المرور</label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot_password')}
                      className="text-[11px] text-[#D4AF37] hover:underline cursor-pointer"
                    >
                      نسيت كلمة المرور؟
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm shadow-lg hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'جاري التحقق من الصلاحية...' : 'تسجيل الدخول للوحة التحكم'}
                </button>
              </form>

              <div className="relative flex items-center justify-center">
                <div className="border-t border-white/10 w-full" />
                <span className="bg-[#121218] px-3 text-xs text-[#8D8575]">أو للمشرفين المعتمدين</span>
                <div className="border-t border-white/10 w-full" />
              </div>

              <button
                type="button"
                onClick={() => signInWithGoogle(settings.store_name)}
                className="w-full py-3 px-4 rounded-xl bg-[#FAF7F0] text-[#0A0A0C] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-white transition cursor-pointer"
              >
                <span>المتابعة بحساب Google موثق</span>
              </button>
            </>
          ) : mode === 'request_access' ? (
            <form onSubmit={handleRequestAccessSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                  البريد الإلكتروني للمتقدم <span className="text-[#D4AF37]">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="applicant@example.com"
                    className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                  الاسم الكامل (اختياري)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="الاسم للتعريف لدى المدير العام"
                    className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                  كلمة مرور الحساب للدخول بعد الموافقة <span className="text-[#D4AF37]">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="٨ أحرف على الأقل"
                    className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <p className="text-[11px] text-[#8D8575] mt-1.5">
                  يبقى الحساب مقيداً بدون أي صلاحية حتى يوافق المدير العام الأساسي على طلبك.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm shadow-lg hover:brightness-105 transition disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'جاري إرسال الطلب...' : 'إرسال طلب صلاحية الإدارة'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#E5DEC9] mb-1.5">
                  البريد الإلكتروني للحساب المعتمد
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#D4AF37] absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pr-10 pl-4 py-3 rounded-xl bg-[#0A0A0E] border border-[#D4AF37]/30 text-sm text-right text-[#FAF7F0] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl gold-gradient-bg text-[#0A0A0C] font-bold text-sm shadow-lg cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'جاري الإرسال...' : 'إرسال رابط التحقق وتعيين كلمة المرور'}
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full text-xs text-[#C8BFA8] hover:text-[#D4AF37] underline cursor-pointer"
              >
                العودة لتسجيل الدخول
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

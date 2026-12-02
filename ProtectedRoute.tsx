import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, adminRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] flex flex-col items-center justify-center gap-4 text-[#FAF7F0]">
        <div className="w-12 h-12 rounded-full border-2 border-[#D4AF37]/25 border-t-[#D4AF37] animate-spin" />
        <p className="text-sm text-[#D4AF37] tracking-wide">
          جاري التحقق الأمني من صلاحيات الإدارة المعتمدة...
        </p>
      </div>
    );
  }

  if (!user || (adminRole !== 'super_admin' && adminRole !== 'admin')) {
    return <Navigate to="/admin/login" replace />;
  }

  return <>{children}</>;
}

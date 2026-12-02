import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import supabase from '../lib/supabase';
import type { AdminRoleType } from '../types/jewelry';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  adminRole: AdminRoleType | null;
  isSuperAdmin: boolean;
  loading: boolean;
  denialMessage: string | null;
  clearDenialMessage: () => void;
  passwordRecoveryMode: boolean;
  clearPasswordRecoveryMode: () => void;
  refreshAdminRole: () => Promise<AdminRoleType | null>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  adminRole: null,
  isSuperAdmin: false,
  loading: true,
  denialMessage: null,
  clearDenialMessage: () => {},
  passwordRecoveryMode: false,
  clearPasswordRecoveryMode: () => {},
  refreshAdminRole: async () => null,
  signOut: async () => {},
  getAccessToken: async () => null,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRoleType | null>(null);
  const [loading, setLoading] = useState(true);
  const [denialMessage, setDenialMessage] = useState<string | null>(null);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);
  const recoveryRef = useRef(false);

  const verifyServerRole = useCallback(
    async (activeSession: Session | null): Promise<AdminRoleType | null> => {
      if (!activeSession?.access_token || !activeSession?.user) {
        setAdminRole(null);
        return null;
      }

      // Allow password reset completion flow before enforcing role signout
      if (recoveryRef.current) {
        return null;
      }

      try {
        const res = await fetch('/api/admin-session', {
          headers: {
            Authorization: `Bearer ${activeSession.access_token}`,
          },
        });
        const data = await res.json();

        if (res.ok && data.authorized && (data.role === 'super_admin' || data.role === 'admin')) {
          setAdminRole(data.role);
          setDenialMessage(null);
          return data.role as AdminRoleType;
        }

        // Unauthorized / Pending / Rejected / Revoked — deny dashboard access immediately
        setAdminRole(null);
        setDenialMessage(
          data?.error || 'هذا الحساب غير مصرح له بالدخول إلى لوحة الإدارة.'
        );
        await supabase.auth.signOut();
        setSession(null);
        setUser(null);
        return null;
      } catch {
        setAdminRole(null);
        return null;
      }
    },
    []
  );

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: initialSession } }) => {
      if (!mounted) return;
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      if (initialSession) {
        await verifyServerRole(initialSession);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        recoveryRef.current = true;
        setPasswordRecoveryMode(true);
        setSession(nextSession);
        setUser(nextSession?.user ?? null);
        setLoading(false);
        return;
      }

      if (event === 'SIGNED_OUT' || !nextSession) {
        setSession(null);
        setUser(null);
        setAdminRole(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setSession(nextSession);
      setUser(nextSession.user);
      await verifyServerRole(nextSession);
      if (mounted) setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [verifyServerRole]);

  const signOut = async () => {
    setAdminRole(null);
    recoveryRef.current = false;
    setPasswordRecoveryMode(false);
    await supabase.auth.signOut();
  };

  const getAccessToken = async (): Promise<string | null> => {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  };

  const refreshAdminRole = async () => {
    const { data } = await supabase.auth.getSession();
    return verifyServerRole(data.session);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        adminRole,
        isSuperAdmin: adminRole === 'super_admin',
        loading,
        denialMessage,
        clearDenialMessage: () => setDenialMessage(null),
        passwordRecoveryMode,
        clearPasswordRecoveryMode: () => {
          recoveryRef.current = false;
          setPasswordRecoveryMode(false);
        },
        refreshAdminRole,
        signOut,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

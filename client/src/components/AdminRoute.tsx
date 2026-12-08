import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";

const statusCopy = {
  loading: "جارٍ التحقق من جلسة Admin...",
  unauthorized: "Unauthorized — ليس لديك صلاحية Admin للوصول إلى هذه الصفحة.",
};

type AdminRouteProps = {
  children: ReactNode;
};

export default function AdminRoute({ children }: AdminRouteProps) {
  const [, navigate] = useLocation();
  const [status, setStatus] = useState<"loading" | "authorized" | "unauthorized">("loading");
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function verifyAccess(nextSession?: Session | null) {
      const currentSession = nextSession === undefined ? (await supabase.auth.getSession()).data.session : nextSession;

      if (!mounted) return;

      if (!currentSession) {
        setSession(null);
        setStatus("loading");
        navigate("/admin/login", { replace: true });
        return;
      }

      setSession(currentSession);
      const { data, error: rpcError } = await supabase.rpc("is_admin");

      if (!mounted) return;

      if (rpcError) {
        setError(rpcError.message);
        setStatus("unauthorized");
        return;
      }

      setError("");
      setStatus(data === true ? "authorized" : "unauthorized");
    }

    void verifyAccess();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      void verifyAccess(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate]);

  async function signOutUnauthorizedUser() {
    await supabase.auth.signOut();
    setSession(null);
    navigate("/admin/login", { replace: true });
  }

  if (status === "authorized" && session) {
    return <>{children}</>;
  }

  if (status === "unauthorized") {
    return (
      <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-12 text-slate-100 sm:px-6">
        <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center">
          <section className="w-full rounded-3xl border border-amber-400/30 bg-slate-900/85 p-8 text-center shadow-2xl shadow-black/20">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-400/10 text-2xl text-amber-200">!</div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-amber-300">Admin access required</p>
            <h1 className="mt-3 text-2xl font-extrabold text-white">Unauthorized</h1>
            <p className="mt-3 text-sm leading-7 text-slate-300">{statusCopy.unauthorized}</p>
            {error && <p className="mt-3 text-xs leading-6 text-rose-300">تعذر التحقق من الصلاحية: {error}</p>}
            <button
              type="button"
              onClick={signOutUnauthorizedUser}
              className="mt-7 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500"
            >
              تسجيل الخروج والعودة لتسجيل الدخول
            </button>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-12 text-slate-100 sm:px-6">
      <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center">
        <div className="rounded-3xl border border-slate-700 bg-slate-900/80 px-8 py-7 text-center shadow-2xl shadow-black/20">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-blue-400" />
          <p className="mt-4 text-sm text-slate-300">{statusCopy.loading}</p>
        </div>
      </div>
    </main>
  );
}

import { FormEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { useLocation } from "wouter";
import { supabase } from "@/lib/supabase";

export default function AdminLogin() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function redirectIfAdmin(currentSession: Session | null) {
    if (!currentSession) {
      setChecking(false);
      return;
    }

    const { data, error: rpcError } = await supabase.rpc("is_admin");
    if (rpcError) {
      setError(rpcError.message);
      setChecking(false);
      return;
    }

    if (data === true) {
      navigate("/admin", { replace: true });
      return;
    }

    setMessage("تم تسجيل الدخول، لكن الحساب لا يملك صلاحية Admin.");
    setChecking(false);
  }

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      await redirectIfAdmin(data.session);
    });

    return () => {
      mounted = false;
    };
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setChecking(false);
    setMessage("");
    setError("");

    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setPassword("");

    if (signInError) {
      setError(signInError.message);
      setSubmitting(false);
      return;
    }

    await redirectIfAdmin(data.session);
    setSubmitting(false);
  }

  async function signOut() {
    setSubmitting(true);
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    else {
      setMessage("تم تسجيل الخروج.");
      setError("");
    }
    setSubmitting(false);
  }

  if (checking) {
    return (
      <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-12 text-slate-100 sm:px-6">
        <div className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center">
          <div className="rounded-3xl border border-slate-700 bg-slate-900/80 px-8 py-7 text-center shadow-2xl shadow-black/20">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-blue-400" />
            <p className="mt-4 text-sm text-slate-300">جارٍ التحقق من الجلسة...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-12 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-xl">
        <div className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-300">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            Private Admin Panel
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">LaptopMatch Admin</h1>
          <p className="mt-3 text-sm leading-7 text-slate-400">سجّل الدخول بحساب Supabase Auth المصرح له للوصول إلى لوحة الإدارة الخاصة.</p>
        </div>

        <form onSubmit={signIn} className="rounded-3xl border border-slate-700 bg-slate-900/85 p-6 shadow-2xl shadow-black/20 sm:p-8">
          <h2 className="text-xl font-bold text-white">تسجيل دخول Admin</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">لا يتم حفظ كلمة المرور أو تخزينها في المتصفح أو source code.</p>
          <div className="mt-6 grid gap-4">
            <label className="grid gap-2 text-sm font-semibold text-slate-300">
              البريد الإلكتروني
              <input
                required
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-left text-slate-100 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-300">
              كلمة المرور
              <input
                required
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-left text-slate-100 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20"
              />
            </label>
          </div>
          <button disabled={submitting} type="submit" className="mt-6 h-12 w-full rounded-xl bg-blue-600 px-5 font-bold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? "جارٍ التحقق..." : "تسجيل الدخول"}
          </button>
        </form>

        {(message || error) && (
          <div className={`mt-5 rounded-2xl border px-4 py-3 text-sm leading-7 ${error ? "border-rose-400/30 bg-rose-400/10 text-rose-200" : "border-amber-400/30 bg-amber-400/10 text-amber-200"}`}>
            {error || message}
            {message && !error && <button type="button" onClick={signOut} disabled={submitting} className="mr-3 underline underline-offset-4">تسجيل الخروج</button>}
          </div>
        )}

        <p className="mt-8 text-center text-xs leading-6 text-slate-500">الوصول إلى /admin يتطلب جلسة حقيقية ونتيجة public.is_admin() = true.</p>
      </div>
    </main>
  );
}

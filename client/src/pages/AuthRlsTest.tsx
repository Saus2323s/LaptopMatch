import { FormEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

function StatusRow({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "pass" | "fail" }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-700/70 py-3 last:border-b-0">
      <span className="text-sm text-slate-400">{label}</span>
      <strong className={tone === "pass" ? "text-emerald-300" : tone === "fail" ? "text-rose-300" : "text-slate-100"}>
        {value}
      </strong>
    </div>
  );
}

export default function AuthRlsTest() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [adminResult, setAdminResult] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function checkAdmin(currentSession: Session | null) {
    if (!currentSession) {
      setAdminResult(null);
      return;
    }

    const { data, error: rpcError } = await supabase.rpc("is_admin");
    if (rpcError) {
      setAdminResult(null);
      setError(`تعذر فحص صلاحية Admin: ${rpcError.message}`);
      return;
    }

    setAdminResult(data === true);
    setError("");
  }

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      await checkAdmin(data.session);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      void checkAdmin(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage("");
    setError("");
    setAdminResult(null);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    setPassword("");

    if (signInError) {
      setSession(null);
      setError(signInError.message);
      setSubmitting(false);
      return;
    }

    setSession(data.session);
    await checkAdmin(data.session);
    setMessage("تم تسجيل الدخول وفحص صلاحية Admin.");
    setSubmitting(false);
  }

  async function signOut() {
    setSubmitting(true);
    setMessage("");
    setError("");
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(signOutError.message);
    } else {
      setSession(null);
      setAdminResult(null);
      setMessage("تم تسجيل الخروج. لا توجد جلسة authenticated نشطة.");
    }
    setSubmitting(false);
  }

  const sessionValue = loading ? "جارٍ الفحص..." : session ? "موجودة" : "غير موجودة";
  const adminTone = adminResult === true ? "pass" : adminResult === false ? "fail" : "neutral";
  const adminValue = adminResult === true ? "PASS — Admin مصرح" : adminResult === false ? "FAIL — مستخدم غير Admin" : session ? "لم يتم الفحص" : "غير متاح دون جلسة";

  return (
    <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-12 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-8 flex items-start justify-between gap-4">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-300">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              Temporary Auth / RLS Test Harness
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">فحص تسجيل الدخول وصلاحية Admin</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
              صفحة مؤقتة معزولة. لا تنفذ أي عمليات INSERT أو UPDATE أو DELETE، ولا تغيّر بيانات اللابتوبات.
            </p>
          </div>
          <div className="hidden rounded-2xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-left text-xs text-slate-500 sm:block">
            <div>Route</div>
            <strong className="text-slate-300">/__auth-rls-test</strong>
          </div>
        </div>

        {!session ? (
          <form onSubmit={signIn} className="rounded-3xl border border-slate-700 bg-slate-900/80 p-6 shadow-2xl shadow-black/20 sm:p-8">
            <h2 className="text-xl font-bold text-white">تسجيل الدخول للاختبار</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">أدخل بيانات حساب Supabase Auth محلياً. كلمة المرور لا تُحفظ في الصفحة أو localStorage أو logs.</p>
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
              {submitting ? "جارٍ التحقق..." : "تسجيل الدخول وفحص الصلاحية"}
            </button>
          </form>
        ) : (
          <section className="rounded-3xl border border-slate-700 bg-slate-900/80 p-6 shadow-2xl shadow-black/20 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/70 pb-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">Authenticated session</div>
                <h2 className="mt-2 text-xl font-bold text-white">تم تسجيل الدخول بنجاح</h2>
              </div>
              <button type="button" onClick={signOut} disabled={submitting} className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-bold text-slate-200 transition hover:border-rose-400 hover:bg-rose-400/10 hover:text-rose-200 disabled:opacity-60">
                تسجيل الخروج
              </button>
            </div>
            <div className="mt-5">
              <StatusRow label="الجلسة authenticated" value={sessionValue} tone={session ? "pass" : "fail"} />
              <StatusRow label="UID المستخدم" value={session.user.id} />
              <StatusRow label="public.is_admin()" value={adminValue} tone={adminTone} />
            </div>
            <div className={`mt-6 rounded-2xl border p-4 text-sm leading-7 ${adminResult === true ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : adminResult === false ? "border-amber-400/30 bg-amber-400/10 text-amber-200" : "border-slate-700 bg-slate-950/60 text-slate-400"}`}>
              {adminResult === true ? "PASS: الحساب نشط وموجود في public.admin_users ويمكنه اجتياز فحص Admin." : adminResult === false ? "FAIL / Non-Admin: تسجيل الدخول صحيح، لكن الحساب غير موجود كـAdmin نشط في public.admin_users." : "سيظهر ناتج فحص الصلاحية هنا بعد استدعاء public.is_admin()."}
            </div>
          </section>
        )}

        {(message || error) && (
          <div className={`mt-5 rounded-2xl border px-4 py-3 text-sm leading-6 ${error ? "border-rose-400/30 bg-rose-400/10 text-rose-200" : "border-blue-400/30 bg-blue-400/10 text-blue-200"}`}>
            {error || message}
          </div>
        )}

        <p className="mt-8 text-center text-xs leading-6 text-slate-500">هذه الصفحة مؤقتة للتحقق من Auth وRLS فقط، ويمكن حذفها بعد إتمام الاختبار.</p>
      </div>
    </main>
  );
}

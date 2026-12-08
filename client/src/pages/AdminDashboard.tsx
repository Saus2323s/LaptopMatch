import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Link, useLocation } from "wouter";
import { supabase } from "@/lib/supabase";

function DetailRow({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "pass" }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-slate-700/70 py-4 last:border-b-0">
      <span className="text-sm text-slate-400">{label}</span>
      <strong className={tone === "pass" ? "text-emerald-300" : "max-w-[68%] break-all text-left text-sm text-slate-100"}>{value}</strong>
    </div>
  );
}

export default function AdminDashboard() {
  const [, navigate] = useLocation();
  const [session, setSession] = useState<Session | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setSession(data.session);
    });

    return () => {
      mounted = false;
    };
  }, []);

  async function signOut() {
    setSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (!error) navigate("/admin/login", { replace: true });
    setSigningOut(false);
  }

  return (
    <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-12 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <header className="mb-8 flex flex-wrap items-start justify-between gap-5">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-300">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              Private Admin Panel
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">LaptopMatch Admin</h1>
            <p className="mt-3 text-sm leading-7 text-slate-400">لوحة Admin الخاصة. هذه المرحلة مخصصة للمصادقة والتحقق فقط.</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-bold text-slate-200 transition hover:border-rose-400 hover:bg-rose-400/10 hover:text-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signingOut ? "جارٍ تسجيل الخروج..." : "تسجيل الخروج"}
          </button>
        </header>

        <section className="rounded-3xl border border-slate-700 bg-slate-900/85 p-6 shadow-2xl shadow-black/20 sm:p-8">
          <div className="flex items-center gap-3 border-b border-slate-700/70 pb-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-400/10 text-emerald-200">✓</div>
            <div>
              <h2 className="text-xl font-bold text-white">تم السماح بالوصول</h2>
              <p className="mt-1 text-sm text-slate-400">Authenticated Admin session</p>
            </div>
          </div>

          <div className="mt-3">
            <DetailRow label="البريد الإلكتروني" value={session?.user.email ?? "جارٍ التحميل..."} />
            <DetailRow label="UID المستخدم" value={session?.user.id ?? "جارٍ التحميل..."} />
            <DetailRow label="حالة الصلاحية" value="Admin مصرح — public.is_admin() = true" tone="pass" />
          </div>
        </section>

        <section className="mt-5 rounded-3xl border border-blue-400/20 bg-blue-400/5 p-6 shadow-2xl shadow-black/10 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">بيانات اللابتوبات</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">استعرض السجلات الحالية من Supabase في وضع القراءة فقط.</p>
            </div>
            <Link href="/admin/laptops" className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-500">فتح قائمة اللابتوبات</Link>
          </div>
        </section>

        <p className="mt-6 text-center text-xs leading-6 text-slate-500">لا توجد في هذه المرحلة أي عمليات CRUD أو إدارة لبيانات اللابتوبات.</p>
      </div>
    </main>
  );
}

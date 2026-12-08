import { useEffect, useState } from "react";
import { Link } from "wouter";
import { supabase } from "@/lib/supabase";

type LaptopRow = {
  id: string;
  brand: string;
  model: string;
  year: string | null;
  price_usd: number;
  os: string;
  primary_category_key: string | null;
  is_published: boolean;
};

export default function AdminLaptops() {
  const [laptops, setLaptops] = useState<LaptopRow[]>([]);
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadLaptops() {
      const { data, count: loadedCount, error: queryError } = await supabase
        .from("laptops")
        .select("id, brand, model, year, price_usd, os, primary_category_key, is_published", { count: "exact" })
        .order("id", { ascending: true });

      if (!mounted) return;
      if (queryError) {
        setError(`تعذر قراءة قائمة اللابتوبات من Supabase: ${queryError.message}`);
        setLoading(false);
        return;
      }

      const rows = (data ?? []) as LaptopRow[];
      setLaptops(rows);
      setCount(loadedCount);
      if (loadedCount !== 25 || rows.length !== 25) {
        setError(`تحذير تحقق البيانات: العدد المتوقع 25، لكن Supabase أعاد count=${loadedCount ?? "null"} و data.length=${rows.length}. لم يتم إجراء أي إصلاح تلقائي.`);
      }
      setLoading(false);
    }

    void loadLaptops();
    return () => {
      mounted = false;
    };
  }, []);

  const exactCount = count === 25 && laptops.length === 25;

  return (
    <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-10 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div>
            <Link href="/admin" className="text-sm font-bold text-blue-300 transition hover:text-blue-200">← العودة إلى Admin</Link>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-300">
              <span className="h-2 w-2 rounded-full bg-blue-400" />
              LaptopMatch Admin
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">اللابتوبات</h1>
            <p className="mt-2 text-sm leading-7 text-slate-400">استعرض الأجهزة الحالية من Supabase واختر جهازاً لتعديل معلوماته الأساسية ومواصفاته.</p>
          </div>
          <div className={`rounded-3xl border px-6 py-4 shadow-xl shadow-black/20 ${exactCount ? "border-emerald-400/30 bg-emerald-400/10" : "border-amber-400/30 bg-amber-400/10"}`}>
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Loaded laptops</div>
            <div className={`mt-1 text-3xl font-extrabold ${exactCount ? "text-emerald-200" : "text-amber-200"}`}>{laptops.length} <span className="text-base font-semibold text-slate-400">/ 25</span></div>
            <div className="mt-1 text-xs text-slate-400">Supabase count: {count ?? "—"}</div>
          </div>
        </header>

        {loading && <div className="rounded-3xl border border-slate-700 bg-slate-900/85 p-8 text-center text-slate-300">جارٍ تحميل اللابتوبات...</div>}
        {!loading && error && <div className="mb-6 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm leading-7 text-amber-200">{error}</div>}
        {!loading && !error && exactCount && <div className="mb-6 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm leading-7 text-emerald-200">تم تحميل 25 لابتوب بنجاح. التعديلات متاحة فقط من صفحة الجهاز وبصلاحية Admin.</div>}

        {!loading && laptops.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {laptops.map((laptop) => (
              <article key={laptop.id} className="group overflow-hidden rounded-3xl border border-slate-700 bg-slate-900/85 shadow-2xl shadow-black/20 transition duration-200 hover:-translate-y-1 hover:border-blue-400/40 hover:bg-slate-900">
                <div className="h-1 bg-gradient-to-l from-blue-500 via-cyan-400 to-transparent opacity-80" />
                <div className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/admin/laptops/${laptop.id}`} className="min-w-0">
                      <div className="text-xs font-mono font-semibold text-blue-300">{laptop.id}</div>
                      <h2 className="mt-2 truncate text-xl font-extrabold text-white transition group-hover:text-blue-200">{laptop.brand}</h2>
                      <p className="mt-1 line-clamp-2 min-h-12 text-sm leading-6 text-slate-400">{laptop.model}</p>
                    </Link>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${laptop.is_published ? "bg-emerald-400/15 text-emerald-200" : "bg-slate-700/70 text-slate-300"}`}>{laptop.is_published ? "Published" : "Unpublished"}</span>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/45 p-3"><div className="text-[11px] text-slate-500">السعر بالدولار</div><div className="mt-1 font-bold text-slate-100">${Number(laptop.price_usd).toLocaleString("en-US")}</div></div>
                    <div className="rounded-2xl border border-slate-800 bg-slate-950/45 p-3"><div className="text-[11px] text-slate-500">السنة</div><div className="mt-1 font-bold text-slate-100">{laptop.year ?? "—"}</div></div>
                  </div>
                  <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-950/45 px-3 py-2.5 text-xs text-slate-400"><span className="font-semibold text-slate-300">OS:</span> {laptop.os}</div>
                  <div className="mt-3 rounded-2xl border border-blue-400/20 bg-blue-400/5 px-3 py-2.5 text-xs text-blue-200"><span className="font-semibold text-blue-300">التصنيف الأساسي:</span> {laptop.primary_category_key ?? "غير محدد"}</div>
                  <Link href={`/admin/laptops/${laptop.id}`} className="mt-5 flex h-11 items-center justify-center rounded-xl bg-blue-600 px-5 text-sm font-bold text-white transition hover:bg-blue-500">تعديل وعرض التفاصيل</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

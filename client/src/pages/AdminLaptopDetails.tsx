import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useRoute } from "wouter";
import { supabase } from "@/lib/supabase";

type Laptop = Record<string, unknown>;
type RelatedRow = Record<string, unknown>;
type CategoryOption = { category_key: string; name_ar: string; name_en: string };

type DetailData = {
  laptop: Laptop | null;
  specs: RelatedRow | null;
  categories: RelatedRow[];
  benefits: RelatedRow[];
  useCases: RelatedRow[];
  links: RelatedRow[];
};

type LaptopForm = {
  brand: string; model: string; slug: string; year: string; generation: string; badge_ar: string; badge_en: string; primary_category_key: string;
  color: string; description_ar: string; description_en: string; os: string; price_usd: string; score: string;
};
type SpecsForm = {
  processor: string; processor_generation: string; ram: string; ram_type: string; memory_speed: string; storage: string;
  storage_type: string; gpu: string; screen: string; resolution: string; panel: string; refresh_rate: string; battery: string; weight: string;
};
type BenefitForm = { benefit_type: "advantage" | "consideration"; text_ar: string; text_en: string; sort_order: string };
type UseCaseForm = { use_case_key: string; label_ar: string; label_en: string; sort_order: string };
type LinkForm = { store_name: string; url: string; link_type: "store" | "official" | "other"; sort_order: string; is_active: boolean };

const laptopFields: Array<{ key: keyof LaptopForm; label: string; multiline?: boolean; type?: string }> = [
  { key: "brand", label: "العلامة التجارية" }, { key: "model", label: "اسم الموديل" }, { key: "slug", label: "Slug" },
  { key: "year", label: "السنة" }, { key: "generation", label: "الجيل" }, { key: "os", label: "نظام التشغيل" },
  { key: "price_usd", label: "السعر بالدولار USD", type: "number" }, { key: "score", label: "التقييم من 10", type: "number" },
  { key: "badge_ar", label: "الشارة بالعربية" }, { key: "badge_en", label: "الشارة بالإنجليزية" }, { key: "color", label: "لون البطاقة", type: "color" },
  { key: "description_ar", label: "الوصف بالعربية", multiline: true }, { key: "description_en", label: "الوصف بالإنجليزية", multiline: true },
];
const specFields: Array<{ key: keyof SpecsForm; label: string }> = [
  { key: "processor", label: "المعالج" }, { key: "processor_generation", label: "جيل المعالج" }, { key: "ram", label: "الذاكرة RAM" },
  { key: "ram_type", label: "نوع الذاكرة" }, { key: "memory_speed", label: "سرعة الذاكرة" }, { key: "storage", label: "التخزين" },
  { key: "storage_type", label: "نوع التخزين" }, { key: "gpu", label: "بطاقة الرسوميات" }, { key: "screen", label: "الشاشة" },
  { key: "resolution", label: "الدقة" }, { key: "panel", label: "نوع اللوحة" }, { key: "refresh_rate", label: "معدل التحديث" },
  { key: "battery", label: "البطارية" }, { key: "weight", label: "الوزن" },
];
const emptyLaptopForm: LaptopForm = { brand: "", model: "", slug: "", year: "", generation: "", badge_ar: "", badge_en: "", primary_category_key: "", color: "", description_ar: "", description_en: "", os: "", price_usd: "", score: "" };
const emptySpecsForm: SpecsForm = { processor: "", processor_generation: "", ram: "", ram_type: "", memory_speed: "", storage: "", storage_type: "", gpu: "", screen: "", resolution: "", panel: "", refresh_rate: "", battery: "", weight: "" };
const emptyBenefitForm: BenefitForm = { benefit_type: "advantage", text_ar: "", text_en: "", sort_order: "0" };
const emptyUseCaseForm: UseCaseForm = { use_case_key: "", label_ar: "", label_en: "", sort_order: "0" };
const emptyLinkForm: LinkForm = { store_name: "", url: "", link_type: "store", sort_order: "0", is_active: true };

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "نعم" : "لا";
  return String(value);
}
function formFromRecord<T extends Record<string, string>>(empty: T, data: Record<string, unknown>): T {
  return Object.fromEntries(Object.keys(empty).map((key) => [key, data[key] == null ? "" : String(data[key])])) as T;
}
function ReadOnlySummary({ data, fields }: { data: Laptop | RelatedRow | null; fields: string[] }) {
  if (!data) return <p className="text-sm text-slate-500">لا توجد بيانات.</p>;
  return <div className="grid gap-3 sm:grid-cols-2">{fields.map((key) => <div key={key} className="rounded-2xl border border-slate-800 bg-slate-950/45 p-4"><div className="text-xs font-bold text-slate-500">{key}</div><div className="mt-1 break-words text-sm leading-6 text-slate-200">{displayValue(data[key])}</div></div>)}</div>;
}
function RelatedRows({ rows, emptyLabel }: { rows: RelatedRow[]; emptyLabel: string }) {
  if (rows.length === 0) return <p className="text-sm text-slate-500">{emptyLabel}</p>;
  return <div className="grid gap-3 sm:grid-cols-2">{rows.map((row, index) => <div key={String(row.id ?? row.category_key ?? row.use_case_key ?? index)} className="rounded-2xl border border-slate-800 bg-slate-950/45 p-4"><ReadOnlySummary data={row} fields={Object.keys(row).filter((key) => !["id", "laptop_id", "created_at", "sort_order"].includes(key))} /></div>)}</div>;
}
function CollapsibleSection({ id, title, count, children, accent = false, open, onToggle }: { id: string; title: string; count?: number; children: ReactNode; accent?: boolean; open: boolean; onToggle: () => void }) {
  return <section className={`overflow-hidden rounded-3xl border bg-slate-900/85 shadow-2xl shadow-black/10 ${accent ? "border-blue-400/30" : "border-slate-700"}`}>
    <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={`${id}-content`} className="flex w-full items-center justify-between gap-4 px-6 py-5 text-right transition hover:bg-slate-800/45 sm:px-8">
      <span className="flex min-w-0 items-center gap-3"><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-blue-200 transition ${open ? "rotate-90 border-blue-400/40 bg-blue-400/10" : "border-slate-700 bg-slate-950/45"}`}>›</span><span className="text-lg font-bold text-white">{title}</span></span>
      <span className="flex shrink-0 items-center gap-3">{count !== undefined && <span className="rounded-full bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-200">{count} سجل</span>}<span className="text-xs text-slate-500">{open ? "إغلاق" : "فتح"}</span></span>
    </button>
    {open && <div id={`${id}-content`} className="border-t border-slate-700/70 p-6 sm:p-8">{children}</div>}
  </section>;
}
function Field({ label, value, onChange, multiline = false, type = "text", placeholder }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; type?: string; placeholder?: string }) {
  const className = "w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20";
  return <label className="grid gap-2 text-sm font-semibold text-slate-300"><span>{label}</span>{multiline ? <textarea rows={4} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={`${className} resize-y leading-7`} /> : <input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} step={type === "number" ? "any" : undefined} className={type === "color" ? "h-12 w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 p-1" : className} />}</label>;
}
function ActionButton({ children, onClick, tone = "primary", disabled = false }: { children: ReactNode; onClick?: () => void; tone?: "primary" | "danger" | "muted"; disabled?: boolean }) {
  const styles = tone === "danger" ? "border-rose-400/30 text-rose-200 hover:bg-rose-400/10" : tone === "muted" ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-blue-500 bg-blue-600 text-white hover:bg-blue-500";
  return <button type={onClick ? "button" : "submit"} onClick={onClick} disabled={disabled} className={`rounded-xl border px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles}`}>{children}</button>;
}

export default function AdminLaptopDetails() {
  const [, params] = useRoute("/admin/laptops/:id");
  const laptopId = params?.id ?? "";
  const [data, setData] = useState<DetailData | null>(null);
  const [availableCategories, setAvailableCategories] = useState<CategoryOption[]>([]);
  const [laptopForm, setLaptopForm] = useState<LaptopForm>(emptyLaptopForm);
  const [specsForm, setSpecsForm] = useState<SpecsForm>(emptySpecsForm);
  const [benefitForm, setBenefitForm] = useState<BenefitForm>(emptyBenefitForm);
  const [useCaseForm, setUseCaseForm] = useState<UseCaseForm>(emptyUseCaseForm);
  const [linkForm, setLinkForm] = useState<LinkForm>(emptyLinkForm);
  const [editingBenefitId, setEditingBenefitId] = useState<number | null>(null);
  const [editingUseCaseId, setEditingUseCaseId] = useState<number | null>(null);
  const [editingLinkId, setEditingLinkId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState<"laptop" | "specs" | "category" | "benefit" | "useCase" | "link" | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const toggleSection = (sectionId: string) => setOpenSections((current) => ({ ...current, [sectionId]: !current[sectionId] }));

  async function loadDetails() {
    const [laptopResult, specsResult, categoriesResult, benefitsResult, useCasesResult, linksResult, availableCategoriesResult] = await Promise.all([
      supabase.from("laptops").select("*").eq("id", laptopId).maybeSingle(),
      supabase.from("laptop_specs").select("*").eq("laptop_id", laptopId).maybeSingle(),
      supabase.from("laptop_categories").select("*").eq("laptop_id", laptopId).order("category_key", { ascending: true }),
      supabase.from("laptop_benefits").select("*").eq("laptop_id", laptopId).order("sort_order", { ascending: true }),
      supabase.from("laptop_use_cases").select("*").eq("laptop_id", laptopId).order("sort_order", { ascending: true }),
      supabase.from("laptop_links").select("*").eq("laptop_id", laptopId).order("sort_order", { ascending: true }),
      supabase.from("categories").select("category_key, name_ar, name_en").order("category_key", { ascending: true }),
    ]);
    const failed = [laptopResult, specsResult, categoriesResult, benefitsResult, useCasesResult, linksResult, availableCategoriesResult].find((result) => result.error);
    if (failed?.error) throw new Error(`تعذر قراءة بيانات اللابتوب من Supabase: ${failed.error.message}`);
    if (!laptopResult.data) throw new Error("لم يتم العثور على لابتوب بهذا الـID.");
    if (!specsResult.data) throw new Error("لا يوجد سجل laptop_specs لهذا الجهاز. لم يتم إنشاء أي سجل تلقائياً.");
    const nextData: DetailData = { laptop: laptopResult.data as Laptop, specs: specsResult.data as RelatedRow, categories: (categoriesResult.data ?? []) as RelatedRow[], benefits: (benefitsResult.data ?? []) as RelatedRow[], useCases: (useCasesResult.data ?? []) as RelatedRow[], links: (linksResult.data ?? []) as RelatedRow[] };
    setData(nextData); setAvailableCategories((availableCategoriesResult.data ?? []) as CategoryOption[]);
    setLaptopForm(formFromRecord(emptyLaptopForm, nextData.laptop as Laptop)); setSpecsForm(formFromRecord(emptySpecsForm, nextData.specs as RelatedRow));
  }

  useEffect(() => {
    let mounted = true;
    if (!laptopId) { setError("معرّف اللابتوب غير موجود في المسار."); setLoading(false); return () => { mounted = false; }; }
    loadDetails().catch((loadError: Error) => { if (mounted) setError(loadError.message); }).finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [laptopId]);

  function clearNotice() { setSaveError(""); setSaveMessage(""); }
  function showError(message: string) { setSaveError(message); setSaveMessage(""); }
  function showSuccess(message: string) { setSaveMessage(message); setSaveError(""); }
  function parseOrder(value: string) { const order = Number(value); return Number.isInteger(order) && order >= 0 ? order : null; }
  function nextOrder(rows: RelatedRow[]) { return rows.reduce((max, row) => Math.max(max, Number(row.sort_order) || 0), -1) + 1; }

  async function saveLaptop(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); clearNotice(); const price = Number(laptopForm.price_usd); const score = laptopForm.score === "" ? null : Number(laptopForm.score);
    if (!laptopForm.brand.trim() || !laptopForm.model.trim() || !laptopForm.slug.trim() || !laptopForm.os.trim()) return showError("يرجى تعبئة العلامة التجارية والموديل وSlug ونظام التشغيل.");
    if (!laptopForm.primary_category_key || !linkedCategoryKeys.has(laptopForm.primary_category_key)) return showError("يجب اختيار تصنيف أساسي من التصنيفات المرتبطة حاليًا بالجهاز.");
    if (!Number.isFinite(price) || price < 0) return showError("السعر يجب أن يكون رقماً أكبر من أو يساوي صفر.");
    if (score !== null && (!Number.isFinite(score) || score < 0 || score > 10)) return showError("التقييم يجب أن يكون بين 0 و10.");
    setSaving("laptop"); const { error: updateError } = await supabase.from("laptops").update({ ...laptopForm, price_usd: price, score }).eq("id", laptopId);
    if (updateError) showError(`فشل حفظ المعلومات الأساسية: ${updateError.message}`); else { showSuccess("تم حفظ المعلومات الأساسية بنجاح."); await loadDetails(); } setSaving(null);
  }
  async function saveSpecs(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); clearNotice(); setSaving("specs"); const { error: updateError } = await supabase.from("laptop_specs").update(specsForm).eq("laptop_id", laptopId);
    if (updateError) showError(`فشل حفظ المواصفات التقنية: ${updateError.message}`); else { showSuccess("تم حفظ المواصفات التقنية بنجاح."); await loadDetails(); } setSaving(null);
  }
  async function toggleCategory(categoryKey: string, checked: boolean) {
    if (!checked && String(data?.laptop?.primary_category_key ?? "") === categoryKey) {
      return showError("لا يمكن إزالة التصنيف الأساسي. اختر تصنيفًا أساسيًا آخر واحفظه أولًا.");
    }
    clearNotice(); setSaving("category");
    const result = checked ? await supabase.from("laptop_categories").insert({ laptop_id: laptopId, category_key: categoryKey }) : await supabase.from("laptop_categories").delete().eq("laptop_id", laptopId).eq("category_key", categoryKey);
    if (result.error) showError(`تعذر ${checked ? "ربط" : "إزالة"} التصنيف: ${result.error.message}`); else { showSuccess(checked ? "تم ربط التصنيف." : "تمت إزالة التصنيف."); await loadDetails(); }
    setSaving(null);
  }
  function startBenefitEdit(row: RelatedRow) { setEditingBenefitId(Number(row.id)); setBenefitForm({ benefit_type: row.benefit_type === "consideration" ? "consideration" : "advantage", text_ar: String(row.text_ar ?? ""), text_en: String(row.text_en ?? ""), sort_order: String(row.sort_order ?? "0") }); }
  function resetBenefitEditor() { setEditingBenefitId(null); setBenefitForm({ ...emptyBenefitForm, sort_order: String(nextOrder(data?.benefits ?? [])) }); }
  async function saveBenefit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); clearNotice(); const order = parseOrder(benefitForm.sort_order); if (!benefitForm.text_ar.trim() || !benefitForm.text_en.trim()) return showError("يرجى كتابة النص العربي والإنجليزي."); if (order === null) return showError("sort_order يجب أن يكون رقماً صحيحاً غير سالب.");
    setSaving("benefit"); const payload = { benefit_type: benefitForm.benefit_type, text_ar: benefitForm.text_ar.trim(), text_en: benefitForm.text_en.trim(), sort_order: order };
    const result = editingBenefitId === null ? await supabase.from("laptop_benefits").insert({ laptop_id: laptopId, ...payload }) : await supabase.from("laptop_benefits").update(payload).eq("id", editingBenefitId).eq("laptop_id", laptopId);
    if (result.error) showError(`تعذر حفظ الميزة أو الاعتبار: ${result.error.message}`); else { showSuccess(editingBenefitId === null ? "تمت إضافة العنصر." : "تم تعديل العنصر."); resetBenefitEditor(); await loadDetails(); } setSaving(null);
  }
  async function deleteBenefit(row: RelatedRow) {
    if (!window.confirm(`هل تريد حذف هذا ${row.benefit_type === "consideration" ? "الاعتبار" : "الميزة"}؟\n\n${String(row.text_ar ?? row.text_en ?? "")}`)) return;
    clearNotice(); setSaving("benefit"); const { error: deleteError } = await supabase.from("laptop_benefits").delete().eq("id", Number(row.id)).eq("laptop_id", laptopId);
    if (deleteError) showError(`تعذر حذف العنصر: ${deleteError.message}`); else { showSuccess("تم حذف العنصر."); await loadDetails(); } setSaving(null);
  }
  function startUseCaseEdit(row: RelatedRow) { setEditingUseCaseId(Number(row.id)); setUseCaseForm({ use_case_key: String(row.use_case_key ?? ""), label_ar: String(row.label_ar ?? ""), label_en: String(row.label_en ?? ""), sort_order: String(row.sort_order ?? "0") }); }
  function resetUseCaseEditor() { setEditingUseCaseId(null); setUseCaseForm({ ...emptyUseCaseForm, sort_order: String(nextOrder(data?.useCases ?? [])) }); }
  async function saveUseCase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); clearNotice(); const key = useCaseForm.use_case_key.trim().toLowerCase(); const order = parseOrder(useCaseForm.sort_order); const duplicate = data?.useCases.some((row) => String(row.use_case_key).toLowerCase() === key && Number(row.id) !== editingUseCaseId);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)) return showError("Use-case key يجب أن يكون بصيغة lowercase مثل study أو video-editing."); if (duplicate) return showError("هذا المفتاح مستخدم بالفعل لهذا اللابتوب."); if (!useCaseForm.label_ar.trim() || !useCaseForm.label_en.trim()) return showError("يرجى كتابة الاسم العربي والإنجليزي."); if (order === null) return showError("sort_order يجب أن يكون رقماً صحيحاً غير سالب.");
    setSaving("useCase"); const payload = { use_case_key: key, label_ar: useCaseForm.label_ar.trim(), label_en: useCaseForm.label_en.trim(), sort_order: order };
    const result = editingUseCaseId === null ? await supabase.from("laptop_use_cases").insert({ laptop_id: laptopId, ...payload }) : await supabase.from("laptop_use_cases").update(payload).eq("id", editingUseCaseId).eq("laptop_id", laptopId);
    if (result.error) showError(`تعذر حفظ حالة الاستخدام: ${result.error.message}`); else { showSuccess(editingUseCaseId === null ? "تمت إضافة حالة الاستخدام." : "تم تعديل حالة الاستخدام."); resetUseCaseEditor(); await loadDetails(); } setSaving(null);
  }
  async function deleteUseCase(row: RelatedRow) {
    if (!window.confirm(`هل تريد حذف حالة الاستخدام؟\n\n${String(row.label_ar ?? row.label_en ?? row.use_case_key ?? "")}`)) return;
    clearNotice(); setSaving("useCase"); const { error: deleteError } = await supabase.from("laptop_use_cases").delete().eq("id", Number(row.id)).eq("laptop_id", laptopId);
    if (deleteError) showError(`تعذر حذف حالة الاستخدام: ${deleteError.message}`); else { showSuccess("تم حذف حالة الاستخدام."); await loadDetails(); } setSaving(null);
  }

  function startLinkEdit(row: RelatedRow) {
    setEditingLinkId(Number(row.id));
    setLinkForm({
      store_name: String(row.store_name ?? ""),
      url: String(row.url ?? ""),
      link_type: row.link_type === "official" || row.link_type === "other" ? row.link_type : "store",
      sort_order: String(row.sort_order ?? "0"),
      is_active: row.is_active !== false,
    });
  }
  function resetLinkEditor() {
    setEditingLinkId(null);
    setLinkForm({ ...emptyLinkForm, sort_order: String(nextOrder(data?.links ?? [])) });
  }
  async function saveLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); clearNotice();
    const order = parseOrder(linkForm.sort_order);
    if (!linkForm.store_name.trim()) return showError("يرجى إدخال اسم المتجر.");
    if (!/^https?:\/\/\S+$/i.test(linkForm.url.trim())) return showError("يجب أن يبدأ الرابط بـ http:// أو https://.");
    if (order === null) return showError("sort_order يجب أن يكون رقماً صحيحاً غير سالب.");
    setSaving("link");
    const payload = { store_name: linkForm.store_name.trim(), url: linkForm.url.trim(), link_type: linkForm.link_type, sort_order: order, is_active: linkForm.is_active };
    const result = editingLinkId === null
      ? await supabase.from("laptop_links").insert({ laptop_id: laptopId, ...payload })
      : await supabase.from("laptop_links").update(payload).eq("id", editingLinkId).eq("laptop_id", laptopId);
    if (result.error) showError(`تعذر حفظ رابط الشراء: ${result.error.message}`);
    else { showSuccess(editingLinkId === null ? "تمت إضافة رابط الشراء." : "تم تعديل رابط الشراء."); resetLinkEditor(); await loadDetails(); }
    setSaving(null);
  }
  async function deleteLink(row: RelatedRow) {
    const storeName = String(row.store_name ?? "هذا المتجر");
    if (!window.confirm(`هل تريد حذف رابط ${storeName} نهائياً؟`)) return;
    clearNotice(); setSaving("link");
    const { error: deleteError } = await supabase.from("laptop_links").delete().eq("id", Number(row.id)).eq("laptop_id", laptopId);
    if (deleteError) showError(`تعذر حذف رابط الشراء: ${deleteError.message}`); else { showSuccess("تم حذف رابط الشراء."); await loadDetails(); }
    setSaving(null);
  }

  const laptopTitle = data?.laptop ? `${displayValue(data.laptop.brand)} ${displayValue(data.laptop.model)}` : laptopId;
  const updateLaptopField = (key: keyof LaptopForm, value: string) => setLaptopForm((current) => ({ ...current, [key]: value }));
  const updateSpecField = (key: keyof SpecsForm, value: string) => setSpecsForm((current) => ({ ...current, [key]: value }));
  const linkedCategoryKeys = new Set((data?.categories ?? []).map((row) => String(row.category_key)));
  const benefits = data?.benefits ?? [];
  const useCases = data?.useCases ?? [];
  const links = data?.links ?? [];

  return <main dir="rtl" className="min-h-screen bg-[#080d17] px-4 py-10 text-slate-100 sm:px-6"><div className="mx-auto max-w-6xl">
    <header className="mb-8"><Link href="/admin/laptops" className="text-sm font-bold text-blue-300 transition hover:text-blue-200">← العودة إلى قائمة اللابتوبات</Link><div className="mt-5 inline-flex items-center gap-2 rounded-full border border-blue-400/20 bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-300"><span className="h-2 w-2 rounded-full bg-blue-400" />LaptopMatch Admin</div><h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{laptopTitle}</h1><p className="mt-2 text-sm leading-7 text-slate-400">إدارة بيانات الجهاز — <span className="font-mono text-blue-300">ID: {laptopId}</span></p></header>
    {loading && <div className="rounded-3xl border border-slate-700 bg-slate-900/85 p-8 text-center text-slate-300">جارٍ تحميل بيانات الجهاز...</div>}
    {!loading && error && <div className="rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm leading-7 text-rose-200">{error}</div>}
    {!loading && !error && data && <div className="grid gap-5">
      {(saveError || saveMessage) && <div className={`rounded-2xl border px-4 py-3 text-sm leading-7 ${saveError ? "border-rose-400/30 bg-rose-400/10 text-rose-200" : "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"}`}>{saveError || saveMessage}</div>}
      <CollapsibleSection id="basic" title="المعلومات الأساسية" accent open={Boolean(openSections.basic)} onToggle={() => toggleSection("basic")}><form onSubmit={saveLaptop}><div className="mb-5 rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3 text-xs text-slate-400">المعرّف الثابت: <span className="font-mono text-blue-300">{laptopId}</span> — لا يمكن تغييره. حالة النشر والصورة للعرض فقط.</div><div className="mb-5 rounded-2xl border border-blue-400/20 bg-blue-400/5 p-4"><label className="grid gap-2 text-sm font-semibold text-slate-300"><span>التصنيف الأساسي</span><select value={laptopForm.primary_category_key} onChange={(event) => setLaptopForm((current) => ({ ...current, primary_category_key: event.target.value }))} className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-slate-100 outline-none focus:border-blue-400"><option value="">اختر من التصنيفات المرتبطة</option>{availableCategories.filter((category) => linkedCategoryKeys.has(category.category_key)).map((category) => <option key={category.category_key} value={category.category_key}>{category.name_ar} — {category.name_en}</option>)}</select></label><p className="mt-2 text-xs leading-6 text-slate-500">يجب أن يكون التصنيف الأساسي أحد التصنيفات المرتبطة بالجهاز. لإزالة التصنيف الأساسي، اختر تصنيفًا أساسيًا آخر واحفظه أولًا.</p></div><div className="grid gap-4 sm:grid-cols-2">{laptopFields.map((field) => <Field key={field.key} label={field.label} value={laptopForm[field.key]} onChange={(value) => updateLaptopField(field.key, value)} multiline={field.multiline} type={field.type} />)}</div><div className="mt-6 flex justify-end"><ActionButton disabled={saving !== null}>{saving === "laptop" ? "جارٍ الحفظ..." : "حفظ المعلومات الأساسية"}</ActionButton></div></form></CollapsibleSection>
      <CollapsibleSection id="specs" title="المواصفات التقنية" accent open={Boolean(openSections.specs)} onToggle={() => toggleSection("specs")}><form onSubmit={saveSpecs}><div className="mb-5 rounded-2xl border border-slate-800 bg-slate-950/45 px-4 py-3 text-xs leading-6 text-slate-400">يتم تحديث سجل <span className="font-mono text-blue-300">laptop_specs</span> الموجود مسبقاً فقط.</div><div className="grid gap-4 sm:grid-cols-2">{specFields.map((field) => <Field key={field.key} label={field.label} value={specsForm[field.key]} onChange={(value) => updateSpecField(field.key, value)} />)}</div><div className="mt-6 flex justify-end"><ActionButton disabled={saving !== null}>{saving === "specs" ? "جارٍ الحفظ..." : "حفظ المواصفات التقنية"}</ActionButton></div></form></CollapsibleSection>
      <CollapsibleSection id="categories" title="التصنيفات" count={data.categories.length} open={Boolean(openSections.categories)} onToggle={() => toggleSection("categories")}><div className="grid gap-3 sm:grid-cols-2">{availableCategories.map((category) => { const checked = linkedCategoryKeys.has(category.category_key); return <label key={category.category_key} className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${checked ? "border-blue-400/40 bg-blue-400/10" : "border-slate-800 bg-slate-950/45 hover:border-slate-600"}`}><input type="checkbox" checked={checked} disabled={saving === "category"} onChange={(event) => void toggleCategory(category.category_key, event.target.checked)} className="h-5 w-5 accent-blue-500" /><span className="min-w-0"><span className="block font-bold text-white">{category.name_ar}</span><span className="mt-1 block text-xs text-slate-400">{category.name_en}</span></span></label>; })}</div><p className="mt-4 text-xs leading-6 text-slate-500">يتم تعديل ارتباط اللابتوب بالتصنيف فقط؛ لا يتم تعديل التصنيفات نفسها.</p></CollapsibleSection>
      <CollapsibleSection id="benefits" title="المميزات والاعتبارات" count={benefits.length} open={Boolean(openSections.benefits)} onToggle={() => toggleSection("benefits")}><form onSubmit={saveBenefit} className="rounded-2xl border border-blue-400/20 bg-blue-400/5 p-4"><h3 className="font-bold text-white">{editingBenefitId === null ? "إضافة عنصر" : "تعديل العنصر"}</h3><div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-slate-300"><span>النوع</span><select value={benefitForm.benefit_type} onChange={(event) => setBenefitForm((current) => ({ ...current, benefit_type: event.target.value as BenefitForm["benefit_type"] }))} className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-slate-100 outline-none focus:border-blue-400"><option value="advantage">ميزة</option><option value="consideration">اعتبار</option></select></label><Field label="الترتيب" type="number" value={benefitForm.sort_order} onChange={(value) => setBenefitForm((current) => ({ ...current, sort_order: value }))} /></div><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="النص بالعربية" value={benefitForm.text_ar} onChange={(value) => setBenefitForm((current) => ({ ...current, text_ar: value }))} multiline /><Field label="النص بالإنجليزية" value={benefitForm.text_en} onChange={(value) => setBenefitForm((current) => ({ ...current, text_en: value }))} multiline /></div><div className="mt-4 flex flex-wrap gap-3"><ActionButton disabled={saving !== null}>{saving === "benefit" ? "جارٍ الحفظ..." : editingBenefitId === null ? "إضافة العنصر" : "حفظ التعديل"}</ActionButton>{editingBenefitId !== null && <ActionButton tone="muted" onClick={resetBenefitEditor}>إلغاء التعديل</ActionButton>}</div></form><div className="mt-5 grid gap-3">{benefits.length === 0 ? <p className="text-sm text-slate-500">لا توجد مميزات أو اعتبارات مرتبطة.</p> : benefits.map((row) => <div key={String(row.id)} className="rounded-2xl border border-slate-800 bg-slate-950/45 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><span className={`rounded-full px-3 py-1 text-xs font-bold ${row.benefit_type === "consideration" ? "bg-amber-400/10 text-amber-200" : "bg-emerald-400/10 text-emerald-200"}`}>{row.benefit_type === "consideration" ? "اعتبار" : "ميزة"}</span><p className="mt-3 font-semibold text-white">{String(row.text_ar ?? "—")}</p><p className="mt-1 text-sm text-slate-400">{String(row.text_en ?? "—")}</p></div><div className="flex gap-2"><ActionButton tone="muted" onClick={() => startBenefitEdit(row)} disabled={saving !== null}>تعديل</ActionButton><ActionButton tone="danger" onClick={() => void deleteBenefit(row)} disabled={saving !== null}>حذف</ActionButton></div></div></div>)}</div></CollapsibleSection>
      <CollapsibleSection id="use-cases" title="حالات الاستخدام" count={useCases.length} open={Boolean(openSections["use-cases"])} onToggle={() => toggleSection("use-cases")}><form onSubmit={saveUseCase} className="rounded-2xl border border-blue-400/20 bg-blue-400/5 p-4"><h3 className="font-bold text-white">{editingUseCaseId === null ? "إضافة حالة استخدام" : "تعديل حالة الاستخدام"}</h3><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="Use-case key" placeholder="study أو video-editing" value={useCaseForm.use_case_key} onChange={(value) => setUseCaseForm((current) => ({ ...current, use_case_key: value }))} /><Field label="الترتيب" type="number" value={useCaseForm.sort_order} onChange={(value) => setUseCaseForm((current) => ({ ...current, sort_order: value }))} /></div><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="الاسم بالعربية" value={useCaseForm.label_ar} onChange={(value) => setUseCaseForm((current) => ({ ...current, label_ar: value }))} /><Field label="الاسم بالإنجليزية" value={useCaseForm.label_en} onChange={(value) => setUseCaseForm((current) => ({ ...current, label_en: value }))} /></div><div className="mt-4 flex flex-wrap gap-3"><ActionButton disabled={saving !== null}>{saving === "useCase" ? "جارٍ الحفظ..." : editingUseCaseId === null ? "إضافة الحالة" : "حفظ التعديل"}</ActionButton>{editingUseCaseId !== null && <ActionButton tone="muted" onClick={resetUseCaseEditor}>إلغاء التعديل</ActionButton>}</div></form><div className="mt-5 grid gap-3">{useCases.length === 0 ? <p className="text-sm text-slate-500">لا توجد حالات استخدام مرتبطة.</p> : useCases.map((row) => <div key={String(row.id)} className="rounded-2xl border border-slate-800 bg-slate-950/45 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><span className="rounded-full bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-200">{String(row.use_case_key)}</span><p className="mt-3 font-semibold text-white">{String(row.label_ar ?? "—")}</p><p className="mt-1 text-sm text-slate-400">{String(row.label_en ?? "—")}</p></div><div className="flex gap-2"><ActionButton tone="muted" onClick={() => startUseCaseEdit(row)} disabled={saving !== null}>تعديل</ActionButton><ActionButton tone="danger" onClick={() => void deleteUseCase(row)} disabled={saving !== null}>حذف</ActionButton></div></div></div>)}</div></CollapsibleSection>
      <CollapsibleSection id="links" title="روابط الشراء" count={links.length} open={Boolean(openSections.links)} onToggle={() => toggleSection("links")}>
        <form onSubmit={saveLink} className="rounded-2xl border border-blue-400/20 bg-blue-400/5 p-4">
          <h3 className="font-bold text-white">{editingLinkId === null ? "إضافة رابط شراء" : "تعديل رابط الشراء"}</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="اسم المتجر" placeholder="Amazon.sa أو الموقع الرسمي" value={linkForm.store_name} onChange={(value) => setLinkForm((current) => ({ ...current, store_name: value }))} />
            <Field label="الرابط" placeholder="https://example.com" value={linkForm.url} onChange={(value) => setLinkForm((current) => ({ ...current, url: value }))} />
            <label className="grid gap-2 text-sm font-semibold text-slate-300"><span>نوع الرابط</span><select value={linkForm.link_type} onChange={(event) => setLinkForm((current) => ({ ...current, link_type: event.target.value as LinkForm["link_type"] }))} className="h-12 rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-slate-100 outline-none focus:border-blue-400"><option value="store">متجر</option><option value="official">الموقع الرسمي</option><option value="other">أخرى</option></select></label>
            <Field label="الترتيب" type="number" value={linkForm.sort_order} onChange={(value) => setLinkForm((current) => ({ ...current, sort_order: value }))} />
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-300"><input type="checkbox" checked={linkForm.is_active} onChange={(event) => setLinkForm((current) => ({ ...current, is_active: event.target.checked }))} className="h-5 w-5 accent-blue-500" />الرابط فعال</label>
          <p className="mt-3 text-xs leading-6 text-slate-500">يجب أن يبدأ الرابط بـ http:// أو https://. الرابط غير الفعال يبقى محفوظاً ولا يظهر للمستخدم العام.</p>
          <div className="mt-4 flex flex-wrap gap-3"><ActionButton disabled={saving !== null}>{saving === "link" ? "جارٍ الحفظ..." : editingLinkId === null ? "إضافة الرابط" : "حفظ التعديل"}</ActionButton>{editingLinkId !== null && <ActionButton tone="muted" onClick={resetLinkEditor}>إلغاء التعديل</ActionButton>}</div>
        </form>
        <div className="mt-5 grid gap-3">
          {links.length === 0 ? <p className="text-sm text-slate-500">لا توجد روابط شراء مرتبطة.</p> : links.map((row) => <div key={String(row.id)} className="rounded-2xl border border-slate-800 bg-slate-950/45 p-4"><div className="flex flex-wrap items-start justify-between gap-4"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="font-bold text-white">{String(row.store_name ?? "متجر غير مسمى")}</span><span className={`rounded-full px-3 py-1 text-xs font-bold ${row.is_active === false ? "bg-slate-700 text-slate-300" : "bg-emerald-400/10 text-emerald-200"}`}>{row.is_active === false ? "غير فعال" : "فعال"}</span></div><span className="mt-2 inline-block rounded-full bg-blue-400/10 px-3 py-1 text-xs font-bold text-blue-200">{row.link_type === "official" ? "الموقع الرسمي" : row.link_type === "other" ? "أخرى" : "متجر"}</span><a href={String(row.url ?? "#")} target="_blank" rel="noreferrer" className="mt-3 block max-w-full truncate text-sm text-blue-300 underline-offset-4 hover:text-blue-200 hover:underline">{String(row.url ?? "—")}</a><p className="mt-2 text-xs text-slate-500">الترتيب: {String(row.sort_order ?? "0")}</p></div><div className="flex shrink-0 gap-2"><ActionButton tone="muted" onClick={() => startLinkEdit(row)} disabled={saving !== null}>تعديل</ActionButton><ActionButton tone="danger" onClick={() => void deleteLink(row)} disabled={saving !== null}>حذف</ActionButton></div></div></div>)}
        </div>
      </CollapsibleSection>
      <CollapsibleSection id="metadata" title="معلومات غير قابلة للتعديل الآن" open={Boolean(openSections.metadata)} onToggle={() => toggleSection("metadata")}><ReadOnlySummary data={data.laptop} fields={["is_published", "image_url", "created_at", "updated_at"]} /></CollapsibleSection>
    </div>}
  </div></main>;
}

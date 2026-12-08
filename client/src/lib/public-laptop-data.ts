import { supabase } from "@/lib/supabase";

export type CategoryKey =
  | "study"
  | "programming"
  | "engineering"
  | "design"
  | "gaming";

export type PublicLaptopLink = {
  id: number;
  storeName: string;
  url: string;
  linkType: "store" | "official" | "other";
  sortOrder: number;
  isActive: boolean;
};

export type PublicLaptop = {
  id: string;
  brand: string;
  model: string;
  slug: string;
  year: string;
  generation: string;
  categories: CategoryKey[];
  primaryCategory: CategoryKey;
  badge: string;
  badgeAr: string;
  badgeEn: string;
  color: string;
  processor: string;
  processorGen: string;
  ram: string;
  ramType: string;
  memorySpeed: string;
  storage: string;
  storageType: string;
  gpu: string;
  screen: string;
  resolution: string;
  panel: string;
  refresh: string;
  battery: string;
  weight: string;
  os: string;
  priceUSD: number;
  score: string;
  description: string;
  descriptionAr: string;
  descriptionEn: string;
  advantages: string[];
  advantagesEn: string[];
  considerations: string[];
  considerationsEn: string[];
  bestFor: string[];
  bestForEn: string[];
  purchaseLinks: PublicLaptopLink[];
  imageUrl: string | null;
  isPublished: boolean;
};

type DbRow = Record<string, unknown>;

type PublicDataRows = {
  laptops: DbRow[];
  specs: DbRow[];
  categories: DbRow[];
  benefits: DbRow[];
  useCases: DbRow[];
  links: DbRow[];
};

const CATEGORY_KEYS = new Set<CategoryKey>([
  "study",
  "programming",
  "engineering",
  "design",
  "gaming",
]);

const laptopSelect = [
  "id",
  "brand",
  "model",
  "slug",
  "year",
  "generation",
  "badge_ar",
  "badge_en",
  "primary_category_key",
  "color",
  "description_ar",
  "description_en",
  "os",
  "price_usd",
  "score",
  "image_url",
  "is_published",
].join(", ");

const specsSelect = [
  "laptop_id",
  "processor",
  "processor_generation",
  "ram",
  "ram_type",
  "memory_speed",
  "storage",
  "storage_type",
  "gpu",
  "screen",
  "resolution",
  "panel",
  "refresh_rate",
  "battery",
  "weight",
].join(", ");

const categoriesSelect = "laptop_id, category_key";
const benefitsSelect = "id, laptop_id, benefit_type, text_ar, text_en, sort_order";
const useCasesSelect = "id, laptop_id, use_case_key, label_ar, label_en, sort_order";
const linksSelect = "id, laptop_id, store_name, url, link_type, sort_order, is_active";

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function trimmedText(value: unknown): string {
  return text(value).trim();
}

function number(value: unknown, fallback = 0): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function scoreText(value: unknown): string {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toFixed(1) : trimmedText(value);
}

function boolean(value: unknown): boolean {
  return value === true;
}

function sortOrder(value: unknown): number {
  return number(value);
}

function bySortOrderThenId(a: DbRow, b: DbRow): number {
  return sortOrder(a.sort_order) - sortOrder(b.sort_order) || number(a.id) - number(b.id);
}

function categoryKey(value: unknown): CategoryKey | null {
  const key = text(value) as CategoryKey;
  return CATEGORY_KEYS.has(key) ? key : null;
}

function groupRows(rows: DbRow[]): Map<string, DbRow[]> {
  const grouped = new Map<string, DbRow[]>();
  for (const row of rows) {
    const laptopId = text(row.laptop_id);
    const current = grouped.get(laptopId) ?? [];
    current.push(row);
    grouped.set(laptopId, current);
  }
  return grouped;
}

function requireSpecs(specsByLaptop: Map<string, DbRow[]>, laptopId: string): DbRow {
  const rows = specsByLaptop.get(laptopId) ?? [];
  if (rows.length === 0) {
    throw new Error(`Missing laptop_specs row for laptop ${laptopId}.`);
  }
  return rows[0];
}

export function transformPublicLaptopRows(rows: PublicDataRows): PublicLaptop[] {
  const specsByLaptop = groupRows(rows.specs);
  const categoriesByLaptop = groupRows(rows.categories);
  const benefitsByLaptop = groupRows(rows.benefits);
  const useCasesByLaptop = groupRows(rows.useCases);
  const linksByLaptop = groupRows(rows.links);

  return rows.laptops.map((laptop) => {
    const id = text(laptop.id);
    const specs = requireSpecs(specsByLaptop, id);
    const categoryRows = categoriesByLaptop.get(id) ?? [];
    const benefits = [...(benefitsByLaptop.get(id) ?? [])].sort(bySortOrderThenId);
    const useCases = [...(useCasesByLaptop.get(id) ?? [])].sort(bySortOrderThenId);
    const links = [...(linksByLaptop.get(id) ?? [])]
      .filter((row) => boolean(row.is_active))
      .sort(bySortOrderThenId);

    const categories = categoryRows
      .map((row) => categoryKey(row.category_key))
      .filter((key): key is CategoryKey => key !== null);
    const primaryCategory = categoryKey(laptop.primary_category_key);
    if (!primaryCategory) {
      throw new Error(`Missing or invalid primary category for laptop ${id}.`);
    }
    const advantages = benefits.filter((row) => row.benefit_type === "advantage");
    const considerations = benefits.filter((row) => row.benefit_type === "consideration");

    const badgeAr = text(laptop.badge_ar);
    const descriptionAr = text(laptop.description_ar);

    return {
      id,
      brand: text(laptop.brand),
      model: text(laptop.model),
      slug: text(laptop.slug),
      year: text(laptop.year),
      generation: text(laptop.generation),
      categories,
      primaryCategory,
      badge: badgeAr,
      badgeAr,
      badgeEn: trimmedText(laptop.badge_en),
      color: text(laptop.color),
      processor: text(specs.processor),
      processorGen: text(specs.processor_generation),
      ram: text(specs.ram),
      ramType: text(specs.ram_type),
      memorySpeed: text(specs.memory_speed),
      storage: text(specs.storage),
      storageType: text(specs.storage_type),
      gpu: text(specs.gpu),
      screen: text(specs.screen),
      resolution: text(specs.resolution),
      panel: text(specs.panel),
      refresh: text(specs.refresh_rate),
      battery: text(specs.battery),
      weight: text(specs.weight),
      os: text(laptop.os),
      priceUSD: number(laptop.price_usd),
      score: scoreText(laptop.score),
      description: descriptionAr,
      descriptionAr,
      descriptionEn: text(laptop.description_en),
      advantages: advantages.map((row) => text(row.text_ar)),
      advantagesEn: advantages.map((row) => text(row.text_en)),
      considerations: considerations.map((row) => text(row.text_ar)),
      considerationsEn: considerations.map((row) => text(row.text_en)),
      bestFor: useCases.map((row) => text(row.label_ar)),
      bestForEn: useCases.map((row) => text(row.label_en)),
      purchaseLinks: links.map((row) => ({
        id: number(row.id),
        storeName: text(row.store_name),
        url: text(row.url),
        linkType: (text(row.link_type) || "other") as PublicLaptopLink["linkType"],
        sortOrder: sortOrder(row.sort_order),
        isActive: boolean(row.is_active),
      })),
      imageUrl: laptop.image_url == null ? null : text(laptop.image_url),
      isPublished: boolean(laptop.is_published),
    };
  });
}

async function readPublicDataRows(): Promise<PublicDataRows> {
  const [laptopsResult, specsResult, categoriesResult, benefitsResult, useCasesResult, linksResult] = await Promise.all([
    supabase.from("laptops").select(laptopSelect).order("id", { ascending: true }),
    supabase.from("laptop_specs").select(specsSelect).order("laptop_id", { ascending: true }),
    supabase.from("laptop_categories").select(categoriesSelect).order("laptop_id", { ascending: true }).order("category_key", { ascending: true }),
    supabase.from("laptop_benefits").select(benefitsSelect).order("laptop_id", { ascending: true }).order("sort_order", { ascending: true }),
    supabase.from("laptop_use_cases").select(useCasesSelect).order("laptop_id", { ascending: true }).order("sort_order", { ascending: true }),
    supabase.from("laptop_links").select(linksSelect).eq("is_active", true).order("laptop_id", { ascending: true }).order("sort_order", { ascending: true }),
  ]);

  const failedError = [laptopsResult, specsResult, categoriesResult, benefitsResult, useCasesResult, linksResult]
    .map((result) => result.error)
    .find((error) => Boolean(error));
  if (failedError) {
    throw new Error(`Unable to load public laptop data: ${String(failedError.message ?? failedError)}`);
  }

  return {
    laptops: (laptopsResult.data ?? []) as unknown as DbRow[],
    specs: (specsResult.data ?? []) as unknown as DbRow[],
    categories: (categoriesResult.data ?? []) as unknown as DbRow[],
    benefits: (benefitsResult.data ?? []) as unknown as DbRow[],
    useCases: (useCasesResult.data ?? []) as unknown as DbRow[],
    links: (linksResult.data ?? []) as unknown as DbRow[],
  };
}

export async function fetchPublicLaptops(): Promise<PublicLaptop[]> {
  const rows = await readPublicDataRows();
  return transformPublicLaptopRows(rows);
}

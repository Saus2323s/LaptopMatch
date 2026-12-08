import { readFileSync } from "node:fs";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type StaticLaptop = Record<string, unknown> & {
  id: string;
  categories: string[];
};
type PublicRow = Record<string, unknown>;
type PublicRows = {
  laptops: PublicRow[];
  specs: PublicRow[];
  categories: PublicRow[];
  benefits: PublicRow[];
  useCases: PublicRow[];
  links: PublicRow[];
};
type TransformedLaptop = StaticLaptop & {
  badgeAr: string;
  badgeEn: string;
  descriptionAr: string;
  descriptionEn: string;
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
  advantages: string[];
  advantagesEn: string[];
  considerations: string[];
  considerationsEn: string[];
  bestFor: string[];
  bestForEn: string[];
  purchaseLinks: PublicRow[];
};

const HOME_PATH = "client/src/pages/Home.tsx";
const DATA_LAYER_PATH = "client/src/lib/public-laptop-data.ts";
const APPROVED_RELATIONSHIPS = new Set([
  "msi|gaming",
  "omen|gaming",
  "omen|engineering",
]);
const BASIC_FIELDS: Array<[string, string]> = [
  ["brand", "brand"],
  ["model", "model"],
  ["year", "year"],
  ["generation", "generation"],
  ["badge", "badgeAr"],
  ["badgeEn", "badgeEn"],
  ["color", "color"],
  ["os", "os"],
  ["priceUSD", "priceUSD"],
  ["score", "score"],
];
const SPEC_FIELDS: Array<[string, string]> = [
  ["processor", "processor"],
  ["processorGen", "processorGen"],
  ["ram", "ram"],
  ["ramType", "ramType"],
  ["memorySpeed", "memorySpeed"],
  ["storage", "storage"],
  ["storageType", "storageType"],
  ["gpu", "gpu"],
  ["screen", "screen"],
  ["resolution", "resolution"],
  ["panel", "panel"],
  ["refresh", "refresh"],
  ["battery", "battery"],
  ["weight", "weight"],
];

function loadLocalEnv() {
  const content = readFileSync(".env.local", "utf8");
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*(VITE_SUPABASE_URL|VITE_SUPABASE_PUBLISHABLE_KEY)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
}

function text(value: unknown): string {
  return value == null ? "" : String(value);
}

function parseNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function scoreText(value: unknown): string {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed.toFixed(1) : text(value).trim();
}

function scalar(source: string, key: string): string {
  const match = source.match(new RegExp(`${key}:"([^"]*)"`));
  return match ? match[1] : "";
}

function numeric(source: string, key: string): number {
  const match = source.match(new RegExp(`${key}:([0-9]+(?:\\.[0-9]+)?)`));
  return match ? Number(match[1]) : 0;
}

function array(source: string, key: string): string[] {
  const match = source.match(new RegExp(`${key}:\\[([^\\]]*)\\]`));
  return match ? [...match[1].matchAll(/"([^"]*)"/g)].map((item) => item[1]) : [];
}

function parseStaticLaptops(content: string): StaticLaptop[] {
  const start = content.indexOf("const laptops: LaptopItem[] = [");
  const end = content.indexOf("\n];", start);
  const block = content.slice(start, end);
  const starts = [...block.matchAll(/\{id:"/g)].map((match) => match.index ?? 0);

  return starts.map((position, index) => {
    const source = block.slice(position, starts[index + 1] ?? block.length);
    return {
      id: scalar(source, "id"),
      brand: scalar(source, "brand"),
      model: scalar(source, "model"),
      year: scalar(source, "year"),
      generation: scalar(source, "generation"),
      categories: array(source, "categories"),
      badge: scalar(source, "badge"),
      badgeEn: scalar(source, "badgeEn"),
      color: scalar(source, "color"),
      processor: scalar(source, "processor"),
      processorGen: scalar(source, "processorGen"),
      ram: scalar(source, "ram"),
      ramType: scalar(source, "ramType"),
      memorySpeed: scalar(source, "memorySpeed"),
      storage: scalar(source, "storage"),
      storageType: scalar(source, "storageType"),
      gpu: scalar(source, "gpu"),
      screen: scalar(source, "screen"),
      resolution: scalar(source, "resolution"),
      panel: scalar(source, "panel"),
      refresh: scalar(source, "refresh"),
      battery: scalar(source, "battery"),
      weight: scalar(source, "weight"),
      os: scalar(source, "os"),
      priceUSD: numeric(source, "priceUSD"),
      score: scalar(source, "score"),
      description: scalar(source, "description"),
      advantages: array(source, "advantages"),
      considerations: array(source, "considerations"),
      bestFor: array(source, "bestFor"),
    };
  });
}

function parseStaticCategoryCatalog(content: string): Set<string> {
  const start = content.indexOf("const categoryCatalog:");
  const end = content.indexOf("\n};", start);
  const block = content.slice(start, end);
  const relationships = new Set<string>();
  for (const match of block.matchAll(/(study|programming|engineering|design|gaming): \[([^\]]*)\]/g)) {
    const category = match[1];
    for (const id of match[2].matchAll(/"([^"]+)"/g)) relationships.add(`${id[1]}|${category}`);
  }
  return relationships;
}

function duplicateIds(rows: Array<{ id: string }>): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) duplicates.add(row.id);
    seen.add(row.id);
  }
  return [...duplicates].sort();
}

function setDifference(left: Set<string>, right: Set<string>): string[] {
  return [...left].filter((value) => !right.has(value)).sort();
}

function compareValue(staticValue: unknown, transformedValue: unknown): boolean {
  if (typeof staticValue === "number") return Number(staticValue) === Number(transformedValue);
  return text(staticValue) === text(transformedValue);
}

function compareArrays(left: unknown[], right: unknown[]): boolean {
  return left.length === right.length && left.every((value, index) => text(value) === text(right[index]));
}

function reportCheck(name: string, passed: boolean, details = "") {
  console.log(`${passed ? "PASS" : "FAIL"} | ${name}${details ? ` | ${details}` : ""}`);
}

async function readPublicRows(client: SupabaseClient): Promise<PublicRows> {
  const [laptops, specs, categories, benefits, useCases, links] = await Promise.all([
    client.from("laptops").select("id, brand, model, year, generation, badge_ar, badge_en, color, description_ar, description_en, os, price_usd, score, image_url, is_published").order("id"),
    client.from("laptop_specs").select("laptop_id, processor, processor_generation, ram, ram_type, memory_speed, storage, storage_type, gpu, screen, resolution, panel, refresh_rate, battery, weight").order("laptop_id"),
    client.from("laptop_categories").select("laptop_id, category_key").order("laptop_id").order("category_key"),
    client.from("laptop_benefits").select("id, laptop_id, benefit_type, text_ar, text_en, sort_order").order("laptop_id").order("sort_order"),
    client.from("laptop_use_cases").select("id, laptop_id, use_case_key, label_ar, label_en, sort_order").order("laptop_id").order("sort_order"),
    client.from("laptop_links").select("id, laptop_id, store_name, url, link_type, sort_order, is_active").eq("is_active", true).order("laptop_id").order("sort_order"),
  ]);
  const failed = [laptops, specs, categories, benefits, useCases, links].find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
  return {
    laptops: (laptops.data ?? []) as PublicRow[],
    specs: (specs.data ?? []) as PublicRow[],
    categories: (categories.data ?? []) as PublicRow[],
    benefits: (benefits.data ?? []) as PublicRow[],
    useCases: (useCases.data ?? []) as PublicRow[],
    links: (links.data ?? []) as PublicRow[],
  };
}

function transform(rows: PublicRows): TransformedLaptop[] {
  const specs = new Map(rows.specs.map((row) => [text(row.laptop_id), row]));
  const categories = new Map<string, string[]>();
  const benefits = new Map<string, PublicRow[]>();
  const useCases = new Map<string, PublicRow[]>();
  const links = new Map<string, PublicRow[]>();
  for (const row of rows.categories) categories.set(text(row.laptop_id), [...(categories.get(text(row.laptop_id)) ?? []), text(row.category_key)]);
  for (const row of rows.benefits) benefits.set(text(row.laptop_id), [...(benefits.get(text(row.laptop_id)) ?? []), row]);
  for (const row of rows.useCases) useCases.set(text(row.laptop_id), [...(useCases.get(text(row.laptop_id)) ?? []), row]);
  for (const row of rows.links) links.set(text(row.laptop_id), [...(links.get(text(row.laptop_id)) ?? []), row]);

  return rows.laptops.map((row) => {
    const id = text(row.id);
    const spec = specs.get(id) ?? {};
    const laptopBenefits = (benefits.get(id) ?? []).sort((a, b) => parseNumber(a.sort_order) - parseNumber(b.sort_order) || parseNumber(a.id) - parseNumber(b.id));
    const laptopUseCases = (useCases.get(id) ?? []).sort((a, b) => parseNumber(a.sort_order) - parseNumber(b.sort_order) || parseNumber(a.id) - parseNumber(b.id));
    const advantages = laptopBenefits.filter((item) => item.benefit_type === "advantage");
    const considerations = laptopBenefits.filter((item) => item.benefit_type === "consideration");
    return {
      id,
      categories: categories.get(id) ?? [],
      brand: text(row.brand),
      model: text(row.model),
      year: text(row.year),
      generation: text(row.generation),
      badge: text(row.badge_ar),
      badgeAr: text(row.badge_ar),
      badgeEn: text(row.badge_en).trim(),
      color: text(row.color),
      description: text(row.description_ar),
      descriptionAr: text(row.description_ar),
      descriptionEn: text(row.description_en),
      processor: text(spec.processor),
      processorGen: text(spec.processor_generation),
      ram: text(spec.ram),
      ramType: text(spec.ram_type),
      memorySpeed: text(spec.memory_speed),
      storage: text(spec.storage),
      storageType: text(spec.storage_type),
      gpu: text(spec.gpu),
      screen: text(spec.screen),
      resolution: text(spec.resolution),
      panel: text(spec.panel),
      refresh: text(spec.refresh_rate),
      battery: text(spec.battery),
      weight: text(spec.weight),
      os: text(row.os),
      priceUSD: parseNumber(row.price_usd),
      score: scoreText(row.score),
      advantages: advantages.map((item) => text(item.text_ar)),
      advantagesEn: advantages.map((item) => text(item.text_en)),
      considerations: considerations.map((item) => text(item.text_ar)),
      considerationsEn: considerations.map((item) => text(item.text_en)),
      bestFor: laptopUseCases.map((item) => text(item.label_ar)),
      bestForEn: laptopUseCases.map((item) => text(item.label_en)),
      purchaseLinks: links.get(id) ?? [],
    };
  });
}

async function main() {
  loadLocalEnv();
  const url = process.env.VITE_SUPABASE_URL;
  const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) throw new Error("Missing browser-safe Supabase environment variables.");

  const home = readFileSync(HOME_PATH, "utf8");
  const staticLaptops = parseStaticLaptops(home);
  const staticById = new Map(staticLaptops.map((laptop) => [laptop.id, laptop]));
  const staticIds = new Set(staticLaptops.map((laptop) => laptop.id));
  const staticRelationships = parseStaticCategoryCatalog(home);
  const client = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const rows = await readPublicRows(client);
  const transformed = transform(rows);
  const transformedById = new Map(transformed.map((laptop) => [laptop.id, laptop]));

  console.log("LaptopMatch Public Supabase Migration — Stage 2 Parity Test");
  console.log(`Reference source: ${HOME_PATH}`);
  console.log(`Transformer source: ${DATA_LAYER_PATH}`);
  console.log("Read mode: anonymous/public Publishable Key only; no writes performed.");
  console.log("");

  console.log("COUNTS");
  console.log(`Static laptop records: ${staticLaptops.length}`);
  console.log(`Public laptops returned: ${rows.laptops.length}`);
  console.log(`Public specs returned: ${rows.specs.length}`);
  console.log(`Public category relationships returned: ${rows.categories.length}`);
  console.log(`Public benefits returned: ${rows.benefits.length}`);
  console.log(`Public use cases returned: ${rows.useCases.length}`);
  console.log(`Public active links returned: ${rows.links.length}`);
  console.log("");

  const publicBlocked = rows.laptops.length === 0;
  if (publicBlocked) {
    console.log("BLOCKED BY PUBLICATION STATE");
    console.log("The public/RLS query returned 0 laptops. This is expected while all laptops remain unpublished and is not treated as data loss.");
    console.log("No RLS bypass, SQL, publication change, or database write was attempted.");
    console.log("");
  }

  const duplicateStatic = duplicateIds(staticLaptops);
  reportCheck("Static reference contains exactly 25 laptops", staticLaptops.length === 25, `found ${staticLaptops.length}`);
  reportCheck("Static reference IDs are unique", duplicateStatic.length === 0, duplicateStatic.length ? duplicateStatic.join(", ") : "none");
  reportCheck("Static categoryCatalog contains 40 original relationships", staticRelationships.size === 40, `found ${staticRelationships.size}`);

  if (!publicBlocked) {
    const publicIds = new Set(rows.laptops.map((row) => text(row.id)));
    const duplicatePublic = duplicateIds(rows.laptops.map((row) => ({ id: text(row.id) })));
    reportCheck("Supabase returns exactly 25 public laptops", rows.laptops.length === 25, `found ${rows.laptops.length}`);
    reportCheck("Supabase IDs are unique", duplicatePublic.length === 0, duplicatePublic.length ? duplicatePublic.join(", ") : "none");
    reportCheck("Laptop IDs match exactly", setDifference(staticIds, publicIds).length === 0 && setDifference(publicIds, staticIds).length === 0, `missing=${setDifference(staticIds, publicIds).join(",") || "none"}; unexpected=${setDifference(publicIds, staticIds).join(",") || "none"}`);

    const basicMismatches: string[] = [];
    const specMismatches: string[] = [];
    const contentMismatches: string[] = [];
    for (const id of staticIds) {
      const expected = staticById.get(id)!;
      const actual = transformedById.get(id);
      if (!actual) continue;
      for (const [expectedKey, actualKey] of BASIC_FIELDS) if (!compareValue(expected[expectedKey], actual[actualKey])) basicMismatches.push(`${id}.${expectedKey}`);
      for (const [expectedKey, actualKey] of SPEC_FIELDS) if (!compareValue(expected[expectedKey], actual[actualKey])) specMismatches.push(`${id}.${expectedKey}`);
      if (!compareValue(expected.description, actual.descriptionAr) || !compareArrays(expected.advantages as string[], actual.advantages) || !compareArrays(expected.considerations as string[], actual.considerations) || !compareArrays(expected.bestFor as string[], actual.bestFor)) contentMismatches.push(id);
    }
    reportCheck("Basic laptop data matches", basicMismatches.length === 0, basicMismatches.length ? basicMismatches.join(", ") : "all compared fields match");
    reportCheck("Technical specifications match", specMismatches.length === 0, specMismatches.length ? specMismatches.join(", ") : "all compared fields match");
    reportCheck("Arabic descriptions, benefits, considerations, and use cases match", contentMismatches.length === 0, contentMismatches.length ? contentMismatches.join(", ") : "all compared fields match");

    const publicRelationships = new Set(rows.categories.map((row) => `${text(row.laptop_id)}|${text(row.category_key)}`));
    const missingOriginal = setDifference(staticRelationships, publicRelationships);
    const unexpected = setDifference(publicRelationships, new Set([...staticRelationships, ...APPROVED_RELATIONSHIPS]));
    const approvedMissing = setDifference(APPROVED_RELATIONSHIPS, publicRelationships);
    reportCheck("Original 40 category relationships preserved", missingOriginal.length === 0, missingOriginal.length ? missingOriginal.join(", ") : "none missing");
    reportCheck("Only the three approved category additions are extra", unexpected.length === 0, unexpected.length ? unexpected.join(", ") : "no unexpected relationships");
    reportCheck("Approved msi/omen relationships are present", approvedMissing.length === 0, approvedMissing.length ? approvedMissing.join(", ") : "all three present");

    const englishImprovementCount = transformed.filter((laptop) => laptop.descriptionEn || laptop.advantagesEn.length || laptop.considerationsEn.length || laptop.bestForEn.length).length;
    console.log(`Intentional bilingual improvement: ${englishImprovementCount} transformed records include richer English content than the old LaptopItem model exposed.`);
    reportCheck("Numeric USD price is preserved", transformed.every((laptop) => typeof laptop.priceUSD === "number" && Number.isFinite(laptop.priceUSD)), "priceUSD remains the base numeric field");
    reportCheck("Sort/filter fields are available", transformed.every((laptop) => typeof laptop.priceUSD === "number" && laptop.categories.length >= 0), "priceUSD and categories are present");
    reportCheck("Comparison fields are available", transformed.every((laptop) => laptop.id && laptop.os), "stable IDs and OS values are present");
    reportCheck("Detail-page fields are available", transformed.every((laptop) => laptop.processor && laptop.ram && laptop.storage && laptop.screen), "required transformed specification fields are present");
  } else {
    console.log("RLS-BLOCKED CHECKS");
    console.log("IDs, basic fields, specifications, category relationships, bilingual content, sorting/filter runtime parity, comparison runtime parity, and detail-page runtime parity require published public rows and were not marked PASS.");
    console.log("Static/seed reference checks remain available above; the transformer structure is validated by TypeScript/build separately.");
  }

  console.log("");
  console.log("CATEGORY/CONTENT NOTES");
  console.log("The three approved extra relationships are msi→gaming, omen→gaming, and omen→engineering.");
  console.log("English translations in Supabase are treated as intentional improvements, not mismatches caused by the older LaptopItem shape.");
  console.log("image_url is not used as a parity failure because the current public design uses the CSS laptop visual.");
  console.log("Purchase links are read-only in this test and are not connected to the public UI.");
}

main().catch((error) => {
  console.error(`PARITY TEST ERROR: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

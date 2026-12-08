import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.VITE_SUPABASE_URL ?? import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

describe("temporary Supabase browser configuration", () => {
  it("can perform a lightweight read using the publishable key", async () => {
    expect(supabaseUrl).toMatch(/^https:\/\/[^\s]+\.supabase\.co$/);
    expect(supabasePublishableKey).toMatch(/^sb_publishable_[A-Za-z0-9_-]+$/);

    const client = createClient(supabaseUrl, supabasePublishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { error } = await client.from("laptops").select("id").limit(1);

    expect(error).toBeNull();
  }, 15000);
});

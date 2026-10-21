import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// NEXT_PUBLIC_ values are baked in at build time, so they must be read with these literal names.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
// Newer Supabase projects call this the publishable key; older ones the anon key. Either works.
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient | null | undefined;

/** The Supabase client, or null when the env vars are missing and Quotient runs browser-only. */
export function getSupabase(): SupabaseClient | null {
  if (client === undefined) client = url && key ? createClient(url, key) : null;
  return client;
}

export const supabaseConfigured = Boolean(url && key);

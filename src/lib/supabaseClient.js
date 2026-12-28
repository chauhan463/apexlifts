import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && key);

// Do not crash at module import time when env vars are missing — this allows
// the value-first calculator and 1-click Live Demo Mode to run at $0 with zero config.
export const supabase = isSupabaseConfigured ? createClient(url, key) : null;

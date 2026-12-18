// lib/supabase.js: the browser's own connection to Supabase, used ONLY for sign up / log in / log out.
// It uses the PUBLISHABLE key, which is public by design. The secret key never comes near this site.
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
);

// lib/supabase.js: the three ways this API talks to Supabase.
import { createClient } from "@supabase/supabase-js";
import { config } from "../config/env.js";

const options = { auth: { persistSession: false, autoRefreshToken: false } };

function requireConfig() {
  if (config.missing.length > 0) {
    throw new Error(`Missing environment variables: ${config.missing.join(", ")}`);
  }
}

// 1. ADMIN client (secret key). Used for ONE job: the bouncer asks Supabase whose token this is.
//    It bypasses Row Level Security, so it never reads or writes game data.
let admin;
export function adminClient() {
  requireConfig();
  admin ??= createClient(config.supabaseUrl, config.supabaseSecretKey, options);
  return admin;
}

// 2. PUBLIC client (publishable key, no user). Reads public data as a visitor ("anon"),
//    so Row Level Security still decides what comes back.
let publicDb;
export function publicClient() {
  requireConfig();
  publicDb ??= createClient(config.supabaseUrl, config.supabasePublishableKey, options);
  return publicDb;
}

// 3. USER client (publishable key + the user's token), made fresh for every request.
//    The database sees the request as THAT user, so auth.uid() in our RLS policies is them.
//    This is the Track A "per-request client": the database refuses, not just the API.
export function userClient(token) {
  requireConfig();
  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    ...options,
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
}

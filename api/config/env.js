// config/env.js: the ONLY file that reads process.env.
// On your laptop the values come from .env. On Vercel they come from
// Project Settings -> Environment Variables (then redeploy).

function read(name) {
  const value = process.env[name];
  if (value === undefined || value.trim() === "") return null;
  return value.trim();
}

// "http://localhost:5173, https://my-site.vercel.app/" -> ["http://localhost:5173", "https://my-site.vercel.app"]
function originList(raw) {
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, "")) // origins never end with a slash
    .filter(Boolean);
}

const REQUIRED = ["SUPABASE_URL", "SUPABASE_SECRET_KEY", "SUPABASE_PUBLISHABLE_KEY"];

export const config = Object.freeze({
  supabaseUrl: read("SUPABASE_URL"),
  supabaseSecretKey: read("SUPABASE_SECRET_KEY"),
  supabasePublishableKey: read("SUPABASE_PUBLISHABLE_KEY"),
  corsOrigins: originList(read("CORS_ORIGINS") ?? "http://localhost:5173"),
  port: Number(read("PORT") ?? 3000),
  // Names only, never values: /api/health shows this list so a missing variable is obvious after a deploy.
  missing: REQUIRED.filter((name) => read(name) === null),
});

// lib/api.js: the ONLY file that knows where the API lives.
// VITE_API_URL comes from .env.local (npm run dev) or the site's Vercel project (then redeploy).
import { supabase } from "./supabase.js";

const raw = import.meta.env.VITE_API_URL;
export const API_URL = raw ? raw.trim().replace(/\/+$/, "") : "";

// One helper for every request. If someone is logged in, their token rides along as
//   Authorization: Bearer <token>
// and the API's bouncer checks it before any protected route runs.
async function request(path, { method = "GET", body } = {}) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch only throws when the browser got no readable answer: API down, wrong address, or CORS.
    throw new Error("Could not reach the arena's API. Check VITE_API_URL and the API's CORS_ORIGINS.");
  }

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.error ?? `Request failed with status ${response.status}`);
    error.status = response.status;
    error.details = payload.details;
    throw error;
  }
  return payload;
}

export const api = {
  races: () => request("/api/races"),
  race: (id) => request(`/api/races/${id}`),
  board: (id) => request(`/api/races/${id}/board`),
  racers: () => request("/api/racers"),

  myRacers: () => request("/api/racers/mine"),
  registerPilot: (pilot) => request("/api/racers", { method: "POST", body: pilot }),
  updatePilot: (id, changes) => request(`/api/racers/${id}`, { method: "PATCH", body: changes }),
  retirePilot: (id) => request(`/api/racers/${id}`, { method: "DELETE" }),
  enterRace: (raceId, racerId) => request(`/api/races/${raceId}/entries`, { method: "POST", body: { racer_id: racerId } }),
  withdraw: (raceId, racerId) => request(`/api/races/${raceId}/entries/${racerId}`, { method: "DELETE" }),

  myBets: () => request("/api/bets/mine"),
  placeBet: (bet) => request("/api/bets", { method: "POST", body: bet }),
  updateBet: (id, changes) => request(`/api/bets/${id}`, { method: "PATCH", body: changes }),
  cancelBet: (id) => request(`/api/bets/${id}`, { method: "DELETE" }),
};

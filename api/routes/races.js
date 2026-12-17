// routes/races.js: races, lineups, Watto's Odds and the public betting board.
import { Router } from "express";
import { publicClient } from "../lib/supabase.js";
import { HttpError } from "../lib/httpError.js";
import { parseId } from "../lib/validate.js";
import { requireUser } from "../middleware/requireUser.js";
import { wattoOdds } from "../services/odds.js";

const router = Router();

const PILOT_COLUMNS = "id, pilot_name, species, pod_name, engine, races_run, wins, user_id";

// Never send user_id to the public. A pilot is either a seeded legend or a player's pilot.
export function publicPilot({ user_id, ...pilot }) {
  return { ...pilot, is_legend: user_id === null };
}

// Shared by several routes: load one race with its track and lineup, or 404.
export async function loadRace(id) {
  const { data, error } = await publicClient()
    .from("races")
    .select(`id, name, starts_at, status, track:tracks(*), race_entries(racer:racers(${PILOT_COLUMNS}))`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new HttpError(404, `No race with id ${id}`);
  const { race_entries, ...race } = data;
  return { ...race, lineup: race_entries.map((entry) => entry.racer) };
}

// GET /api/races -> every race, soonest first
router.get("/", async (req, res) => {
  const { data, error } = await publicClient()
    .from("races")
    .select("id, name, starts_at, status, track:tracks(id, name, planet), race_entries(count)")
    .order("starts_at");
  if (error) throw error;
  res.json(data.map(({ race_entries, ...race }) => ({ ...race, lineup_size: race_entries[0]?.count ?? 0 })));
});

// GET /api/races/:id -> one race, its track, its lineup, and Watto's Odds
router.get("/:id", async (req, res) => {
  const race = await loadRace(parseId(req.params.id));
  res.json({ ...race, lineup: race.lineup.map(publicPilot), odds: wattoOdds(race.lineup) });
});

// GET /api/races/:id/board -> public betting totals. Sums only: never who bet, never how many people.
router.get("/:id/board", async (req, res) => {
  const race = await loadRace(parseId(req.params.id));
  const { data, error } = await publicClient().rpc("race_board", { p_race_id: race.id });
  if (error) throw error;

  const name = (racerId) => race.lineup.find((r) => r.id === racerId)?.pilot_name ?? "Unknown pilot";
  const racers = data
    .map((row) => ({
      racer_id: row.racer_id,
      pilot_name: name(row.racer_id),
      total_credits: Number(row.total_credits),
      highest_bet: Number(row.highest_bet),
      by_position: {
        first: Number(row.on_first),
        second: Number(row.on_second),
        third: Number(row.on_third),
        last: Number(row.on_last),
      },
    }))
    .sort((a, b) => b.total_credits - a.total_credits);

  const top = (key) => racers.reduce((best, r) => (r[key] > (best?.[key] ?? 0) ? r : best), null);
  const mostBacked = top("total_credits");
  const biggestBet = top("highest_bet");
  const pools = { first: 0, second: 0, third: 0, last: 0 };
  for (const r of racers) for (const p of Object.keys(pools)) pools[p] += r.by_position[p];

  res.json({
    race_id: race.id,
    total_pot: racers.reduce((sum, r) => sum + r.total_credits, 0),
    pools, // credits riding on each finishing position, across all pilots
    most_backed: mostBacked && { racer_id: mostBacked.racer_id, pilot_name: mostBacked.pilot_name, total_credits: mostBacked.total_credits },
    biggest_single_bet: biggestBet && { racer_id: biggestBet.racer_id, pilot_name: biggestBet.pilot_name, amount: biggestBet.highest_bet },
    racers,
  });
});

// POST /api/races/:id/entries  body: { "racer_id": 13 }  -> enter YOUR pilot in this race
router.post("/:id/entries", requireUser, async (req, res) => {
  const race = await loadRace(parseId(req.params.id));
  const racerId = parseId(req.body?.racer_id, "racer_id");
  if (race.status !== "upcoming") throw new HttpError(409, "Entries are closed for this race");

  // req.db acts as the logged-in user: RLS refuses if this pilot is not theirs.
  const { data, error } = await req.db
    .from("race_entries")
    .insert({ race_id: race.id, racer_id: racerId })
    .select("race_id, racer_id")
    .single();
  if (error?.code === "23505") throw new HttpError(409, "That pilot is already entered in this race");
  if (error?.code === "23503") throw new HttpError(404, `No pilot with id ${racerId}`);
  if (error) throw error;
  res.status(201).json(data);
});

// DELETE /api/races/:id/entries/:racerId -> withdraw YOUR pilot
router.delete("/:id/entries/:racerId", requireUser, async (req, res) => {
  const raceId = parseId(req.params.id);
  const racerId = parseId(req.params.racerId, "racerId");

  const { data, error } = await req.db
    .from("race_entries")
    .delete()
    .eq("race_id", raceId)
    .eq("racer_id", racerId)
    .select("racer_id");
  if (error?.code === "23503") throw new HttpError(409, "Bets are riding on this pilot, so they cannot withdraw");
  if (error) throw error;
  // RLS hides rows that are not yours, so someone else's pilot looks exactly like "not found".
  if (data.length === 0) throw new HttpError(404, `You have no pilot ${racerId} entered in race ${raceId}`);
  res.status(204).end();
});

export default router;

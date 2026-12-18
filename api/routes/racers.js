// routes/racers.js: the pilots. Public to read, owner-only to change.
import { Router } from "express";
import { publicClient } from "../lib/supabase.js";
import { HttpError } from "../lib/httpError.js";
import { parseId, validatePilot } from "../lib/validate.js";
import { requireUser } from "../middleware/requireUser.js";
import { publicPilot } from "./races.js";

const router = Router();
const COLUMNS = "id, pilot_name, species, pod_name, engine, races_run, wins, created_at, user_id";

// GET /api/racers -> every pilot (legends first)
router.get("/", async (req, res) => {
  const { data, error } = await publicClient().from("racers").select(COLUMNS).order("id");
  if (error) throw error;
  res.json(data.map(publicPilot));
});

// GET /api/racers/mine -> the logged-in user's pilots and the races they are entered in
router.get("/mine", requireUser, async (req, res) => {
  const { data, error } = await req.db
    .from("racers")
    .select(`${COLUMNS}, race_entries(race:races(id, name, status))`)
    .eq("user_id", req.user.id)
    .order("id");
  if (error) throw error;
  res.json(
    data.map(({ race_entries, ...pilot }) => ({ ...publicPilot(pilot), races: race_entries.map((e) => e.race) }))
  );
});

// POST /api/racers -> register a pilot. 201 + the pilot.
router.post("/", requireUser, async (req, res) => {
  const pilot = validatePilot(req.body);
  // The owner is stamped from the VERIFIED token, never from the body.
  const { data, error } = await req.db
    .from("racers")
    .insert({ ...pilot, user_id: req.user.id })
    .select(COLUMNS)
    .single();
  if (error) throw error;
  res.status(201).json(publicPilot(data));
});

// PATCH /api/racers/:id -> change your own pilot's details
router.patch("/:id", requireUser, async (req, res) => {
  const id = parseId(req.params.id);
  const changes = validatePilot(req.body, { partial: true });
  const { data, error } = await req.db.from("racers").update(changes).eq("id", id).select(COLUMNS);
  if (error) throw error;
  if (data.length === 0) throw new HttpError(404, `No pilot with id ${id} that you own`);
  res.json(publicPilot(data[0]));
});

// DELETE /api/racers/:id -> retire your own pilot (only if no bets are riding on them)
router.delete("/:id", requireUser, async (req, res) => {
  const id = parseId(req.params.id);
  const { data, error } = await req.db.from("racers").delete().eq("id", id).select("id");
  if (error?.code === "23503") throw new HttpError(409, "Bets are riding on this pilot, so they cannot retire yet");
  if (error) throw error;
  if (data.length === 0) throw new HttpError(404, `No pilot with id ${id} that you own`);
  res.status(204).end();
});

export default router;

// routes/bets.js: private bets. Every route needs a login, and every query runs AS the user,
// so Row Level Security only ever shows or changes that user's own bets.
import { Router } from "express";
import { HttpError } from "../lib/httpError.js";
import { parseId, validateBet } from "../lib/validate.js";
import { requireUser } from "../middleware/requireUser.js";
import { loadRace } from "./races.js";

const router = Router();
router.use(requireUser); // the bouncer stands at the door of this whole router

const COLUMNS =
  "id, race_id, racer_id, position, amount, created_at, updated_at, race:races(id, name, status, starts_at), racer:racers(id, pilot_name)";

// GET /api/bets/mine -> your bets, newest first
router.get("/mine", async (req, res) => {
  const { data, error } = await req.db
    .from("bets")
    .select(COLUMNS)
    .eq("user_id", req.user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  res.json(data);
});

// POST /api/bets  body: { "race_id": 1, "racer_id": 1, "position": "first", "amount": 5000000 }
router.post("/", async (req, res) => {
  const bet = validateBet(req.body);
  const race = await loadRace(bet.race_id);
  if (race.status !== "upcoming") throw new HttpError(409, "Betting is closed for this race");

  const { data, error } = await req.db
    .from("bets")
    .insert({ ...bet, user_id: req.user.id }) // owner from the token, never from the body
    .select(COLUMNS)
    .single();
  if (error?.code === "23503") throw new HttpError(400, "That pilot is not flying in this race");
  if (error) throw error;
  res.status(201).json(data);
});

// PATCH /api/bets/:id -> change the pilot, position or stake of YOUR open bet
router.patch("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const changes = validateBet(req.body, { partial: true });
  const { data, error } = await req.db.from("bets").update(changes).eq("id", id).select(COLUMNS);
  if (error?.code === "23503") throw new HttpError(400, "That pilot is not flying in this race");
  if (error) throw error;
  if (data.length === 0) throw new HttpError(404, `No open bet with id ${id} that is yours`);
  res.json(data[0]);
});

// DELETE /api/bets/:id -> cancel YOUR open bet
router.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const { data, error } = await req.db.from("bets").delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new HttpError(404, `No open bet with id ${id} that is yours`);
  res.status(204).end();
});

export default router;

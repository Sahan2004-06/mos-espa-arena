import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { POSITIONS, credits, positionLabel, estimatePayout } from "../lib/format.js";
import Problem from "./Problem.jsx";

export default function BetSlip({ race, board, onPlaced }) {
  const [racerId, setRacerId] = useState(race.lineup[0]?.id ?? "");
  const [position, setPosition] = useState("first");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [placed, setPlaced] = useState(null);

  const stake = Number(amount);
  const row = board?.racers.find((r) => r.racer_id === Number(racerId));
  const estimate = board && row && stake > 0
    ? estimatePayout({ pool: board.pools[position], onPick: row.by_position[position], stake, extraStake: stake })
    : 0;

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setPlaced(null);
    try {
      const bet = await api.placeBet({ race_id: race.id, racer_id: Number(racerId), position, amount: stake });
      setPlaced(bet);
      setAmount("");
      onPlaced();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="slip-form" onSubmit={handleSubmit}>
      <label>
        Pilot
        <select value={racerId} onChange={(e) => setRacerId(e.target.value)} required>
          {race.lineup.map((r) => <option key={r.id} value={r.id}>{r.pilot_name}</option>)}
        </select>
      </label>

      <fieldset>
        <legend>Finishes</legend>
        <div className="positions">
          {POSITIONS.map((p) => (
            <label key={p.value} className={position === p.value ? "chosen" : ""}>
              <input type="radio" name="position" value={p.value} checked={position === p.value} onChange={() => setPosition(p.value)} />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>

      <label>
        Stake in credits
        <input type="number" min="1" max="100000000" step="1" inputMode="numeric" value={amount}
          onChange={(e) => setAmount(e.target.value)} placeholder="5000000" required />
      </label>

      <p className="estimate" aria-live="polite">
        {estimate > 0
          ? `If this hits, your share of the ${positionLabel(position)} pool is about ${credits(estimate)} right now. Winners split the whole pool for that position.`
          : "Pick a pilot, a finish and a stake to see your share of the pool."}
      </p>

      <button className="btn" type="submit" disabled={saving}>{saving ? "Placing bet…" : "Place bet"}</button>
      <Problem error={error} />
      {placed && (
        <p className="done" role="status">
          Bet placed: {credits(placed.amount)} on {placed.racer.pilot_name} to finish {positionLabel(placed.position)}.{" "}
          <Link to="/my-bets">See my bets</Link>
        </p>
      )}
    </form>
  );
}

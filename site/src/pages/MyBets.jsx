// My bets: only the logged-in user's bets. The API and the database both refuse to show anyone else's.
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { useLoad } from "../lib/useLoad.js";
import { POSITIONS, credits, positionLabel, estimatePayout, plural } from "../lib/format.js";
import Loading from "../components/Loading.jsx";
import Problem from "../components/Problem.jsx";

async function loadBetsAndBoards() {
  const bets = await api.myBets();
  const raceIds = [...new Set(bets.map((b) => b.race_id))];
  const boards = await Promise.all(raceIds.map((id) => api.board(id)));
  return { bets, boards: Object.fromEntries(boards.map((b) => [b.race_id, b])) };
}

function BetRow({ bet, board, onChange }) {
  const [editing, setEditing] = useState(false);
  const [position, setPosition] = useState(bet.position);
  const [amount, setAmount] = useState(String(bet.amount));
  const [error, setError] = useState(null);
  const open = bet.race.status === "upcoming";

  const row = board?.racers.find((r) => r.racer_id === bet.racer_id);
  const estimate = row ? estimatePayout({ pool: board.pools[bet.position], onPick: row.by_position[bet.position], stake: bet.amount }) : 0;

  async function act(fn) {
    setError(null);
    try {
      await fn();
      setEditing(false);
      await onChange();
    } catch (err) {
      setError(err);
    }
  }

  return (
    <li className="bet-row">
      <div className="bet-main">
        <p className="bet-what">
          <strong>{credits(bet.amount)}</strong> on {bet.racer.pilot_name} to finish {positionLabel(bet.position)}
        </p>
        <p className="bet-race"><Link to={`/races/${bet.race_id}`}>{bet.race.name}</Link>{open ? "" : ", betting closed"}</p>
        {estimate > 0 && <p className="bet-est">Your share if it hits: about {credits(estimate)}</p>}
      </div>

      {open && !editing && (
        <div className="form-actions">
          <button type="button" className="btn ghost small" onClick={() => setEditing(true)}>Change bet</button>
          <button type="button" className="btn danger small" onClick={() => act(() => api.cancelBet(bet.id))}>Cancel bet</button>
        </div>
      )}

      {editing && (
        <form className="bet-edit" onSubmit={(e) => { e.preventDefault(); act(() => api.updateBet(bet.id, { position, amount: Number(amount) })); }}>
          <label>
            Finishes
            <select value={position} onChange={(e) => setPosition(e.target.value)}>
              {POSITIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </label>
          <label>
            Stake
            <input type="number" min="1" max="100000000" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </label>
          <button className="btn small" type="submit">Save changes</button>
          <button className="btn ghost small" type="button" onClick={() => setEditing(false)}>Cancel</button>
        </form>
      )}
      <Problem error={error} />
    </li>
  );
}

export default function MyBets() {
  const { data, loading, error, reload } = useLoad(loadBetsAndBoards, []);

  if (loading && !data) return <Loading label="Fetching your bet slips" />;
  if (error) return <Problem error={error} onRetry={reload} />;

  const total = data.bets.reduce((sum, b) => sum + b.amount, 0);

  return (
    <section className="my-bets">
      <h1 className="page-title">My bets</h1>
      <p className="lede">Only you can see this page's numbers. Everyone else only sees the totals on each race board.</p>
      {data.bets.length === 0 ? (
        <p className="empty">No bets yet. <Link to="/">Pick a race</Link> and back a pilot.</p>
      ) : (
        <>
          <p className="bets-total">{plural(data.bets.length, "bet")}, {credits(total)} on the line.</p>
          <ul className="bet-list">
            {data.bets.map((bet) => <BetRow key={bet.id} bet={bet} board={data.boards[bet.race_id]} onChange={reload} />)}
          </ul>
        </>
      )}
    </section>
  );
}

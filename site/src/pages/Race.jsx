import { useParams, Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { useLoad } from "../lib/useLoad.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { credits, shortCredits, raceDate, positionLabel, plural, POSITIONS } from "../lib/format.js";
import Loading from "../components/Loading.jsx";
import Problem from "../components/Problem.jsx";
import BetSlip from "../components/BetSlip.jsx";

export default function Race() {
  const { id } = useParams();
  const raceLoad = useLoad(() => api.race(id), [id]);
  const boardLoad = useLoad(() => api.board(id), [id]);
  const { user } = useAuth();

  if (raceLoad.loading && !raceLoad.data) return <Loading label="Rolling the pods onto the grid" />;
  if (raceLoad.error) return <Problem error={raceLoad.error} onRetry={raceLoad.reload} />;

  const race = raceLoad.data;
  const board = boardLoad.data;
  const pilot = (racerId) => race.lineup.find((r) => r.id === racerId);
  const topTotal = Math.max(1, ...(board?.racers ?? []).map((r) => r.total_credits));
  const open = race.status === "upcoming";

  return (
    <article className="race">
      <header className="race-head">
        <p className="race-where">{race.track.name}, {race.track.planet}</p>
        <h1>{race.name}</h1>
        <p className="race-when">{raceDate(race.starts_at)}, {race.track.laps} laps of {race.track.length_km} km</p>
        <p className="race-desc">{race.track.description}</p>
        <p className="race-hazards"><strong>Hazards:</strong> {race.track.hazards}</p>
      </header>

      <div className="race-panels">
        <section className="panel board" aria-labelledby="board-heading">
          <h2 id="board-heading">Collective bets</h2>
          {boardLoad.error && <Problem error={boardLoad.error} onRetry={boardLoad.reload} />}
          {!board && !boardLoad.error && <Loading label="Counting the credits" />}
          {board && (
            <>
              <dl className="board-stats">
                <div><dt>Total pot</dt><dd>{credits(board.total_pot)}</dd></div>
                <div>
                  <dt>Most backed</dt>
                  <dd>{board.most_backed ? `${board.most_backed.pilot_name}, ${shortCredits(board.most_backed.total_credits)}` : "No bets yet"}</dd>
                </div>
                <div>
                  <dt>Biggest single bet</dt>
                  <dd>{board.biggest_single_bet ? `${shortCredits(board.biggest_single_bet.amount)} on ${board.biggest_single_bet.pilot_name}` : "No bets yet"}</dd>
                </div>
              </dl>
              <p className="board-note">Totals are public. Who bet, and how much each person bet, stays private.</p>
              <ul className="beams">
                {board.racers.map((r) => (
                  <li key={r.racer_id} className="beam-row">
                    <div className="beam-label">
                      <span className="beam-name">{r.pilot_name}</span>
                      <span className="beam-sub">{pilot(r.racer_id)?.species}, {pilot(r.racer_id)?.pod_name}</span>
                    </div>
                    <div className="beam-track" aria-hidden="true">
                      <span className="beam" style={{ width: `${(r.total_credits / topTotal) * 100}%` }} />
                    </div>
                    <span className="beam-total">{r.total_credits ? shortCredits(r.total_credits) : "—"}</span>
                    {r.total_credits > 0 && (
                      <p className="beam-split">
                        {POSITIONS.filter((p) => r.by_position[p.value] > 0)
                          .map((p) => `${shortCredits(r.by_position[p.value])} for ${positionLabel(p.value)}`)
                          .join(", ")}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="panel odds" aria-labelledby="odds-heading">
          <h2 id="odds-heading">Watto's odds</h2>
          <p className="odds-note">Win chances from each pilot's career record: wins out of races flown.</p>
          <ol className="odds-list">
            {race.odds.map((o) => {
              const p = pilot(o.racer_id);
              return (
                <li key={o.racer_id} className={`odds-row ${o.verdict}`}>
                  <div className="odds-top">
                    <span className="odds-name">{p.pilot_name}{!p.is_legend && <em className="tag">player</em>}</span>
                    <span className="odds-pct">{o.win_chance}%</span>
                  </div>
                  <div className="odds-bar" aria-hidden="true"><span style={{ width: `${Math.max(o.win_chance, 1)}%` }} /></div>
                  <p className="odds-record">{plural(p.wins, "win")} in {plural(p.races_run, "race")}</p>
                  <p className="odds-quote">“{o.watto_says}”</p>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <section className="panel slip" aria-labelledby="slip-heading">
        <h2 id="slip-heading">Place a bet</h2>
        {!open && <p>Betting is closed for this race.</p>}
        {open && !user && (
          <p>
            <Link to="/login" state={{ from: `/races/${race.id}` }}>Log in</Link> to place bets. Watching the board is free.
          </p>
        )}
        {open && user && <BetSlip race={race} board={board} onPlaced={boardLoad.reload} />}
      </section>
    </article>
  );
}

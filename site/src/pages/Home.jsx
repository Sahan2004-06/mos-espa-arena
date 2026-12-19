import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { useLoad } from "../lib/useLoad.js";
import { raceDate } from "../lib/format.js";
import Loading from "../components/Loading.jsx";
import Problem from "../components/Problem.jsx";

function daysUntil(iso) {
  return Math.max(0, Math.ceil((new Date(iso) - Date.now()) / 86_400_000));
}

export default function Home() {
  const { data: races, loading, error, reload } = useLoad(() => api.races(), []);

  if (loading) return <Loading label="Scanning the race schedule" />;
  if (error) return <Problem error={error} onRetry={reload} />;
  if (races.length === 0) return <p className="empty">No races are scheduled. Run seed.sql in Supabase to add some.</p>;

  const [featured, ...rest] = races;

  return (
    <>
      <section className="hero">
        <p className="hero-where">{featured.track.name}, {featured.track.planet}</p>
        <h1 className="hero-title">{featured.name}</h1>
        <div className="hero-meta">
          <p><strong>{daysUntil(featured.starts_at)}</strong> days to the start</p>
          <p><strong>{featured.lineup_size}</strong> pods on the grid</p>
        </div>
        <Link className="btn big" to={`/races/${featured.id}`}>See the board and bet</Link>
      </section>

      <section className="schedule" aria-labelledby="schedule-heading">
        <h2 id="schedule-heading">Also on the circuit</h2>
        <ol className="lanes">
          {rest.map((race) => (
            <li key={race.id}>
              <Link to={`/races/${race.id}`} className="lane">
                <span className="lane-name">{race.name}</span>
                <span className="lane-track">{race.track.name}, {race.track.planet}</span>
                <span className="lane-date">{raceDate(race.starts_at)}</span>
                <span className="lane-grid">{race.lineup_size} pods</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

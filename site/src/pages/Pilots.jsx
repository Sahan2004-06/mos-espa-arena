import { api } from "../lib/api.js";
import { useLoad } from "../lib/useLoad.js";
import Loading from "../components/Loading.jsx";
import Problem from "../components/Problem.jsx";

export default function Pilots() {
  const { data: pilots, loading, error, reload } = useLoad(() => api.racers(), []);

  if (loading) return <Loading label="Reading the pilot registry" />;
  if (error) return <Problem error={error} onRetry={reload} />;

  return (
    <section>
      <h1 className="page-title">Pilots</h1>
      <p className="lede">Legends of the circuit, plus every pilot players have registered.</p>
      <div className="table-wrap">
        <table className="registry">
          <thead>
            <tr><th scope="col">Pilot</th><th scope="col">Species</th><th scope="col">Pod</th><th scope="col">Engine</th><th scope="col">Wins</th><th scope="col">Races</th></tr>
          </thead>
          <tbody>
            {pilots.map((p) => (
              <tr key={p.id}>
                <th scope="row">{p.pilot_name}{!p.is_legend && <em className="tag">player</em>}</th>
                <td>{p.species}</td>
                <td>{p.pod_name}</td>
                <td>{p.engine}</td>
                <td className="num">{p.wins}</td>
                <td className="num">{p.races_run}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

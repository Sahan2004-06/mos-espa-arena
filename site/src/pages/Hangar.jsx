// My hangar: register pilots, edit them, enter them in races, withdraw or retire them.
import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api.js";
import { useLoad } from "../lib/useLoad.js";
import { plural } from "../lib/format.js";
import Loading from "../components/Loading.jsx";
import Problem from "../components/Problem.jsx";

const EMPTY = { pilot_name: "", species: "", pod_name: "", engine: "" };
const FIELDS = [
  { name: "pilot_name", label: "Pilot name", max: 60, hint: "Anakin Skywalker" },
  { name: "species", label: "Species", max: 40, hint: "Human" },
  { name: "pod_name", label: "Pod", max: 60, hint: "Radon-Ulzer 620C" },
  { name: "engine", label: "Engine maker", max: 60, hint: "Radon-Ulzer" },
];

function PilotForm({ initial = EMPTY, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSubmit(form);
      if (initial === EMPTY) setForm(EMPTY);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="pilot-form" onSubmit={handleSubmit}>
      {FIELDS.map((f) => (
        <label key={f.name}>
          {f.label}
          <input value={form[f.name]} maxLength={f.max} placeholder={f.hint} required
            onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
        </label>
      ))}
      <div className="form-actions">
        <button className="btn" type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        {onCancel && <button className="btn ghost" type="button" onClick={onCancel}>Cancel</button>}
      </div>
      <Problem error={error} />
    </form>
  );
}

function PilotCard({ pilot, openRaces, onChange }) {
  const [editing, setEditing] = useState(false);
  const [raceId, setRaceId] = useState("");
  const [error, setError] = useState(null);

  const notEntered = openRaces.filter((race) => !pilot.races.some((r) => r.id === race.id));

  async function act(fn) {
    setError(null);
    try {
      await fn();
      await onChange();
    } catch (err) {
      setError(err);
    }
  }

  if (editing) {
    const { pilot_name, species, pod_name, engine } = pilot;
    return (
      <li className="pilot-card">
        <PilotForm initial={{ pilot_name, species, pod_name, engine }} submitLabel="Save changes"
          onCancel={() => setEditing(false)}
          onSubmit={async (form) => { await api.updatePilot(pilot.id, form); setEditing(false); await onChange(); }} />
      </li>
    );
  }

  return (
    <li className="pilot-card">
      <h3>{pilot.pilot_name}</h3>
      <p className="pilot-spec">{pilot.species} flying the {pilot.pod_name} ({pilot.engine})</p>
      <p className="pilot-record">{plural(pilot.wins, "win")} in {plural(pilot.races_run, "race")}. Watto has never heard of you.</p>

      <h4>Entered in</h4>
      {pilot.races.length === 0 ? <p className="muted">No races yet.</p> : (
        <ul className="entries">
          {pilot.races.map((race) => (
            <li key={race.id}>
              <Link to={`/races/${race.id}`}>{race.name}</Link>
              {race.status === "upcoming" && (
                <button type="button" className="link" onClick={() => act(() => api.withdraw(race.id, pilot.id))}>Withdraw</button>
              )}
            </li>
          ))}
        </ul>
      )}

      {notEntered.length > 0 && (
        <form className="enter-form" onSubmit={(e) => { e.preventDefault(); act(() => api.enterRace(Number(raceId), pilot.id)); }}>
          <label>
            Enter a race
            <select value={raceId} onChange={(e) => setRaceId(e.target.value)} required>
              <option value="">Choose a race</option>
              {notEntered.map((race) => <option key={race.id} value={race.id}>{race.name}</option>)}
            </select>
          </label>
          <button className="btn small" type="submit">Enter race</button>
        </form>
      )}

      <div className="form-actions">
        <button type="button" className="btn ghost small" onClick={() => setEditing(true)}>Edit pilot</button>
        <button type="button" className="btn danger small" onClick={() => act(() => api.retirePilot(pilot.id))}>Retire pilot</button>
      </div>
      <Problem error={error} />
    </li>
  );
}

export default function Hangar() {
  const pilotsLoad = useLoad(() => api.myRacers(), []);
  const racesLoad = useLoad(() => api.races(), []);
  const openRaces = (racesLoad.data ?? []).filter((r) => r.status === "upcoming");

  return (
    <section className="hangar">
      <h1 className="page-title">My hangar</h1>
      <p className="lede">Register your own pilot and put them on the grid. Only you can edit, withdraw or retire them.</p>

      <div className="hangar-grid">
        <div className="panel">
          <h2>Register a pilot</h2>
          <PilotForm submitLabel="Register pilot" onSubmit={async (form) => { await api.registerPilot(form); await pilotsLoad.reload(); }} />
        </div>

        <div>
          <h2>Your pilots</h2>
          {pilotsLoad.loading && !pilotsLoad.data && <Loading label="Opening the hangar doors" />}
          <Problem error={pilotsLoad.error} onRetry={pilotsLoad.reload} />
          {pilotsLoad.data?.length === 0 && <p className="empty">No pilots yet. Register one, then enter them in a race.</p>}
          <ul className="pilot-list">
            {pilotsLoad.data?.map((p) => <PilotCard key={p.id} pilot={p} openRaces={openRaces} onChange={pilotsLoad.reload} />)}
          </ul>
        </div>
      </div>
    </section>
  );
}

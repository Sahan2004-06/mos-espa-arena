// One way to show every error: what happened, the details, and a retry when it helps.
export default function Problem({ error, onRetry }) {
  if (!error) return null;
  return (
    <div className="problem" role="alert">
      <p>{error.message}</p>
      {error.details?.length > 0 && (
        <ul>{error.details.map((d) => <li key={d}>{d}</li>)}</ul>
      )}
      {error.status === 401 && <p>Your session may have expired. Log out and log in again.</p>}
      {onRetry && <button type="button" className="btn ghost small" onClick={onRetry}>Try again</button>}
    </div>
  );
}

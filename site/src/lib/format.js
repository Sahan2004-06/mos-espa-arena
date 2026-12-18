export const POSITIONS = [
  { value: "first", label: "1st" },
  { value: "second", label: "2nd" },
  { value: "third", label: "3rd" },
  { value: "last", label: "Last" },
];

export const positionLabel = (value) => POSITIONS.find((p) => p.value === value)?.label ?? value;

export function credits(amount) {
  return `${Number(amount).toLocaleString("en-US")} credits`;
}

export function shortCredits(amount) {
  const n = Number(amount);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
  return String(n);
}

export function raceDate(iso) {
  return new Date(iso).toLocaleString("en-US", {
    weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

// Winners split the whole pool for that position, in proportion to their stake (a parimutuel pool).
// pool       = all credits riding on that position in this race
// onPick     = credits riding on this pilot for this position
// extraStake = a new stake not yet placed (0 for a bet already on the board)
export function estimatePayout({ pool, onPick, stake, extraStake = 0 }) {
  const totalPool = pool + extraStake;
  const totalOnPick = onPick + extraStake;
  if (!stake || totalOnPick <= 0) return 0;
  return Math.floor((totalPool * stake) / totalOnPick);
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

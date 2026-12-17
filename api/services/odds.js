// services/odds.js: Watto's Odds. Plain math, no AI.
// Each pilot's strength = (wins + 0.1) / (races + 5). The small numbers stop a rookie with
// 0 races from looking like a sure thing. Strengths are then scaled so the field adds up to 100%.

const LINES = {
  favorite: "This one wins a lot. Watto puts his money here. Big money.",
  contender: "Good pilot. Not great. Good. I would put a little on them.",
  longshot: "Ha! You want to bet on this one? Go ahead. More money for Watto.",
  rookie: "Who is this? No races, no wins. Watto does not bet on strangers.",
};

export function wattoOdds(racers) {
  const strength = (r) => (r.wins + 0.1) / (r.races_run + 5);
  const total = racers.reduce((sum, r) => sum + strength(r), 0) || 1;

  return racers
    .map((r) => ({ racer_id: r.id, win_chance: Math.round((strength(r) / total) * 1000) / 10 }))
    .sort((a, b) => b.win_chance - a.win_chance)
    .map((entry, index, list) => {
      const racer = racers.find((r) => r.id === entry.racer_id);
      let verdict = "contender";
      if (racer.races_run === 0) verdict = "rookie";
      else if (index === 0) verdict = "favorite";
      else if (index >= Math.ceil(list.length / 2)) verdict = "longshot";
      return { ...entry, verdict, watto_says: LINES[verdict] };
    });
}

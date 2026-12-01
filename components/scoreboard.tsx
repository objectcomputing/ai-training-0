type ScoreboardProps = {
  round: number; // 1-based; a round past totalRounds is shown as the bonus round
  totalRounds: number;
  score: number;
  best: number | null; // null until the player has finished a game
};

export function Scoreboard({ round, totalRounds, score, best }: ScoreboardProps) {
  const stats = [
    { label: "Round", value: round > totalRounds ? "Bonus" : `${round} of ${totalRounds}` },
    { label: "Score", value: score.toLocaleString("en-US") },
    { label: "Best", value: best === null ? "–" : best.toLocaleString("en-US") },
  ];

  return (
    <dl className="mb-6 grid grid-cols-3 gap-2 text-center short:mb-3">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-xl border-2 border-teal bg-stage px-2 py-2 short:py-1">
          <dt className="text-xs font-semibold tracking-widest text-teal uppercase">{stat.label}</dt>
          <dd className="font-display text-lg text-cream tabular-nums sm:text-2xl short:text-lg">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}

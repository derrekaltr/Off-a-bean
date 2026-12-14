/** Inline SVG hourly-busyness chart for a street (no client JS needed). */

type Profile = {
  week: number[][]; // 7 days x 24 hours, 0-100
  venues: number;
  morning_score: number;
  evening_score: number;
  weekend_ratio: number | null;
};

function avg(days: number[][], idxs: number[]): number[] {
  return Array.from({ length: 24 }, (_, h) =>
    idxs.reduce((s, d) => s + days[d][h], 0) / idxs.length,
  );
}

function path(values: number[], w: number, hgt: number): string {
  const max = Math.max(...values, 1);
  // plot 6am–midnight (hours 6..23)
  const hours = values.slice(6);
  const step = w / (hours.length - 1);
  return hours
    .map((v, i) => {
      const x = (i * step).toFixed(1);
      const y = (hgt - (v / max) * (hgt - 4) - 2).toFixed(1);
      return `${i === 0 ? "M" : "L"}${x},${y}`;
    })
    .join(" ");
}

export function StreetChart({ profile }: { profile: Profile }) {
  const W = 560;
  const H = 110;
  const weekday = avg(profile.week, [0, 1, 2, 3, 4]);
  const weekend = avg(profile.week, [5, 6]);
  const labels = ["6a", "9a", "12p", "3p", "6p", "9p", "12a"];
  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H + 16}`}
        className="mt-2 w-full"
        role="img"
        aria-label="Hourly busyness, weekday vs weekend"
      >
        {/* morning window shade 7-11am (hours 1..5 of the 6a-start axis) */}
        <rect
          x={(W / 17) * 1}
          y={0}
          width={(W / 17) * 4}
          height={H}
          fill="#e9d7bd"
          opacity={0.5}
        />
        <path d={path(weekend, W, H)} fill="none" stroke="#c9b08c" strokeWidth={2.5} strokeDasharray="5 4" />
        <path d={path(weekday, W, H)} fill="none" stroke="#8b5a2b" strokeWidth={3} />
        {labels.map((l, i) => (
          <text
            key={l}
            x={(W / (labels.length - 1)) * i}
            y={H + 13}
            fontSize={11}
            fill="#6f6050"
            textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"}
          >
            {l}
          </text>
        ))}
      </svg>
      <div className="mt-1 flex gap-4 text-[11px] font-bold text-ink-soft">
        <span><span className="text-brand">━</span> weekdays</span>
        <span><span className="text-brand-soft">╌</span> weekends</span>
        <span className="rounded bg-brand-soft/60 px-1.5">7–11a window</span>
        <span>{profile.venues} venues</span>
      </div>
    </div>
  );
}

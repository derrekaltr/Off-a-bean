import { marked } from "marked";

export function StatTile({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-card border border-ink/10 bg-paper p-3 sm:p-4">
      <div className="text-[11px] font-bold tracking-wide text-ink-soft uppercase sm:text-xs">
        {label}
      </div>
      <div className="font-display mt-1 text-xl tabular-nums sm:text-2xl">
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs font-medium text-ink-soft">{sub}</div>}
    </div>
  );
}

const badgeStyles: Record<string, string> = {
  // task status
  todo: "bg-cream text-ink-soft border border-ink/15",
  doing: "bg-amber-soft text-amber",
  done: "bg-mint-soft text-mint",
  blocked: "bg-rust-soft text-rust",
  // vendor stages
  researching: "bg-cream text-ink-soft border border-ink/15",
  contacted: "bg-amber-soft text-amber",
  quoted: "bg-brand-soft text-brand-dark",
  selected: "bg-mint-soft text-mint",
  passed: "bg-rust-soft text-rust",
  // budget status
  estimate: "bg-cream text-ink-soft border border-ink/15",
  committed: "bg-amber-soft text-amber",
  paid: "bg-mint-soft text-mint",
  new: "bg-mint text-white",
  // listing verdicts
  "good deal": "bg-mint-soft text-mint",
  fair: "bg-amber-soft text-amber",
  overpriced: "bg-rust-soft text-rust",
  unpriced: "bg-cream text-ink-soft border border-ink/15",
  // bean lifecycle
  candidate: "bg-cream text-ink-soft border border-ink/15",
  queued: "bg-amber-soft text-amber",
  featured: "bg-mint-soft text-mint",
  archived: "bg-cream text-ink-soft/60 border border-ink/10",
  rejected: "bg-rust-soft text-rust",
};

export function Badge({ value }: { value: string }) {
  const style = badgeStyles[value] ?? badgeStyles.todo;
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide uppercase ${style}`}
    >
      {value.replace("_", " ")}
    </span>
  );
}

export function MD({ text }: { text: string }) {
  const html = marked.parse(text, { async: false }) as string;
  return (
    <div className="md-body" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

/** Small prices that keep cents when they have them: $4.50, $22. */
export function price(n: number | null | undefined): string {
  if (n == null) return "—";
  return "$" + (Number.isInteger(n) ? n : n.toFixed(2));
}

export function money(n: number | null | undefined): string {
  if (n == null) return "—";
  return "$" + Math.round(n).toLocaleString("en-US");
}

/** Compact for stat tiles on small screens: $340K, $1.2M. */
export function moneyCompact(n: number | null | undefined): string {
  if (n == null) return "—";
  if (Math.abs(n) >= 10000) {
    return (
      "$" +
      new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(n)
    );
  }
  return money(n);
}

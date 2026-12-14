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
    <div className="rounded-card border border-ink/10 bg-paper p-4">
      <div className="text-xs font-bold tracking-wide text-ink-soft uppercase">
        {label}
      </div>
      <div className="font-display mt-1 text-2xl">{value}</div>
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

export function money(n: number | null | undefined): string {
  if (n == null) return "—";
  return "$" + Math.round(n).toLocaleString("en-US");
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/", label: "Pulse", exact: true },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/sites", label: "Site Hunt" },
  { href: "/calls", label: "Calls" },
  { href: "/brain", label: "Brain" },
  { href: "/content", label: "Content" },
  { href: "/beans", label: "Beans" },
  { href: "/budget", label: "Budget" },
  { href: "/vendors", label: "Vendors" },
  { href: "/decisions", label: "Decisions" },
];

export function HqTabs() {
  const pathname = usePathname();
  return (
    <nav className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5">
      {tabs.map((t) => {
        const active = t.exact
          ? pathname === t.href
          : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
              active
                ? "bg-ink text-cream"
                : "border border-ink/15 bg-paper text-ink"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

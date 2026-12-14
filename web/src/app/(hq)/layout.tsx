import { logout } from "@/lib/actions";
import { requirePartner } from "@/lib/session";
import { HqTabs } from "./HqTabs";

export default async function HqLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await requirePartner();
  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-5 pb-20">
      <header className="flex items-center justify-between pt-6">
        <div className="flex items-center gap-3">
          <a href="/" className="font-display text-xl">
            ☕ Off a Bean
          </a>
          <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-extrabold tracking-widest text-brand-dark uppercase">
            HQ
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-ink-soft">{user.name}</span>
          <form action={logout}>
            <button
              type="submit"
              className="rounded-full border border-ink/15 px-3 py-1.5 text-xs font-bold text-ink-soft"
            >
              Log out
            </button>
          </form>
        </div>
      </header>
      <HqTabs />
      {children}
    </div>
  );
}

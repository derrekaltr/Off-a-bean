import { requirePartner } from "@/lib/session";

/** Bare layout for printable pages: no HQ header, no tabs. */
export default async function FlyerLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requirePartner();
  return <>{children}</>;
}

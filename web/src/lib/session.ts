import "server-only";
import { getIronSession, type SessionOptions } from "iron-session";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export interface SessionData {
  /** Set after entering the shared partner passcode. */
  authed?: boolean;
  /** Display name typed at login — used for "owner"/"decided by" defaults. */
  name?: string;
}

const sessionOptions: SessionOptions = {
  cookieName: "oab_session",
  password:
    process.env.SESSION_SECRET ??
    "off-a-bean-local-dev-only-secret-change-in-prod-12",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 90, // 90 days
  },
};

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

/** Every HQ page calls this once (in the layout). */
export async function requirePartner(): Promise<{ name: string }> {
  const session = await getSession();
  if (!session.authed) redirect("/login");
  return { name: session.name ?? "Partner" };
}

export function panelPasscode(): string {
  return process.env.PANEL_PASSCODE ?? "espresso";
}

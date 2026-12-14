"use server";

import { redirect } from "next/navigation";
import { getSession, panelPasscode } from "@/lib/session";

export interface AuthFormState {
  error?: string;
}

export async function login(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const passcode = String(formData.get("passcode") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Tell us who you are." };
  if (passcode !== panelPasscode()) return { error: "Wrong passcode." };
  const session = await getSession();
  session.authed = true;
  session.name = name;
  await session.save();
  redirect("/");
}

export async function logout() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}

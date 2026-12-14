import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const session = await getSession();
  if (session.authed) redirect("/");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 pb-24">
      <div className="text-center">
        <div className="text-5xl">☕</div>
        <h1 className="font-display mt-3 text-3xl">Off a Bean HQ</h1>
        <p className="mt-1 text-sm font-medium text-ink-soft">
          Partners only. Enter the passcode from the group chat.
        </p>
      </div>
      <LoginForm />
    </main>
  );
}

"use client";

import { useActionState } from "react";
import { login, type AuthFormState } from "@/lib/actions";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    login,
    {},
  );
  return (
    <form action={formAction} className="mt-8 flex flex-col gap-3">
      <input
        name="name"
        required
        placeholder="Your first name"
        autoComplete="given-name"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3.5 font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        name="passcode"
        type="password"
        required
        placeholder="Passcode"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-4 py-3.5 font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      {state.error && (
        <p className="rounded-2xl bg-rust-soft px-4 py-3 text-sm font-bold text-rust">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink py-3.5 font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Checking…" : "Enter HQ"}
      </button>
    </form>
  );
}

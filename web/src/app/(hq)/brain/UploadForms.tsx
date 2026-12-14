"use client";

import { useRef, useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { createBrainText, registerBrainFile } from "@/lib/brain-actions";
import type { FormState } from "@/lib/hq-actions";

export function BrainUploadForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Pick a file first (or paste text below).");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const blob = await upload(`brain/${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/brain/upload",
        onUploadProgress: ({ percentage }) => setProgress(percentage),
      });
      await registerBrainFile(
        titleRef.current?.value.trim() ?? "",
        descRef.current?.value.trim() ?? "",
        blob.url,
        file.name,
      );
      if (fileRef.current) fileRef.current.value = "";
      if (titleRef.current) titleRef.current.value = "";
      if (descRef.current) descRef.current.value = "";
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      setProgress(0);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-6 flex flex-col gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <div className="text-sm font-bold">
        🧠 Feed the Brain — call recordings, docs, PDFs, sheets, anything
      </div>
      <input
        ref={titleRef}
        placeholder="Title — e.g. “Tue partner call” or “Lease draft from landlord”"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        ref={descRef}
        placeholder="What is this? — e.g. “their first offer, review the TI and exclusivity clauses”"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        ref={fileRef}
        type="file"
        accept="audio/*,video/mp4,.pdf,.doc,.docx,.rtf,.txt,.md,.csv,.xls,.xlsx,.m4a,.mp3,.wav"
        className="w-full rounded-2xl border border-ink/15 bg-cream px-3 py-2.5 text-sm font-medium file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-1.5 file:text-xs file:font-bold file:text-cream"
      />
      {error && <p className="text-sm font-bold text-rust">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="self-end rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-60"
      >
        {busy ? `Uploading… ${Math.round(progress)}%` : "Upload"}
      </button>
    </form>
  );
}

export function PasteKnowledgeForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createBrainText,
    {},
  );
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 text-sm font-bold text-brand"
      >
        …or paste text / research directly
      </button>
    );
  }
  return (
    <form
      action={formAction}
      className="mt-3 flex flex-col gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <input
        name="title"
        required
        placeholder="Title"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        name="description"
        placeholder="What is this?"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <textarea
        name="text"
        required
        rows={6}
        placeholder="Paste the content…"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      {state.error && (
        <p className="text-sm font-bold text-rust">{state.error}</p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="self-end rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Processing…" : "Save & process"}
      </button>
    </form>
  );
}

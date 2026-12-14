"use client";

import { useRef, useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import {
  createPastedTranscript,
  registerRecording,
} from "@/lib/call-actions";
import type { FormState } from "@/lib/hq-actions";

export function UploadAudioForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Pick an audio file first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const blob = await upload(`calls/${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/calls/upload",
        onUploadProgress: ({ percentage }) => setProgress(percentage),
      });
      await registerRecording(
        titleRef.current?.value.trim() ||
          file.name.replace(/\.[a-z0-9]+$/i, ""),
        blob.url,
      );
      if (fileRef.current) fileRef.current.value = "";
      if (titleRef.current) titleRef.current.value = "";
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
      <div className="text-sm font-bold">🎙️ Drop a call recording</div>
      <input
        ref={titleRef}
        placeholder="Call title — e.g. “Mon partner sync”"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        ref={fileRef}
        type="file"
        accept="audio/*,video/mp4,.m4a,.mp3,.wav,.aac,.ogg"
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

export function PasteTranscriptForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createPastedTranscript,
    {},
  );
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 text-sm font-bold text-brand"
      >
        …or paste a transcript instead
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
        placeholder="Call title"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <textarea
        name="transcript"
        required
        rows={6}
        placeholder="Paste the transcript…"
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
        {pending ? "Digesting…" : "Save & digest"}
      </button>
    </form>
  );
}

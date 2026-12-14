"use client";

import { useRef, useState, useActionState } from "react";
import { useRouter } from "next/navigation";
import { upload } from "@vercel/blob/client";
import { createDesignIdea, registerMoodUpload } from "@/lib/design-actions";
import type { FormState } from "@/lib/hq-actions";

/** Upload an inspiration photo. Lands straight in the approved gallery as
 *  the strongest kind of taste signal. */
export function MoodUploadForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError("Pick a photo first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const blob = await upload(`design/${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/design/upload",
        onUploadProgress: ({ percentage }) => setProgress(percentage),
      });
      const res = await registerMoodUpload(
        titleRef.current?.value.trim() ?? "",
        noteRef.current?.value.trim() ?? "",
        blob.url,
      );
      if (res.error) throw new Error(res.error);
      if (fileRef.current) fileRef.current.value = "";
      if (titleRef.current) titleRef.current.value = "";
      if (noteRef.current) noteRef.current.value = "";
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
      className="mt-4 flex flex-col gap-2 rounded-card border border-ink/10 bg-paper p-4"
    >
      <div className="text-sm font-bold">📸 Add your own inspiration</div>
      <p className="text-xs font-medium text-ink-soft">
        Saw something you love? Upload it — your own finds teach the taste
        profile more than any vote.
      </p>
      <input
        ref={titleRef}
        placeholder="What is it? — e.g. “noren curtain at that Austin kissaten”"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        ref={noteRef}
        placeholder="What do you like about it?"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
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

/** Collapsed manual add: paste a link to something you found online.
 *  Lands as a candidate so it still passes through a vote. */
export function NewIdeaForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    createDesignIdea,
    {},
  );
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-3 text-sm font-bold text-brand"
      >
        …or add an idea by link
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
        placeholder="Title — e.g. “Isamu Noguchi Akari 55A pendant”"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <select
        name="category"
        defaultValue="decor"
        className="w-full rounded-2xl border border-ink/15 bg-cream px-3 py-2.5 text-sm font-bold"
      >
        {["lighting", "decor", "furniture", "material", "palette"].map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <input
        name="description"
        placeholder="What is it?"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        name="sourceUrl"
        placeholder="Link (product / project page)"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      <input
        name="imageUrl"
        placeholder="Image URL (optional)"
        className="w-full rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium outline-none placeholder:text-ink-soft/60 focus:border-brand"
      />
      {state.error && <p className="text-sm font-bold text-rust">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="self-end rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add to review"}
      </button>
    </form>
  );
}

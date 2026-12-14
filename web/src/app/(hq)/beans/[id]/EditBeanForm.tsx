"use client";

import { useActionState } from "react";
import type { Bean } from "@/db/schema";
import { updateBean } from "@/lib/bean-actions";
import type { FormState } from "@/lib/hq-actions";

const input =
  "rounded-2xl border border-ink/15 bg-paper px-3 py-2.5 text-sm font-medium " +
  "outline-none placeholder:text-ink-soft/60 focus:border-brand";

function Field({
  label,
  children,
  wide,
}: {
  label: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`flex flex-col gap-1 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-[11px] font-extrabold tracking-wide text-ink-soft uppercase">
        {label}
      </span>
      {children}
    </label>
  );
}

export function EditBeanForm({ bean }: { bean: Bean }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    updateBean.bind(null, bean.id),
    {},
  );
  return (
    <form
      action={formAction}
      className="mt-5 grid grid-cols-1 gap-3 rounded-card border border-ink/10 bg-paper p-4 sm:grid-cols-2"
    >
      <Field label="Bean / lot name">
        <input name="name" required defaultValue={bean.name} className={input} />
      </Field>
      <Field label="Roaster">
        <input name="roaster" defaultValue={bean.roaster ?? ""} className={input} />
      </Field>
      <Field label="Country">
        <input name="originCountry" defaultValue={bean.originCountry ?? ""} className={input} />
      </Field>
      <Field label="Region">
        <input name="originRegion" defaultValue={bean.originRegion ?? ""} className={input} />
      </Field>
      <Field label="Farm / producer">
        <input name="farm" defaultValue={bean.farm ?? ""} className={input} />
      </Field>
      <Field label="Variety">
        <input name="variety" defaultValue={bean.variety ?? ""} className={input} />
      </Field>
      <Field label="Process">
        <input name="process" defaultValue={bean.process ?? ""} className={input} />
      </Field>
      <Field label="Altitude">
        <input name="altitude" defaultValue={bean.altitude ?? ""} className={input} placeholder="1,900–2,100 masl" />
      </Field>
      <Field label="Tasting notes (comma-separated)" wide>
        <input name="tastingNotes" defaultValue={bean.tastingNotes ?? ""} className={input} />
      </Field>
      <Field label="Story (markdown — this is the flyer body)" wide>
        <textarea
          name="story"
          defaultValue={bean.story ?? ""}
          rows={6}
          className={`${input} resize-y leading-relaxed`}
        />
      </Field>
      <Field label="Where customers buy the beans (URL)" wide>
        <input name="sourceUrl" defaultValue={bean.sourceUrl ?? ""} className={input} />
      </Field>
      <Field label="Cup price $">
        <input name="drinkPrice" type="number" step="0.01" min="0" defaultValue={bean.drinkPrice ?? ""} className={input} />
      </Field>
      <Field label="Bag price $">
        <input name="bagPrice" type="number" step="0.01" min="0" defaultValue={bean.bagPrice ?? ""} className={input} />
      </Field>
      <Field label="Bag size">
        <input name="bagSize" defaultValue={bean.bagSize ?? ""} className={input} placeholder="12 oz" />
      </Field>
      <Field label="Our cost per bag $">
        <input name="wholesaleCost" type="number" step="0.01" min="0" defaultValue={bean.wholesaleCost ?? ""} className={input} />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {state.error && (
          <p className="text-sm font-bold text-rust">{state.error}</p>
        )}
      </div>
    </form>
  );
}

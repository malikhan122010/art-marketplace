"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, FormMessage } from "@/components/account/FormBits";
import { TextArea } from "@/components/dashboard/ApplicationForm";
import { CityPicker } from "@/components/dashboard/CityPicker";
import { PhotoPicker } from "@/components/custom/PhotoPicker";
import { SizePicker } from "@/components/custom/SizePicker";
import { Button } from "@/components/ui/Button";
import { createCustomRequest, type CustomResult } from "@/lib/actions/custom";

/*
  THE BRIEF (Stage 11c). What the buyer would like, how big (SizePicker, D73), a budget
  range, a date if there is one, and up to 3 reference photos. The artist
  replies with a quote.
*/
export function CustomBriefForm({
  artist,
  city,
  minDate,
}: {
  artist: { slug: string; name: string };
  city: string;
  /** earliest "needed by" date (YYYY-MM-DD), worked out on the server */
  minDate: string;
}) {
  const router = useRouter();
  const [f, setF] = useState({ title: "", brief: "", size_text: "", budget_min: "", budget_max: "", wanted_by: "", ship_city: city });
  const [refs, setRefs] = useState<{ path: string; preview: string }[]>([]);
  const [result, setResult] = useState<CustomResult>({});
  const [pending, start] = useTransition();
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const err = result.errors ?? {};
  const setSize = useCallback((v: string) => setF((x) => ({ ...x, size_text: v })), []);

  function send(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await createCustomRequest({ ...f, artist_slug: artist.slug, ref_paths: refs.map((x) => x.path) });
      setResult(r);
      if (r.ok && r.id) router.push(`/account/requests/${r.id}`);
    });
  }


  return (
    <form onSubmit={send} noValidate className="grid gap-6 rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
      <Field label="What would you like?" value={f.title} onChange={(e) => set("title")(e.target.value)} error={err.title} hint="e.g. A truck-art tea tray for my mother" maxLength={80} />
      <TextArea
        label="Describe your idea"
        value={f.brief}
        onChange={set("brief")}
        error={err.brief}
        hint="Colours, mood, names or words to include, where it will hang or be used…"
        rows={6}
        max={2000}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <SizePicker onChange={setSize} error={err.size_text} />
        <Field label="Needed by (optional)" type="date" min={minDate} value={f.wanted_by} onChange={(e) => set("wanted_by")(e.target.value)} error={err.wanted_by} />
        <Field label="Budget from (Rs, optional)" inputMode="numeric" value={f.budget_min} onChange={(e) => set("budget_min")(e.target.value.replace(/[^\d]/g, ""))} error={err.budget_min} maxLength={8} />
        <Field label="Budget up to (Rs, optional)" inputMode="numeric" value={f.budget_max} onChange={(e) => set("budget_max")(e.target.value.replace(/[^\d]/g, ""))} error={err.budget_max} maxLength={8} />
        <div className="sm:col-span-2">
          <CityPicker label="Delivery city" value={f.ship_city} onChange={set("ship_city")} error={err.ship_city} />
        </div>
      </div>
      <div>
        <p className="text-sm font-semibold">Reference photos (optional, up to 3)</p>
        <p className="mt-1 text-sm text-ink/60">Private: only you, {artist.name} and our team can see them.</p>
        <div className="mt-3">
          <PhotoPicker max={3} value={refs} onChange={setRefs} onError={(m) => setResult({ message: m })} label="Add photos" />
        </div>
      </div>
      {result.message && !result.ok && <FormMessage>{result.message}</FormMessage>}
      <div>
        <Button type="submit" size="lg" variant="accent" disabled={pending}>
          {pending ? "Sending…" : `Send to ${artist.name}`}
        </Button>
        <p className="mt-3 text-sm text-ink/60">
          Nothing is charged now. {artist.name.split(" ")[0]} replies with a price, a deposit (30–50%) and a date. You only pay
          if you accept.
        </p>
      </div>
    </form>
  );
}

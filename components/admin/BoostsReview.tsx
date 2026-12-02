"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { decideBoost, updateBoostSettings } from "@/lib/actions/boost";
import { formatPKR } from "@/lib/money";

/*
  ADMIN · BOOSTS (D75). Check the Easypaisa account for the transaction ID,
  then approve (the piece is promoted at once) or reject with a reason the
  artist will see. Plus the price and length of a boost.
*/

export interface AdminBoostRow {
  id: string;
  title: string;
  slug: string;
  image: { src: string; width: number; height: number; alt: string } | null;
  artist: string;
  price: number;
  days: number;
  reference: string;
  sentLabel: string;
}

export function BoostsReview({ rows }: { rows: AdminBoostRow[] }) {
  if (!rows.length) {
    return <p className="rounded-[0.75rem] bg-paper p-6 text-ink/65 ring-1 ring-ink/8">No boosts waiting. New requests appear here.</p>;
  }
  return (
    <div className="grid gap-3">
      {rows.map((r) => (
        <BoostRow key={r.id} r={r} />
      ))}
    </div>
  );
}

function BoostRow({ r }: { r: AdminBoostRow }) {
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();
  const act = (decision: "approve" | "reject") =>
    start(async () => {
      const res = await decideBoost({ boostId: r.id, decision, note });
      if (!res.ok) setMessage(res.message);
    });

  return (
    <div className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8">
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid size-16 shrink-0 place-items-center rounded-md bg-mat-ivory p-1.5">
          {r.image && <Image src={r.image.src} alt="" width={r.image.width} height={r.image.height} sizes="64px" className="max-h-full w-auto object-contain" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight">
            <a href={`/artwork/${r.slug}`} target="_blank" rel="noreferrer" className="hover:underline">
              {r.title}
            </a>
          </p>
          <p className="text-sm text-ink/65">
            {r.artist} · sent {r.sentLabel}
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="font-display text-xl tabular-nums">{formatPKR(r.price)}</p>
          <p className="text-ink/65">{r.days} days</p>
        </div>
      </div>
      <p className="mt-4 text-sm">
        Easypaisa transaction ID: <strong className="font-mono text-base tracking-wide">{r.reference}</strong>
      </p>
      <label className="mt-3 block">
        <span className="text-sm font-semibold">Note to the artist (needed to reject)</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value.slice(0, 300))}
          placeholder="e.g. We couldn't find this payment. Please check the ID."
          className="mt-2 h-11 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-4 text-[0.9375rem] outline-none focus:border-ink/70"
        />
      </label>
      {message && (
        <div className="mt-3">
          <FormMessage>{message}</FormMessage>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="accent" disabled={pending} onClick={() => act("approve")}>
          Payment found, approve
        </Button>
        <Button variant="outline" disabled={pending || !note.trim()} onClick={() => act("reject")}>
          Reject
        </Button>
      </div>
    </div>
  );
}

export function BoostSettingsForm({ price, days }: { price: number; days: number }) {
  const [p, setP] = useState(String(price));
  const [d, setD] = useState(String(days));
  const [result, setResult] = useState<{ ok?: boolean; message?: string }>({});
  const [pending, start] = useTransition();
  const field = "mt-2 h-12 w-40 rounded-[0.5rem] border border-ink/20 bg-transparent px-4 font-display text-xl tabular-nums outline-none focus:border-ink/70";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setResult(await updateBoostSettings({ price: p, days: d })));
      }}
      className="max-w-xl rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8"
    >
      <h2 className="font-display text-2xl">Boosts</h2>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/65">
        What an artist pays (on Easypaisa) to show a piece first in its category and on Explore, tagged &ldquo;Promoted&rdquo;.
      </p>
      <div className="mt-6 flex flex-wrap gap-6">
        <label className="block">
          <span className="text-sm font-semibold">Price (Rs)</span>
          <input inputMode="numeric" value={p} onChange={(e) => setP(e.target.value.replace(/[^\d]/g, "").slice(0, 6))} className={field} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">Length (days)</span>
          <input inputMode="numeric" value={d} onChange={(e) => setD(e.target.value.replace(/[^\d]/g, "").slice(0, 2))} className={field} />
        </label>
      </div>
      {result.message && (
        <div className="mt-4">
          <FormMessage ok={result.ok}>{result.message}</FormMessage>
        </div>
      )}
      <div className="mt-6">
        <Button type="submit" disabled={pending || (Number(p) === price && Number(d) === days)}>
          {pending ? "Saving…" : "Save boost settings"}
        </Button>
      </div>
    </form>
  );
}

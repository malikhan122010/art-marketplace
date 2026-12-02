"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { PromotedTag } from "@/components/artwork/PromotedTag";
import { Button } from "@/components/ui/Button";
import { requestBoost } from "@/lib/actions/boost";
import { formatPKR } from "@/lib/money";
import { cn } from "@/lib/cn";

/*
  BOOST A PIECE (D75), artist side. Each piece on sale gets a "Boost" button:
  send the price to the gallery's Easypaisa, type the transaction ID, and our
  team approves it after checking. While it runs, the piece shows first in
  its category and on Explore with a "Promoted" tag.
*/

export interface BoostPiece {
  id: string;
  title: string;
  image: { src: string; width: number; height: number; alt: string } | null;
  /** a request is waiting for our team */
  waiting: boolean;
  /** e.g. "9 December" while a boost is running */
  runningUntil: string | null;
  /** the reason, when the latest request was rejected */
  rejectedNote: string | null;
}

export function BoostPanel({
  pieces,
  price,
  days,
  easypaisa,
}: {
  pieces: BoostPiece[];
  price: number;
  days: number;
  easypaisa: { number: string; name: string | null } | null;
}) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="grid gap-3">
      {!easypaisa && (
        <FormMessage>Boosts open soon: our Easypaisa details aren&rsquo;t set up yet.</FormMessage>
      )}
      {pieces.map((p) => (
        <div key={p.id} className="rounded-[0.75rem] bg-paper p-4 ring-1 ring-ink/8 sm:p-5">
          <div className="flex items-center gap-4">
            <div className="grid size-16 shrink-0 place-items-center rounded-md bg-mat-ivory p-1.5">
              {p.image && (
                <Image src={p.image.src} alt="" width={p.image.width} height={p.image.height} sizes="64px" className="max-h-full w-auto object-contain" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg leading-tight">{p.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink/65">
                {p.runningUntil && (
                  <>
                    <PromotedTag />
                    <span>until {p.runningUntil}</span>
                  </>
                )}
                {p.waiting && <span className="rounded-full bg-indigo/15 px-2 py-0.5 text-xs font-semibold text-ink">Payment being checked</span>}
                {!p.runningUntil && !p.waiting && !p.rejectedNote && <span>Not promoted</span>}
                {p.rejectedNote && !p.waiting && <span className="text-madder">Not approved: {p.rejectedNote}</span>}
              </div>
            </div>
            {!p.waiting && (
              <Button
                variant={open === p.id ? "outline" : "accent"}
                onClick={() => setOpen(open === p.id ? null : p.id)}
                disabled={!easypaisa}
                aria-expanded={open === p.id}
              >
                {open === p.id ? "Close" : p.runningUntil ? `Add ${days} days` : "Boost"}
              </Button>
            )}
          </div>
          {open === p.id && easypaisa && (
            <BoostForm piece={p} price={price} days={days} easypaisa={easypaisa} onDone={() => setOpen(null)} />
          )}
        </div>
      ))}
    </div>
  );
}

function BoostForm({
  piece,
  price,
  days,
  easypaisa,
  onDone,
}: {
  piece: BoostPiece;
  price: number;
  days: number;
  easypaisa: { number: string; name: string | null };
  onDone: () => void;
}) {
  const [reference, setReference] = useState("");
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await requestBoost({ artworkId: piece.id, reference });
          if (r.ok) onDone();
          else setMessage(r.message);
        });
      }}
      className="mt-4 grid gap-4 border-t border-ink/10 pt-4"
    >
      <ol className="grid gap-3 text-[0.9375rem]">
        <li className="flex gap-3">
          <Step n={1} />
          <span>
            Send <strong>{formatPKR(price)}</strong> on Easypaisa to <strong className="tabular-nums">{easypaisa.number}</strong>
            {easypaisa.name ? ` (${easypaisa.name})` : ""}.
          </span>
        </li>
        <li className="flex gap-3">
          <Step n={2} />
          <span>Type the transaction ID from your Easypaisa receipt below.</span>
        </li>
        <li className="flex gap-3">
          <Step n={3} />
          <span>
            Once our team finds the payment, &ldquo;{piece.title}&rdquo; shows first in its category and on Explore for{" "}
            {days} days{piece.runningUntil ? " more" : ""}, with a &ldquo;Promoted&rdquo; tag.
          </span>
        </li>
      </ol>
      <label className="block max-w-sm">
        <span className="text-sm font-semibold">Easypaisa transaction ID</span>
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value.slice(0, 80))}
          placeholder="e.g. 41235678901"
          className={cn("mt-2 h-12 w-full rounded-[0.5rem] border bg-transparent px-4 text-[0.9375rem] outline-none", "border-ink/20 focus:border-ink/70")}
        />
      </label>
      {message && <FormMessage>{message}</FormMessage>}
      <div>
        <Button type="submit" variant="accent" disabled={pending || reference.trim().length < 4}>
          {pending ? "Sending…" : "I've paid, send for checking"}
        </Button>
      </div>
    </form>
  );
}

function Step({ n }: { n: number }) {
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-paper" aria-hidden>
      {n}
    </span>
  );
}

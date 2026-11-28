"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/account/FormBits";
import { PhotoPicker } from "@/components/custom/PhotoPicker";
import { Button } from "@/components/ui/Button";
import { postCustomMessage } from "@/lib/actions/custom";
import type { CustomUpdate } from "@/lib/data/custom";
import { cn } from "@/lib/cn";

/* The conversation and progress photos on a custom request (Stage 11c). */
export function CustomThread({
  requestId,
  updates,
  me,
  otherName,
  open,
}: {
  requestId: string;
  updates: CustomUpdate[];
  me: "buyer" | "artist";
  otherName: string;
  open: boolean;
}) {
  const [body, setBody] = useState("");
  const [photo, setPhoto] = useState<{ path: string; preview: string }[]>([]);
  const [message, setMessage] = useState<string>();
  const [pending, start] = useTransition();

  function send(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await postCustomMessage(requestId, body, photo[0]?.path ?? "");
      if (r.ok) {
        setBody("");
        setPhoto([]);
        setMessage(undefined);
      } else setMessage(r.message);
    });
  }

  return (
    <section className="rounded-[0.75rem] bg-paper p-5 ring-1 ring-ink/8 sm:p-6" aria-labelledby="thread-h">
      <h2 id="thread-h" className="font-display text-xl">
        Conversation
      </h2>
      <ol className="mt-5 grid gap-4">
        {updates.map((u) => {
          const mine = u.role === me;
          if (u.role === "system") {
            return (
              <li key={u.id} className="text-center text-xs text-ink/50">
                {u.body} · {when(u.at)}
              </li>
            );
          }
          return (
            <li key={u.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-[0.75rem] px-4 py-3", mine ? "bg-ink text-paper" : "bg-ink/[0.05]")}>
                <p className={cn("text-xs font-semibold", mine ? "text-paper/70" : "text-ink/55")}>
                  {mine ? "You" : u.role === "artist" ? otherName : otherName} · {when(u.at)}
                </p>
                {u.body && <p className="mt-1 text-[0.9375rem] leading-relaxed whitespace-pre-line">{u.body}</p>}
                {u.photo && (
                  <a href={u.photo} target="_blank" rel="noreferrer" className="mt-2 block">
                    {/* eslint-disable-next-line @next/next/no-img-element -- short-lived private link */}
                    <img src={u.photo} alt="Photo" className="max-h-72 w-auto rounded-[0.375rem] bg-mat-ivory object-contain p-1.5" />
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {open && (
        <form onSubmit={send} className="mt-6 grid gap-3 border-t border-ink/10 pt-5">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, 1000))}
            rows={2}
            placeholder={`Write to ${otherName}…`}
            aria-label={`Message to ${otherName}`}
            className="w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-4 py-3 text-[0.9375rem] outline-none focus:border-ink/70"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PhotoPicker max={1} value={photo} onChange={setPhoto} onError={setMessage} label="Photo" />
            <Button type="submit" disabled={pending || (!body.trim() && !photo.length)}>
              {pending ? "Sending…" : "Send"}
            </Button>
          </div>
          {message && <FormMessage>{message}</FormMessage>}
        </form>
      )}
    </section>
  );
}

function when(iso: string) {
  return new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Karachi" }).format(
    new Date(iso),
  );
}

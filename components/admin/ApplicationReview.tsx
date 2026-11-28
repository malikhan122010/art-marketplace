"use client";

import {
  useActionState,
  useCallback,
  useRef,
  useState,
  useTransition,
} from "react";
import { Check, ExternalLink, MapPin, Phone, PhoneCall } from "lucide-react";
import {
  decideArtist,
  setPhoneConfirmed,
  type AdminResult,
} from "@/lib/actions/admin";
import type { ReviewItem } from "@/lib/data/admin-review";
import { cn } from "@/lib/cn";
import { REVIEW_REASONS } from "@/lib/review-reasons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

/*
  One artist application, as the admin reviews it (Stage 8d):
  shop details, portfolio (shown whole), ID check, a Call button, the
  "Phone confirmed" tick, and the decision (approve / ask for changes / reject).
*/

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}

function Shot({ src, label }: { src: string | null; label: string }) {
  return (
    <figure>
      <a
        href={src ?? undefined}
        target="_blank"
        rel="noreferrer"
        className="block aspect-[4/3] rounded-[0.5rem] bg-mat-ivory p-2 ring-1 ring-ink/8"
        aria-label={`${label} (opens full size)`}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={label} className="size-full object-contain" />
        ) : (
          <span className="grid size-full place-items-center text-xs text-ink/45">
            Not available
          </span>
        )}
      </a>
      <figcaption className="mt-1.5 text-xs text-ink/60">{label}</figcaption>
    </figure>
  );
}

export function ApplicationReview({
  item,
  worldNames,
}: {
  item: ReviewItem;
  worldNames: Record<string, string>;
}) {
  const [phoneOk, setPhoneOk] = useState(item.phoneConfirmed);
  const [phoneMsg, setPhoneMsg] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const [state, action, pending] = useActionState<AdminResult, FormData>(
    decideArtist,
    {},
  );
  const [note, setNote] = useState("");
  const [reasons, setReasons] = useState<string[]>([]);
  // our own "are you sure?" box for Reject (instead of the browser pop-up)
  const [askReject, setAskReject] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const rejectSubmit = useRef<HTMLButtonElement>(null);
  const closeReject = useCallback(() => setAskReject(false), []);
  const decided = state.ok;

  function togglePhone() {
    const next = !phoneOk;
    startSaving(async () => {
      const r = await setPhoneConfirmed(item.artistId, next);
      if (r.ok) {
        setPhoneOk(next);
        setPhoneMsg(null);
      } else setPhoneMsg(r.message ?? "Couldn't save.");
    });
  }

  return (
    <article className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-2xl">{item.name}</h3>
          <p className="mt-1 text-sm text-ink/60">
            /artists/{item.slug} · {item.discipline} · {item.city} ·{" "}
            {item.yearsPractising} yrs
          </p>
          <p className="mt-1 text-sm text-ink/60">
            Applicant: {item.applicantName ?? "—"} · sent{" "}
            {fmt(item.submittedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {item.artForms.map((f) => (
            <span
              key={f}
              className="rounded-full bg-ink/[0.06] px-3 py-1 text-xs font-semibold"
            >
              {worldNames[f] ?? f}
            </span>
          ))}
        </div>
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="text-eyebrow text-ink/50">Bio</p>
          <p className="mt-2 text-[0.9375rem] leading-relaxed whitespace-pre-line">
            {item.bio}
          </p>
          {item.story && (
            <>
              <p className="text-eyebrow mt-5 text-ink/50">Story</p>
              <p className="mt-2 text-[0.9375rem] leading-relaxed whitespace-pre-line text-ink/80">
                {item.story}
              </p>
            </>
          )}
          {item.links.length > 0 && (
            <ul className="mt-5 grid gap-1.5 text-sm">
              {item.links.map((l) => (
                <li key={l}>
                  <a
                    href={l}
                    target="_blank"
                    rel="noreferrer nofollow"
                    className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4"
                  >
                    {l.replace(/^https:\/\//, "")}{" "}
                    <ExternalLink size={13} aria-hidden />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="text-eyebrow mt-6 text-ink/50">
            Portfolio ({item.portfolio.length})
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {item.portfolio.map((src, i) => (
              <a
                key={src}
                href={src}
                target="_blank"
                rel="noreferrer"
                className="aspect-square rounded-[0.375rem] bg-mat-ivory p-1.5 ring-1 ring-ink/8"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt={`Portfolio photo ${i + 1}`}
                  className="size-full object-contain"
                />
              </a>
            ))}
          </div>
        </div>

        <div className="grid content-start gap-5">
          <div className="rounded-[0.5rem] bg-paper-deep p-4">
            <p className="flex items-center gap-2 font-semibold">
              <Phone size={16} aria-hidden /> {toLocal(item.phone)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <a
                href={`tel:${item.phone}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-paper"
              >
                <PhoneCall size={14} aria-hidden /> Call
              </a>
              <button
                type="button"
                onClick={togglePhone}
                disabled={saving || decided}
                aria-pressed={phoneOk}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-60",
                  phoneOk
                    ? "border-[#3f6b2a] bg-pista/25 text-[#2f5420]"
                    : "border-ink/25 hover:border-ink/60",
                )}
              >
                {phoneOk && <Check size={14} aria-hidden />}
                {phoneOk ? "Phone confirmed" : "Mark phone confirmed"}
              </button>
            </div>
            {phoneMsg && <p className="mt-2 text-sm text-madder">{phoneMsg}</p>}
            <p className="mt-3 flex items-start gap-2 text-sm text-ink/70">
              <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden />{" "}
              {item.streetAddress || "No address given"}
            </p>
          </div>

          <div>
            <p className="text-eyebrow text-ink/50">Identity check</p>
            {item.filesDeleted ? (
              <p className="mt-2 text-sm text-ink/60">
                ID files were deleted after 30 days (D7).
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-3 gap-2">
                <Shot src={item.cnicFront} label="CNIC front" />
                <Shot src={item.cnicBack} label="CNIC back" />
                {item.selfieKind === "video" ? (
                  <figure>
                    {item.selfie ? (
                      <video
                        src={item.selfie}
                        controls
                        playsInline
                        className="aspect-[4/3] w-full rounded-[0.5rem] bg-ink object-contain"
                      />
                    ) : (
                      <span className="grid aspect-[4/3] place-items-center rounded-[0.5rem] bg-mat-ivory text-xs text-ink/45">
                        Not available
                      </span>
                    )}
                    <figcaption className="mt-1.5 text-xs text-ink/60">
                      Selfie video
                    </figcaption>
                  </figure>
                ) : (
                  <Shot src={item.selfie} label="Selfie with CNIC" />
                )}
              </div>
            )}
            <p className="mt-2 text-xs text-ink/50">
              Private links, valid for one hour. Never share them.
            </p>
          </div>
        </div>
      </div>

      <form
        ref={form}
        action={action}
        className="mt-8 border-t border-ink/10 pt-6"
      >
        <input type="hidden" name="artistId" value={item.artistId} />
        {decided ? (
          <p
            role="status"
            className="rounded-[0.5rem] bg-pista/25 px-4 py-3 text-sm font-semibold"
          >
            {state.message}
          </p>
        ) : (
          <>
            <fieldset>
              <legend className="text-sm font-semibold">
                If something needs fixing, tick what&rsquo;s wrong
              </legend>
              <p className="mt-1 text-sm text-ink/55">
                The artist sees these reasons with tips on how to fix them, then
                re-applies.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {REVIEW_REASONS.map((r) => {
                  const on = reasons.includes(r.key);
                  return (
                    <label
                      key={r.key}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 rounded-[0.5rem] border px-3 py-2.5 text-sm transition-colors",
                        on
                          ? "border-saffron bg-saffron/15"
                          : "border-ink/12 hover:border-ink/40",
                      )}
                    >
                      <input
                        type="checkbox"
                        name="reasons"
                        value={r.key}
                        checked={on}
                        onChange={() =>
                          setReasons((rs) =>
                            on ? rs.filter((x) => x !== r.key) : [...rs, r.key],
                          )
                        }
                        className="mt-0.5 size-4 shrink-0 accent-ink"
                      />
                      <span>{r.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <label className="mt-5 block">
              <span className="text-sm font-semibold">Note to the artist</span>
              <span className="ml-2 text-sm text-ink/55">
                (optional; shown to them)
              </span>
              <textarea
                name="note"
                value={note}
                onChange={(e) => setNote(e.target.value.slice(0, 1000))}
                rows={3}
                placeholder="e.g. The second and third photos look like prints. Please add close-ups of the brushwork."
                className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-4 py-3 text-[0.9375rem] outline-none focus:border-ink/70"
              />
            </label>
            {state.message && (
              <p role="alert" className="mt-3 text-sm text-madder">
                {state.message}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="submit"
                name="decision"
                value="approve"
                disabled={pending || reasons.length > 0}
                title={
                  reasons.length > 0
                    ? "Untick the reasons to approve"
                    : undefined
                }
                className="inline-flex h-11 items-center rounded-full bg-[#2f5420] px-6 text-sm font-semibold text-paper transition-opacity disabled:opacity-40"
              >
                Approve
              </button>
              <button
                type="submit"
                name="decision"
                value="changes"
                disabled={
                  pending || (reasons.length === 0 && note.trim().length < 5)
                }
                className="inline-flex h-11 items-center rounded-full bg-saffron px-6 text-sm font-semibold text-ink disabled:opacity-40"
              >
                Send back for changes
                {reasons.length > 0 ? ` (${reasons.length})` : ""}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => setAskReject(true)}
                className="inline-flex h-11 items-center rounded-full border border-madder/50 px-6 text-sm font-semibold text-madder disabled:opacity-40"
              >
                Reject permanently
              </button>
              {/* the real submit for "reject", pressed by the dialog's confirm button */}
              <button
                ref={rejectSubmit}
                type="submit"
                name="decision"
                value="reject"
                hidden
                tabIndex={-1}
                aria-hidden
              />
            </div>
            <p className="mt-3 text-sm text-ink/55">
              {phoneOk
                ? "Phone confirmed ✓"
                : "Phone not confirmed (optional: you can call and tick it above)."}{" "}
              Use &ldquo;Reject permanently&rdquo; only for clear fakes or
              fraud.
            </p>
          </>
        )}
      </form>

      <ConfirmDialog
        open={askReject}
        title={`Reject “${item.name}” permanently?`}
        confirmLabel="Yes, reject permanently"
        cancelLabel="Keep reviewing"
        busy={pending}
        onCancel={closeReject}
        onConfirm={() => {
          setAskReject(false);
          form.current?.requestSubmit(rejectSubmit.current);
        }}
      >
        <p>
          Use this only for clear fakes or fraud.{" "}
          {item.applicantName ?? "The artist"} will see{" "}
          <strong className="font-semibold text-ink">
            &ldquo;Not approved this time&rdquo;
          </strong>{" "}
          and won&rsquo;t be able to apply again with this shop. This
          can&rsquo;t be undone.
        </p>
        <p className="mt-3 text-sm text-ink/55">
          If the problems can be fixed (printed work, unclear CNIC…), choose
          &ldquo;Keep reviewing&rdquo;, tick the reasons and use &ldquo;Send
          back for changes&rdquo; instead.
        </p>
      </ConfirmDialog>
    </article>
  );
}

import { reasonsFor } from "@/lib/review-reasons";

/*
  What our team asked the artist to fix (Stage 8d, D36): each ticked reason
  in plain words with a tip on how to fix it, plus the team's note.
*/
export function ReviewFeedback({
  reasons,
  note,
}: {
  reasons: string[];
  note: string | null;
}) {
  const items = reasonsFor(reasons);
  if (!items.length && !note) return null;
  return (
    <div className="rounded-[0.75rem] bg-saffron/15 p-5 ring-1 ring-saffron/40 sm:p-6">
      <p className="font-semibold">
        Please fix the following, then send your application again:
      </p>
      {items.length > 0 && (
        <ul className="mt-3 grid gap-3">
          {items.map((r) => (
            <li key={r.key} className="flex gap-3">
              <span
                aria-hidden
                className="mt-2 size-1.5 shrink-0 rounded-full bg-ink"
              />
              <span>
                <span className="block font-semibold">{r.label}</span>
                <span className="block text-[0.9375rem] leading-relaxed text-ink/70">
                  {r.fix}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <div className="mt-4 rounded-[0.5rem] bg-paper px-4 py-3">
          <p className="text-eyebrow text-ink/60">Note from our team</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed whitespace-pre-line">
            {note}
          </p>
        </div>
      )}
    </div>
  );
}

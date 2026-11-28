"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { Camera, Star, X } from "lucide-react";
import { FormMessage } from "@/components/account/FormBits";
import { Button } from "@/components/ui/Button";
import { submitReview } from "@/lib/actions/review";
import { isImage, prepareImage, uploadToMyFolder } from "@/lib/upload";
import { cn } from "@/lib/cn";

/*
  WRITE / EDIT A REVIEW (Stage 11b). Stars, a few sentences and an optional
  photo of the piece at home. The photo is shrunk in the browser and
  uploaded to the buyer's own folder before the review is sent.
*/

export interface ExistingReview {
  rating: number;
  text: string;
  photo: string | null;
  status: "visible" | "hidden";
  hiddenReason: string | null;
  reply: string | null;
}

const WORDS = ["", "Disappointing", "Not great", "Good", "Very good", "Wonderful"];

export function ReviewForm({
  orderId,
  artworkId,
  title,
  existing,
}: {
  orderId: string;
  artworkId: string;
  title: string;
  existing: ExistingReview | null;
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(existing?.text ?? "");
  const [photo, setPhoto] = useState<{ path: string; preview: string } | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);

  async function onFile(f: File | undefined) {
    if (!f) return;
    if (!isImage(f)) return setMessage("Please choose a photo (JPG, PNG or WebP).");
    setUploading(true);
    setMessage(undefined);
    try {
      const img = await prepareImage(f, 1600, 0.85);
      const path = await uploadToMyFolder("review-photos", "reviews", img.blob, "jpg");
      setPhoto({ path, preview: img.previewUrl });
      setRemovePhoto(false);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!rating) return setMessage("Please choose 1 to 5 stars.");
    start(async () => {
      const r = await submitReview({ orderId, artworkId, rating, text, photoPath: photo?.path ?? "", removePhoto });
      if (r.ok) {
        setOpen(false);
        setSaved(true);
        setMessage(undefined);
      } else setMessage(r.message);
    });
  }

  const shownPhoto = photo?.preview ?? (removePhoto ? null : existing?.photo ?? null);

  if (!open) {
    return (
      <div className="mt-2">
        {existing && existing.status === "hidden" && (
          <p className="mb-2 rounded-[0.5rem] bg-madder/8 px-3 py-2 text-sm text-madder">
            Your review is hidden: {existing.hiddenReason}. You can edit it.
          </p>
        )}
        {existing && !saved && (
          <p className="text-sm text-ink/60">
            You rated it {"★".repeat(existing.rating)}
            {existing.reply ? " · the artist replied" : ""}
          </p>
        )}
        {saved && <p role="status" className="text-sm text-[#3f6b2a]">Thank you! Your review is on the artwork page.</p>}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4"
        >
          <Star size={14} aria-hidden /> {existing || saved ? "Edit your review" : "Review this piece"}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={send} className="mt-3 grid gap-4 rounded-[0.625rem] bg-ink/[0.03] p-4 sm:p-5">
      <fieldset>
        <legend className="text-sm font-semibold">How do you like “{title}”?</legend>
        <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              aria-pressed={rating === n}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className="grid size-10 place-items-center rounded-full hover:bg-ink/5"
            >
              <Star
                size={26}
                strokeWidth={1.5}
                className={cn((hover || rating) >= n ? "fill-[#e9a23b] text-[#c98a1b]" : "text-ink/25")}
              />
            </button>
          ))}
          <span className="ml-2 text-sm text-ink/60">{WORDS[hover || rating]}</span>
        </div>
      </fieldset>

      <label className="block">
        <span className="text-sm font-semibold">Your review</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 1000))}
          rows={4}
          placeholder="How does it look in person? How was the packing and delivery?"
          className="mt-2 w-full rounded-[0.5rem] border border-ink/20 bg-paper px-4 py-3 text-[0.9375rem] leading-relaxed outline-none focus:border-ink/70"
        />
        <span className="mt-1 block text-right text-xs text-ink/60 tabular-nums">{text.length}/1000</span>
      </label>

      <div>
        <p className="text-sm font-semibold">Photo (optional)</p>
        <div className="mt-2 flex items-center gap-3">
          {shownPhoto ? (
            <span className="relative size-20 rounded-[0.375rem] bg-mat-ivory p-1.5">
              <span className="relative block size-full">
                <Image src={shownPhoto} alt="Your photo" fill sizes="80px" className="object-contain" unoptimized />
              </span>
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => {
                  setPhoto(null);
                  setRemovePhoto(true);
                }}
                className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-paper"
              >
                <X size={13} />
              </button>
            </span>
          ) : null}
          <Button type="button" variant="outline" onClick={() => file.current?.click()} disabled={uploading}>
            <Camera size={16} aria-hidden /> {uploading ? "Uploading…" : shownPhoto ? "Change photo" : "Add a photo"}
          </Button>
          <input
            ref={file}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            className="sr-only"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {message && <FormMessage>{message}</FormMessage>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={pending || uploading}>
          {pending ? "Sending…" : existing ? "Save review" : "Post review"}
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
          Cancel
        </Button>
      </div>
      <p className="text-xs text-ink/60">Shown with your first name and initial, and your city.</p>
    </form>
  );
}

"use client";

import { useState } from "react";
import { Loader2, Scissors } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { uploadToMyFolder } from "@/lib/upload";

/*
  WALL-VIEW CUT-OUT (D76), in the artwork form. For objects (pottery,
  sculpture, crafts, figures) the artist can remove the main photo's
  background with one click, free and on their own device, so the piece
  stands straight on the wall in the "See it on your wall" room. They see
  the result on a coloured wall and choose to use it or not. The original
  photo stays the main photo everywhere else.
*/

export interface CutoutValue {
  path: string;
  src: string;
  width: number;
  height: number;
}

export function CutoutPanel({
  photoSrc,
  photoKey,
  value,
  onChange,
}: {
  /** the main photo (a blob: preview or its storage address) */
  photoSrc: string;
  /** changes when the main photo changes */
  photoKey: string;
  value: CutoutValue | null;
  onChange: (v: CutoutValue | null) => void;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [forKey, setForKey] = useState(photoKey);
  if (forKey !== photoKey) {
    // a different main photo: start fresh
    setForKey(photoKey);
    setError(undefined);
  }

  async function make() {
    setError(undefined);
    setBusy("Getting the cut-out tool ready (first time only)…");
    try {
      const { removeBackground } = await import("@/lib/cutout");
      setBusy("Removing the background…");
      const cut = await removeBackground(photoSrc);
      setBusy("Saving…");
      const path = await uploadToMyFolder("artworks", "art", cut.blob, cut.ext);
      onChange({ path, src: cut.previewUrl, width: cut.width, height: cut.height });
    } catch (e) {
      setError((e as Error).message || "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="rounded-[0.5rem] bg-paper-deep p-4 ring-1 ring-ink/8 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-md">
          <p className="flex items-center gap-2 font-semibold">
            <Scissors size={16} aria-hidden /> Wall view cut-out <span className="font-normal text-ink/60">(optional)</span>
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink/65">
            For objects like pottery, sculpture and crafts: remove the main photo&rsquo;s background so the piece stands
            straight on the wall in the &ldquo;See it on your wall&rdquo; room. Free, and it happens on your device. Works best on
            a plain backdrop.
          </p>
        </div>
        {!value && (
          <Button type="button" variant="outline" onClick={make} disabled={!!busy}>
            {busy ? "Working…" : "Remove background"}
          </Button>
        )}
      </div>

      {busy && (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink/70" role="status">
          <Loader2 size={16} className="animate-spin" aria-hidden /> {busy}
        </p>
      )}
      {error && (
        <p className="mt-3 text-sm text-madder" role="alert">
          {error}
        </p>
      )}

      {value && (
        <div className="mt-4 flex flex-wrap items-end gap-5">
          {/* the cut-out on a wall colour, the way buyers will see it */}
          <div className="grid h-44 w-44 place-items-center rounded-md bg-[#cfd8c6] p-3 shadow-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={value.src}
              alt="Your piece with the background removed"
              className="max-h-full max-w-full object-contain drop-shadow-[0_8px_10px_rgb(30_20_10/0.35)]"
            />
          </div>
          <div className="grid gap-2">
            <p className="text-sm text-ink/70">Happy with it? It will be used in the wall room only.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={make} disabled={!!busy}>
                Try again
              </Button>
              <Button type="button" variant="ghost" onClick={() => onChange(null)} disabled={!!busy}>
                Don&rsquo;t use a cut-out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

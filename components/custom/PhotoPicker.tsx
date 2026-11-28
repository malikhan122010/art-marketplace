"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { isImage, prepareImage, uploadToMyFolder } from "@/lib/upload";

/*
  Small photo picker for custom requests (Stage 11c). Shrinks each photo in
  the browser and uploads it to the person's own private folder; returns the
  stored paths. Only people on the request can open them.
*/
export function PhotoPicker({
  max,
  value,
  onChange,
  onError,
  label = "Add a photo",
  bucket = "custom-files",
  folder = "custom",
}: {
  max: number;
  value: { path: string; preview: string }[];
  onChange: (v: { path: string; preview: string }[]) => void;
  onError: (message: string) => void;
  label?: string;
  bucket?: "custom-files" | "issue-photos";
  folder?: "custom" | "issues";
}) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function add(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const next = [...value];
    try {
      for (const f of Array.from(files).slice(0, max - value.length)) {
        if (!isImage(f)) throw new Error("Please choose photos (JPG, PNG or WebP).");
        const img = await prepareImage(f, 1800, 0.85);
        const path = await uploadToMyFolder(bucket, folder, img.blob, "jpg");
        next.push({ path, preview: img.previewUrl });
      }
    } catch (e) {
      onError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      onChange(next);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {value.map((p) => (
        <span key={p.path} className="relative size-20 rounded-[0.375rem] bg-mat-ivory p-1.5">
          <span className="relative block size-full">
            <Image src={p.preview} alt="" fill sizes="80px" className="object-contain" unoptimized />
          </span>
          <button
            type="button"
            aria-label="Remove photo"
            onClick={() => onChange(value.filter((x) => x.path !== p.path))}
            className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-paper"
          >
            <X size={13} />
          </button>
        </span>
      ))}
      {value.length < max && (
        <Button type="button" variant="outline" onClick={() => input.current?.click()} disabled={busy}>
          <Camera size={16} aria-hidden /> {busy ? "Uploading…" : label}
        </Button>
      )}
      <input
        ref={input}
        type="file"
        multiple={max > 1}
        accept="image/jpeg,image/png,image/webp,image/heic"
        className="sr-only"
        onChange={(e) => {
          add(e.target.files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, RotateCcw, Video, X } from "lucide-react";
import {
  checkVideo,
  isImage,
  prepareImage,
  uploadToMyFolder,
} from "@/lib/upload";
import { cn } from "@/lib/cn";

/*
  Upload pieces for the artist application (Stage 8a):
  - PhotoGrid: several photos (portfolio), uploaded as soon as they're picked.
  - SingleUpload: one photo or one short video (CNIC sides, selfie check).
  Everything is shown whole (object-contain), never cropped.
*/

export interface Uploaded {
  path: string;
  preview: string;
}
type Item = Uploaded & {
  id: string;
  status: "uploading" | "done" | "error";
  error?: string;
};

export function PhotoGrid({
  bucket,
  folder,
  min,
  max,
  initial = [],
  onChange,
  error,
}: {
  bucket: "portfolio" | "artworks";
  folder: string;
  min: number;
  max: number;
  initial?: Uploaded[];
  onChange: (paths: string[]) => void;
  error?: string;
}) {
  const [items, setItems] = useState<Item[]>(() =>
    initial.map((u) => ({ ...u, id: u.path, status: "done" as const })),
  );
  const input = useRef<HTMLInputElement>(null);

  const publish = (next: Item[]) =>
    onChange(next.filter((i) => i.status === "done").map((i) => i.path));

  async function add(files: FileList | null) {
    if (!files) return;
    const room = max - items.length;
    const picked = [...files].slice(0, Math.max(0, room));
    for (const file of picked) {
      const id = crypto.randomUUID();
      if (!isImage(file)) {
        setItems((s) => [
          ...s,
          { id, path: "", preview: "", status: "error", error: "Not a photo" },
        ]);
        continue;
      }
      setItems((s) => [
        ...s,
        { id, path: "", preview: "", status: "uploading" },
      ]);
      try {
        const img = await prepareImage(file, 2400);
        const path = await uploadToMyFolder(bucket, folder, img.blob, "jpg");
        setItems((s) => {
          const next = s.map((i) =>
            i.id === id
              ? { ...i, path, preview: img.previewUrl, status: "done" as const }
              : i,
          );
          publish(next);
          return next;
        });
      } catch (e) {
        setItems((s) =>
          s.map((i) =>
            i.id === id
              ? { ...i, status: "error" as const, error: (e as Error).message }
              : i,
          ),
        );
      }
    }
    if (input.current) input.current.value = "";
  }

  function remove(id: string) {
    setItems((s) => {
      const next = s.filter((i) => i.id !== id);
      publish(next);
      return next;
    });
  }

  const done = items.filter((i) => i.status === "done").length;
  return (
    <div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {items.map((i) => (
          <li
            key={i.id}
            className="relative aspect-square rounded-[0.5rem] bg-mat-ivory p-2 ring-1 ring-ink/8"
          >
            {i.status === "done" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={i.preview}
                alt=""
                className="size-full object-contain"
              />
            )}
            {i.status === "uploading" && (
              <span className="grid size-full place-items-center text-ink/50">
                <Loader2
                  className="animate-spin"
                  size={22}
                  aria-label="Uploading"
                />
              </span>
            )}
            {i.status === "error" && (
              <span className="grid size-full place-items-center p-1 text-center text-xs text-madder">
                {i.error}
              </span>
            )}
            {i.status !== "uploading" && (
              <button
                type="button"
                onClick={() => remove(i.id)}
                aria-label="Remove photo"
                className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-ink text-paper shadow"
              >
                <X size={14} />
              </button>
            )}
          </li>
        ))}
        {items.length < max && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="grid aspect-square w-full place-items-center rounded-[0.5rem] border-2 border-dashed border-ink/20 text-ink/60 transition-colors hover:border-ink/50 hover:text-ink"
            >
              <span className="grid place-items-center gap-1 text-xs font-semibold">
                <ImagePlus size={22} />
                Add photos
              </span>
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => add(e.target.files)}
      />
      <p className={cn("mt-2 text-sm", error ? "text-madder" : "text-ink/55")}>
        {error ??
          `${done} of ${min}–${max} photos added. They're resized automatically.`}
      </p>
    </div>
  );
}

export function SingleUpload({
  label,
  hint,
  accept,
  capture,
  folder,
  initial,
  onChange,
  error,
}: {
  label: string;
  hint?: string;
  accept: "image" | "video";
  /** open the phone camera directly: "user" = front (selfie), "environment" = back */
  capture?: "user" | "environment";
  folder: string;
  initial?: Uploaded;
  onChange: (path: string | null) => void;
  error?: string;
}) {
  const [item, setItem] = useState<Item | null>(
    initial ? { ...initial, id: initial.path, status: "done" } : null,
  );
  const input = useRef<HTMLInputElement>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    const id = crypto.randomUUID();
    setItem({ id, path: "", preview: "", status: "uploading" });
    onChange(null);
    try {
      if (accept === "image") {
        if (!isImage(file)) throw new Error("Please choose a photo.");
        const img = await prepareImage(file, 1800, 0.9);
        const path = await uploadToMyFolder(
          "verification",
          folder,
          img.blob,
          "jpg",
        );
        setItem({ id, path, preview: img.previewUrl, status: "done" });
        onChange(path);
      } else {
        await checkVideo(file);
        const ext = file.type.includes("webm")
          ? "webm"
          : file.type.includes("quicktime")
            ? "mov"
            : "mp4";
        const path = await uploadToMyFolder("verification", folder, file, ext);
        setItem({
          id,
          path,
          preview: URL.createObjectURL(file),
          status: "done",
        });
        onChange(path);
      }
    } catch (e) {
      setItem({
        id,
        path: "",
        preview: "",
        status: "error",
        error: (e as Error).message,
      });
    }
    if (input.current) input.current.value = "";
  }

  const Icon = accept === "video" ? Video : Camera;
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-2 flex items-center gap-4">
        <div className="grid size-28 shrink-0 place-items-center overflow-hidden rounded-[0.5rem] bg-mat-ivory p-1.5 ring-1 ring-ink/8">
          {item?.status === "done" &&
            (accept === "video" ? (
              <video
                src={item.preview}
                className="size-full object-contain"
                muted
                playsInline
                controls={false}
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.preview}
                alt=""
                className="size-full object-contain"
              />
            ))}
          {item?.status === "uploading" && (
            <Loader2
              className="animate-spin text-ink/50"
              size={22}
              aria-label="Uploading"
            />
          )}
          {(!item || item.status === "error") && (
            <Icon className="text-ink/30" size={26} aria-hidden />
          )}
        </div>
        <div className="grid gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={item?.status === "uploading"}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold transition-colors hover:border-ink/60 disabled:opacity-50"
          >
            {item?.status === "done" ? (
              <RotateCcw size={15} />
            ) : (
              <Icon size={16} />
            )}
            {item?.status === "done"
              ? "Replace"
              : accept === "video"
                ? "Record or choose video"
                : "Take or choose photo"}
          </button>
          {item?.status === "done" && (
            <span className="text-sm text-[#3f6b2a]">Uploaded ✓</span>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept={accept === "video" ? "video/*" : "image/*"}
        capture={capture}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => pick(e.target.files?.[0])}
      />
      {item?.status === "error" ? (
        <p className="mt-2 text-sm text-madder">{item.error}</p>
      ) : error ? (
        <p className="mt-2 text-sm text-madder">{error}</p>
      ) : hint ? (
        <p className="mt-2 text-sm text-ink/55">{hint}</p>
      ) : null}
    </div>
  );
}

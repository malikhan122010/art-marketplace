"use client";

import { createClient } from "@/lib/supabase/client";

/*
  Uploading from the browser (Stage 8, D35).
  Photos are shrunk HERE, before upload, so they're fast on mobile data and
  small in storage, while staying sharp. Files go straight into the person's
  own private folder; the database rules refuse anything else.
*/

export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
  previewUrl: string;
}

const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];

export function isImage(file: File) {
  return (
    IMAGE_TYPES.includes(file.type) ||
    /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)
  );
}

/** Shrinks a photo so its longest side is at most `maxSide` pixels (never enlarges). */
export async function prepareImage(
  file: File,
  maxSide = 2400,
  quality = 0.86,
): Promise<PreparedImage> {
  const bitmap = await createImageBitmap(file, {
    imageOrientation: "from-image",
  }).catch(async () => {
    // older browsers: decode through an <img>
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  });
  const w0 = "naturalWidth" in bitmap ? bitmap.naturalWidth : bitmap.width;
  const h0 = "naturalHeight" in bitmap ? bitmap.naturalHeight : bitmap.height;
  if (!w0 || !h0) throw new Error("That file doesn't look like a photo.");
  const scale = Math.min(1, maxSide / Math.max(w0, h0));
  const width = Math.round(w0 * scale);
  const height = Math.round(h0 * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't prepare this photo.");
  ctx.fillStyle = "#ffffff"; // transparent PNGs get a white background
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  if ("close" in bitmap) bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b ? resolve(b) : reject(new Error("Couldn't prepare this photo.")),
      "image/jpeg",
      quality,
    ),
  );
  return { blob, width, height, previewUrl: URL.createObjectURL(blob) };
}

/** Checks a selfie video: a real video file, at most `maxSeconds` long and `maxMB` big. */
export async function checkVideo(
  file: File,
  maxSeconds = 12,
  maxMB = 20,
): Promise<{ seconds: number }> {
  if (!file.type.startsWith("video/"))
    throw new Error("Please choose a video file.");
  if (file.size > maxMB * 1024 * 1024)
    throw new Error(`Please keep the video under ${maxMB} MB.`);
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.src = url;
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () =>
        reject(
          new Error("We couldn't read that video. Please record it again."),
        );
    });
    const seconds = video.duration;
    if (Number.isFinite(seconds) && seconds > maxSeconds) {
      throw new Error(
        `Please keep the video to ${maxSeconds - 2} seconds or less.`,
      );
    }
    return { seconds };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Uploads to `<bucket>/<userId>/<folder>/<random>.<ext>` and returns the path. */
export async function uploadToMyFolder(
  bucket: "portfolio" | "verification" | "avatars" | "artworks" | "review-photos" | "custom-files" | "issue-photos",
  folder: string,
  body: Blob,
  ext: string,
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Please log in again.");
  const path = `${user.id}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, body, {
    contentType: body.type || undefined,
    upsert: false,
    cacheControl: "31536000",
  });
  if (error) {
    throw new Error(
      /size|too large|exceeded/i.test(error.message)
        ? "That file is too big."
        : /mime|type/i.test(error.message)
          ? "That file type isn't allowed."
          : "Upload failed. Please check your connection and try again.",
    );
  }
  return path;
}

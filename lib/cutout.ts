"use client";

/*
  PHOTO CUT-OUT (D76), free and on the artist's own device.
  A small open-source model (U²-Net "u2netp", Apache-2.0, 4.6 MB in
  /public/models) finds the object in a photo; we keep it and make the
  background see-through. It runs in the browser with onnxruntime-web (MIT),
  whose engine file lives in /public/ort. Nothing loads until an artist asks
  for a cut-out, so visitors never download any of it.

  Works best on a plain backdrop (a wall, a sheet, a table). The artist sees
  the result and decides whether to use it.
*/

type Ort = typeof import("onnxruntime-web");
type Session = import("onnxruntime-web").InferenceSession;

const SIZE = 320; // the model looks at a 320 × 320 copy
const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

let loading: Promise<{ ort: Ort; session: Session }> | null = null;

function load() {
  loading ??= (async () => {
    const ort = (await import("onnxruntime-web/wasm")) as unknown as Ort;
    ort.env.wasm.wasmPaths = "/ort/";
    ort.env.wasm.numThreads = 1; // works everywhere (no special page headers needed)
    const session = await ort.InferenceSession.create("/models/u2netp.onnx", { executionProviders: ["wasm"] });
    return { ort, session };
  })().catch((e) => {
    loading = null; // let the artist try again
    throw e;
  });
  return loading;
}

async function bitmapFrom(src: string | Blob): Promise<ImageBitmap> {
  const blob = typeof src === "string" ? await (await fetch(src, { mode: "cors" })).blob() : src;
  return createImageBitmap(blob);
}

export interface Cutout {
  blob: Blob;
  ext: "webp" | "png";
  width: number;
  height: number;
  previewUrl: string;
}

/** Remove the background of a photo. Returns a see-through copy trimmed to the object. */
export async function removeBackground(src: string | Blob, maxSide = 1600): Promise<Cutout> {
  const [{ ort, session }, bmp] = await Promise.all([load(), bitmapFrom(src)]);

  // 1 · the small copy the model reads, normalised the way it was trained
  const small = new OffscreenCanvas(SIZE, SIZE);
  const sctx = small.getContext("2d", { willReadFrequently: true })!;
  sctx.drawImage(bmp, 0, 0, SIZE, SIZE);
  const px = sctx.getImageData(0, 0, SIZE, SIZE).data;
  let peak = 1;
  for (let i = 0; i < px.length; i += 4) peak = Math.max(peak, px[i], px[i + 1], px[i + 2]);
  const input = new Float32Array(3 * SIZE * SIZE);
  for (let p = 0, i = 0; p < SIZE * SIZE; p++, i += 4) {
    for (let c = 0; c < 3; c++) input[c * SIZE * SIZE + p] = (px[i + c] / peak - MEAN[c]) / STD[c];
  }

  // 2 · ask the model which pixels belong to the object
  const feeds = { [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, SIZE, SIZE]) };
  const out = await session.run(feeds);
  const pred = out[session.outputNames[0]].data as Float32Array;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < SIZE * SIZE; i++) {
    lo = Math.min(lo, pred[i]);
    hi = Math.max(hi, pred[i]);
  }
  const range = hi - lo || 1;

  // 3 · turn that into a soft see-through mask
  const mask = new OffscreenCanvas(SIZE, SIZE);
  const mctx = mask.getContext("2d")!;
  const m = mctx.createImageData(SIZE, SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) {
    const a = (pred[i] - lo) / range;
    // firm up the edges a little: faint haze goes, the object stays solid
    m.data[i * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, (a - 0.08) / 0.84)));
  }
  mctx.putImageData(m, 0, 0);

  // 4 · full-size photo with the mask applied
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const W = Math.round(bmp.width * k);
  const H = Math.round(bmp.height * k);
  const full = new OffscreenCanvas(W, H);
  const fctx = full.getContext("2d", { willReadFrequently: true })!;
  fctx.drawImage(bmp, 0, 0, W, H);
  fctx.globalCompositeOperation = "destination-in";
  fctx.imageSmoothingQuality = "high";
  fctx.drawImage(mask, 0, 0, W, H);
  bmp.close();

  // 5 · trim the empty edges, so the cut-out is just the object
  const alpha = fctx.getImageData(0, 0, W, H).data;
  let x0 = W;
  let y0 = H;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (alpha[(y * W + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new Error("We couldn't find the piece in this photo. Try a photo on a plain background.");
  const pad = Math.round(Math.max(W, H) * 0.01);
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(W - 1, x1 + pad);
  y1 = Math.min(H - 1, y1 + pad);
  const cw = x1 - x0 + 1;
  const ch = y1 - y0 + 1;
  if (cw < 50 || ch < 50) throw new Error("The piece came out too small. Try a closer photo on a plain background.");
  const trimmed = new OffscreenCanvas(cw, ch);
  trimmed.getContext("2d")!.drawImage(full, x0, y0, cw, ch, 0, 0, cw, ch);

  // WebP keeps the see-through parts and is small; some browsers can only make PNG
  let blob = await trimmed.convertToBlob({ type: "image/webp", quality: 0.9 });
  let ext: "webp" | "png" = "webp";
  if (blob.type !== "image/webp") {
    blob = await trimmed.convertToBlob({ type: "image/png" });
    ext = "png";
  }
  return { blob, ext, width: cw, height: ch, previewUrl: URL.createObjectURL(blob) };
}

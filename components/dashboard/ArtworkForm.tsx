"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Loader2,
  Star,
  X,
} from "lucide-react";
import { saveArtwork } from "@/lib/actions/artwork";
import { commissionOn, formatRate } from "@/lib/commission";
import { formatPKR } from "@/lib/money";
import { extractPalette } from "@/lib/palette";
import { isImage, prepareImage, uploadToMyFolder } from "@/lib/upload";
import { CRAFTS, DISPATCH_OPTIONS } from "@/lib/validation/artwork";
import type { FormState } from "@/lib/validation/auth";
import { cn } from "@/lib/cn";
import { Field, FormMessage } from "@/components/account/FormBits";
import { TextArea } from "./ApplicationForm";
import { SizeInput } from "./SizeInput";
import { CutoutPanel, type CutoutValue } from "./CutoutPanel";

/*
  ARTWORK FORM (Stage 8c): add or edit a listing.
  Photos upload straight into the artist's own folder (shrunk first, D35);
  the first photo is the main one, shown whole on its mat everywhere.
  "Save draft" keeps it private; "Send for review" puts it in the admin
  queue. On a live piece, price/stock/shipping/COD changes go live straight
  away; bigger changes go back to review (D37).
*/

export interface ArtworkDefaults {
  id: string | null;
  status: string | null;
  title: string;
  category_slug: string;
  craft: string | null;
  kind: "original" | "print" | "handmade";
  medium: string;
  dimensions: string;
  materials: string[];
  year: number | null;
  description: string;
  process: string;
  price_pkr: number | "";
  quantity: number;
  shipping_fee_pkr: number;
  dispatch_days: string;
  framing: string;
  cod_available: boolean;
  custom_orders: boolean;
  mat: "ivory" | "stone" | "charcoal";
  palette: string[];
  images: {
    path: string;
    src: string;
    width: number;
    height: number;
    alt: string;
    cutout?: CutoutValue | null;
  }[];
}

const CRAFT_LABELS: Record<string, string> = {
  woodwork: "Woodwork & carving",
  pottery: "Pottery & ceramics",
  embroidery: "Embroidery & textiles",
  resin: "Resin",
  paper: "Paper & cardboard",
};
const KINDS = [
  { value: "original", label: "Original", hint: "One of a kind, made by hand" },
  {
    value: "print",
    label: "Signed print",
    hint: "A print of your own original",
  },
  {
    value: "handmade",
    label: "Handmade piece",
    hint: "A crafted object, may have a few",
  },
] as const;
const MATS = [
  { value: "ivory", label: "Ivory", cls: "bg-mat-ivory" },
  { value: "stone", label: "Stone", cls: "bg-mat-stone" },
  { value: "charcoal", label: "Charcoal", cls: "bg-mat-charcoal" },
] as const;

function Card({
  n,
  title,
  intro,
  children,
}: {
  n: number;
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
      <p className="text-eyebrow text-ink/60">Part {n} of 4</p>
      <h2 className="mt-2 font-display text-2xl">{title}</h2>
      {intro && (
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/65">
          {intro}
        </p>
      )}
      <div className="mt-6 grid gap-6">{children}</div>
    </section>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[0.5rem] border border-ink/12 px-4 py-3">
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-ink/60">{hint}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-ink/15 transition-colors peer-checked:bg-[#2f5420] peer-focus-visible:ring-2 peer-focus-visible:ring-ink/50 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-paper after:transition-transform after:duration-300 peer-checked:after:translate-x-5"
      />
    </label>
  );
}

type Photo = {
  id: string;
  path: string;
  src: string;
  width: number;
  height: number;
  alt: string;
  status: "done" | "uploading" | "error";
  error?: string;
  /** see-through copy for the wall room (D76) */
  cutout?: CutoutValue | null;
};

export function ArtworkForm({
  defaults,
  worlds,
  rate,
}: {
  defaults: ArtworkDefaults;
  worlds: { slug: string; name: string }[];
  rate: number;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    saveArtwork,
    {},
  );
  const err = state.errors ?? {};
  const [v, setV] = useState({
    title: defaults.title,
    category_slug: defaults.category_slug,
    craft: defaults.craft,
    kind: defaults.kind,
    medium: defaults.medium,
    dimensions: defaults.dimensions,
    materials: defaults.materials.join(", "),
    year: defaults.year ? String(defaults.year) : "",
    description: defaults.description,
    process: defaults.process,
    price_pkr: defaults.price_pkr === "" ? "" : String(defaults.price_pkr),
    quantity: defaults.quantity,
    shipping_fee_pkr: String(defaults.shipping_fee_pkr),
    dispatch_days: defaults.dispatch_days,
    framing: defaults.framing,
    cod_available: defaults.cod_available,
    custom_orders: defaults.custom_orders,
    mat: defaults.mat,
  });
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) =>
    setV((s) => ({ ...s, [k]: value }));

  // ---- photos (first = main)
  const [photos, setPhotos] = useState<Photo[]>(() =>
    defaults.images.map((i) => ({ ...i, id: i.path, status: "done" as const })),
  );
  const [palette, setPalette] = useState<string[]>(defaults.palette);
  const picker = useRef<HTMLInputElement>(null);

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const room = 6 - photos.length;
    for (const file of [...files].slice(0, Math.max(0, room))) {
      const id = crypto.randomUUID();
      if (!isImage(file)) {
        setPhotos((s) => [
          ...s,
          {
            id,
            path: "",
            src: "",
            width: 0,
            height: 0,
            alt: "",
            status: "error",
            error: "Not a photo",
          },
        ]);
        continue;
      }
      setPhotos((s) => [
        ...s,
        {
          id,
          path: "",
          src: "",
          width: 0,
          height: 0,
          alt: "",
          status: "uploading",
        },
      ]);
      try {
        const img = await prepareImage(file, 2400);
        const path = await uploadToMyFolder("artworks", "art", img.blob, "jpg");
        setPhotos((s) =>
          s.map((p) =>
            p.id === id
              ? {
                  ...p,
                  path,
                  src: img.previewUrl,
                  width: img.width,
                  height: img.height,
                  status: "done",
                }
              : p,
          ),
        );
      } catch (e) {
        setPhotos((s) =>
          s.map((p) =>
            p.id === id
              ? { ...p, status: "error", error: (e as Error).message }
              : p,
          ),
        );
      }
    }
    if (picker.current) picker.current.value = "";
  }
  const move = (i: number, d: -1 | 1) =>
    setPhotos((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const n = [...s];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const makeMain = (i: number) =>
    setPhotos((s) => [s[i], ...s.filter((_, k) => k !== i)]);

  // main colours for the page tint, read from the main photo when it changes
  const main = photos.find((p) => p.status === "done");
  useEffect(() => {
    if (!main?.src || !main.src.startsWith("blob:")) return;
    let alive = true;
    extractPalette(main.src)
      .then((c) => alive && c.length && setPalette(c))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [main?.src]);

  const done = photos.filter((p) => p.status === "done");
  const uploading = photos.some((p) => p.status === "uploading");
  const price = Number(v.price_pkr) || 0;
  const isOriginal = v.kind === "original";
  const live = defaults.status === "published";

  const payload = JSON.stringify({
    id: defaults.id,
    title: v.title,
    category_slug: v.category_slug,
    craft: v.category_slug === "crafts" ? v.craft : null,
    kind: v.kind,
    medium: v.medium,
    dimensions: v.dimensions,
    materials: v.materials
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean),
    year: v.year ? Number(v.year) : null,
    description: v.description,
    process: v.process,
    price_pkr: v.price_pkr === "" ? undefined : Number(v.price_pkr),
    quantity: isOriginal ? 1 : v.quantity,
    shipping_fee_pkr: Number(v.shipping_fee_pkr) || 0,
    dispatch_days: v.dispatch_days,
    framing: v.framing,
    cod_available: v.cod_available,
    custom_orders: v.custom_orders,
    mat: v.mat,
    palette,
    images: done.map((p) => ({
      path: p.path,
      width: p.width,
      height: p.height,
      alt: v.title,
      ...(p.cutout
        ? { cutout_path: p.cutout.path, cutout_width: p.cutout.width, cutout_height: p.cutout.height }
        : {}),
    })),
  });

  const matCls = MATS.find((m) => m.value === v.mat)?.cls ?? "bg-mat-ivory";

  return (
    <form action={action} className="grid gap-6" noValidate>
      <input type="hidden" name="payload" value={payload} />

      <Card
        n={1}
        title="Photos"
        intro="Up to 6. The first is the main photo, shown whole on its mat. Add close-ups of the surface, the back or signature, and the piece in a room."
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li
              key={p.id}
              className={cn(
                "relative rounded-[0.5rem] bg-mat-ivory p-2 ring-1",
                i === 0 && p.status === "done"
                  ? "ring-2 ring-saffron"
                  : "ring-ink/8",
              )}
            >
              <div className="grid aspect-square place-items-center">
                {p.status === "done" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.src}
                    alt=""
                    className="max-h-full max-w-full object-contain"
                  />
                )}
                {p.status === "uploading" && (
                  <Loader2
                    className="animate-spin text-ink/60"
                    size={22}
                    aria-label="Uploading"
                  />
                )}
                {p.status === "error" && (
                  <span className="p-1 text-center text-xs text-madder">
                    {p.error}
                  </span>
                )}
              </div>
              {i === 0 && p.status === "done" && (
                <span className="absolute top-2 left-2 rounded-full bg-saffron px-2 py-0.5 text-[0.6875rem] font-bold">
                  Main
                </span>
              )}
              {p.status !== "uploading" && (
                <div className="mt-2 flex items-center justify-between gap-1">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      aria-label="Move left"
                      onClick={() => move(i, -1)}
                      disabled={i === 0}
                      className="grid size-7 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30"
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label="Move right"
                      onClick={() => move(i, 1)}
                      disabled={i === photos.length - 1}
                      className="grid size-7 place-items-center rounded-full hover:bg-ink/10 disabled:opacity-30"
                    >
                      <ArrowRight size={14} />
                    </button>
                    {i > 0 && p.status === "done" && (
                      <button
                        type="button"
                        aria-label="Make main photo"
                        title="Make main photo"
                        onClick={() => makeMain(i)}
                        className="grid size-7 place-items-center rounded-full hover:bg-ink/10"
                      >
                        <Star size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() =>
                      setPhotos((s) => s.filter((x) => x.id !== p.id))
                    }
                    className="grid size-7 place-items-center rounded-full hover:bg-ink/10"
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
            </li>
          ))}
          {photos.length < 6 && (
            <li>
              <button
                type="button"
                onClick={() => picker.current?.click()}
                className="grid aspect-square w-full place-items-center rounded-[0.5rem] border-2 border-dashed border-ink/20 text-ink/60 transition-colors hover:border-ink/50 hover:text-ink"
              >
                <span className="grid place-items-center gap-1 text-sm font-semibold">
                  <ImagePlus size={24} />
                  Add photos
                </span>
              </button>
            </li>
          )}
        </ul>
        <input
          ref={picker}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => addPhotos(e.target.files)}
        />
        {err.images && <p className="text-sm text-madder">{err.images}</p>}
        {main && main.path && v.category_slug !== "paintings" && v.category_slug !== "sketches" && (
          <CutoutPanel
            photoSrc={main.src}
            photoKey={main.path}
            value={main.cutout ?? null}
            onChange={(c) => setPhotos((s) => s.map((x) => (x.id === main.id ? { ...x, cutout: c } : x)))}
          />
        )}
      </Card>

      <Card n={2} title="About the piece">
        <Field
          label="Title"
          value={v.title}
          onChange={(e) => set("title", e.target.value.slice(0, 80))}
          placeholder="e.g. Dawn over Hunza"
          error={err.title}
        />
        <fieldset>
          <legend className="text-sm font-semibold">World</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {worlds.map((w) => (
              <button
                key={w.slug}
                type="button"
                aria-pressed={v.category_slug === w.slug}
                onClick={() => set("category_slug", w.slug)}
                className={cn(
                  "inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold transition-colors",
                  v.category_slug === w.slug
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/20 hover:border-ink/60",
                )}
              >
                {w.name}
              </button>
            ))}
          </div>
          {err.category_slug && (
            <p className="mt-2 text-sm text-madder">{err.category_slug}</p>
          )}
        </fieldset>
        {v.category_slug === "crafts" && (
          <label className="block">
            <span className="text-sm font-semibold">Craft type</span>
            <select
              value={v.craft ?? ""}
              onChange={(e) => set("craft", e.target.value || null)}
              className={cn(
                "mt-2 h-12 w-full rounded-[0.5rem] border bg-transparent px-4 text-[0.9375rem]",
                err.craft ? "border-madder" : "border-ink/20",
              )}
            >
              <option value="">Choose…</option>
              {CRAFTS.map((c) => (
                <option key={c} value={c}>
                  {CRAFT_LABELS[c]}
                </option>
              ))}
            </select>
            {err.craft && (
              <span className="mt-1.5 block text-sm text-madder">
                {err.craft}
              </span>
            )}
          </label>
        )}
        <fieldset>
          <legend className="text-sm font-semibold">
            What kind of piece is it?
          </legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {KINDS.map((k) => (
              <label
                key={k.value}
                className={cn(
                  "cursor-pointer rounded-[0.5rem] border px-4 py-3 transition-colors",
                  v.kind === k.value
                    ? "border-ink bg-ink/[0.04]"
                    : "border-ink/15 hover:border-ink/40",
                )}
              >
                <input
                  type="radio"
                  name="kind-choice"
                  value={k.value}
                  checked={v.kind === k.value}
                  onChange={() => set("kind", k.value)}
                  className="sr-only"
                />
                <span className="block font-semibold">{k.label}</span>
                <span className="block text-sm text-ink/60">{k.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-6 sm:grid-cols-[1fr_10rem]">
          <Field
            label="Medium"
            value={v.medium}
            onChange={(e) => set("medium", e.target.value.slice(0, 80))}
            placeholder="e.g. Oil on canvas"
            error={err.medium}
          />
          <Field
            label="Year made"
            type="number"
            inputMode="numeric"
            value={v.year}
            onChange={(e) => set("year", e.target.value.slice(0, 4))}
            placeholder={String(new Date().getFullYear())}
            error={err.year}
          />
        </div>
        <SizeInput
          value={v.dimensions}
          onChange={(text) => set("dimensions", text.slice(0, 60))}
          withDepth={
            v.category_slug === "sculpture" || v.category_slug === "crafts"
          }
          error={
            err.dimensions ? "Please add the width and height." : undefined
          }
        />
        <Field
          label="Materials (separate with commas)"
          value={v.materials}
          onChange={(e) => set("materials", e.target.value.slice(0, 400))}
          placeholder="e.g. Oil paint, Linen canvas"
        />
        <TextArea
          label="Description"
          value={v.description}
          onChange={(x) => set("description", x)}
          max={2000}
          rows={4}
          error={err.description}
          hint="What it shows, what inspired it. In your own words."
        />
        <TextArea
          label="How it was made (optional)"
          value={v.process}
          onChange={(x) => set("process", x)}
          max={1500}
          rows={3}
          error={err.process}
          hint="Techniques, time taken, finishing."
        />
      </Card>

      <Card
        n={3}
        title="Price and delivery"
        intro="Whole rupees. Shipping is charged on top of the price and goes to you."
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <Field
              label="Price (Rs)"
              type="number"
              inputMode="numeric"
              min={500}
              value={v.price_pkr}
              onChange={(e) =>
                set(
                  "price_pkr",
                  e.target.value.replace(/[^\d]/g, "").slice(0, 7),
                )
              }
              placeholder="e.g. 25000"
              error={err.price_pkr}
            />
            {price >= 500 && (
              <p className="mt-1.5 text-sm text-ink/60">
                You receive{" "}
                <span className="font-semibold text-ink">
                  {formatPKR(price - commissionOn(price, rate))}
                </span>{" "}
                after the {formatRate(rate)} commission.
              </p>
            )}
          </div>
          <Field
            label="How many available"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            value={isOriginal ? "1" : String(v.quantity)}
            disabled={isOriginal}
            onChange={(e) =>
              set(
                "quantity",
                Math.max(0, Math.min(100, Number(e.target.value) || 0)),
              )
            }
            hint={isOriginal ? "An original is one of a kind." : undefined}
          />
          <Field
            label="Shipping fee (Rs)"
            type="number"
            inputMode="numeric"
            min={0}
            value={v.shipping_fee_pkr}
            onChange={(e) =>
              set(
                "shipping_fee_pkr",
                e.target.value.replace(/[^\d]/g, "").slice(0, 5),
              )
            }
            error={err.shipping_fee_pkr}
          />
          <label className="block">
            <span className="text-sm font-semibold">Ready to ship within</span>
            <select
              value={v.dispatch_days}
              onChange={(e) => set("dispatch_days", e.target.value)}
              className="mt-2 h-12 w-full rounded-[0.5rem] border border-ink/20 bg-transparent px-4 text-[0.9375rem]"
            >
              {DISPATCH_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        </div>
        <Field
          label="Framing (optional)"
          value={v.framing}
          onChange={(e) => set("framing", e.target.value.slice(0, 120))}
          placeholder="e.g. Stretched and ready to hang; frame not included"
        />
        <Toggle
          label="Cash on Delivery"
          hint="Let buyers pay the courier when it arrives."
          checked={v.cod_available}
          onChange={(x) => set("cod_available", x)}
        />
        <Toggle
          label="Custom versions"
          hint="Buyers can ask you for a similar piece in their size or colours."
          checked={v.custom_orders}
          onChange={(x) => set("custom_orders", x)}
        />
      </Card>

      <Card
        n={4}
        title="How it's shown"
        intro="Choose the mat (the calm border around the artwork). The artwork is always shown whole, never cropped."
      >
        <div className="grid items-start gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex gap-2">
            {MATS.map((m) => (
              <button
                key={m.value}
                type="button"
                aria-pressed={v.mat === m.value}
                onClick={() => set("mat", m.value)}
                className={cn(
                  "grid w-20 gap-1.5 rounded-[0.5rem] p-1.5 text-xs font-semibold ring-1 transition",
                  v.mat === m.value ? "ring-2 ring-ink" : "ring-ink/15",
                )}
              >
                <span className={cn("block h-10 rounded-[0.25rem]", m.cls)} />
                {m.label}
              </button>
            ))}
          </div>
          <div
            className={cn(
              "grid aspect-[4/3] place-items-center rounded-[0.5rem] p-[7%] shadow-[0_18px_36px_-18px_rgb(30_20_10/0.45)]",
              matCls,
            )}
          >
            {main ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={main.src}
                alt=""
                className="max-h-full max-w-full object-contain shadow-[0_2px_8px_rgb(0_0_0/0.15)]"
              />
            ) : (
              <span
                className={cn(
                  "text-sm",
                  v.mat === "charcoal" ? "text-paper/60" : "text-ink/60",
                )}
              >
                Your main photo appears here
              </span>
            )}
          </div>
        </div>
        {palette.length > 0 && (
          <p className="flex items-center gap-2 text-sm text-ink/60">
            Page colours picked from your photo:
            {palette.map((c) => (
              <span
                key={c}
                className="inline-block size-4 rounded-full ring-1 ring-ink/10"
                style={{ background: c }}
              />
            ))}
          </p>
        )}
      </Card>

      <div className="sticky bottom-4 z-10 rounded-[0.75rem] bg-paper/95 p-4 shadow-[0_20px_40px_-24px_rgb(22_19_15/0.5)] ring-1 ring-ink/10 backdrop-blur-sm">
        <FormMessage ok={state.ok}>{state.message}</FormMessage>
        {live && (
          <p className="text-sm text-ink/60">
            This piece is live. Price, stock, shipping and COD changes show
            straight away; changes to photos, title or details go back to review
            first.
          </p>
        )}
        <div
          className={cn(
            "flex flex-wrap items-center gap-3",
            (state.message || live) && "mt-3",
          )}
        >
          <button
            type="submit"
            name="intent"
            value="submit"
            disabled={pending || uploading}
            className="inline-flex h-12 items-center rounded-full bg-ink px-6 text-sm font-semibold text-paper disabled:opacity-50"
          >
            {pending ? "Saving…" : live ? "Save changes" : "Send for review"}
          </button>
          {!live && defaults.status !== "pending_review" && (
            <button
              type="submit"
              name="intent"
              value="draft"
              disabled={pending || uploading}
              className="inline-flex h-12 items-center rounded-full border border-ink/20 px-6 text-sm font-semibold hover:border-ink/60 disabled:opacity-50"
            >
              Save draft
            </button>
          )}
          {uploading && (
            <span className="text-sm text-ink/60">
              Waiting for photos to finish…
            </span>
          )}
        </div>
      </div>
    </form>
  );
}

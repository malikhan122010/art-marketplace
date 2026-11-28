"use client";

import { useActionState, useRef, useState } from "react";
import { Camera, Check, Loader2, Trash2 } from "lucide-react";
import { updateShop } from "@/lib/actions/shop";
import { prepareImage, uploadToMyFolder, isImage } from "@/lib/upload";
import type { FormState } from "@/lib/validation/auth";
import { cn } from "@/lib/cn";
import {
  Field,
  FormMessage,
  SubmitButton,
} from "@/components/account/FormBits";
import { TextArea } from "./ApplicationForm";
import { CityPicker } from "./CityPicker";

/*
  SHOP PROFILE FORM (Stage 8b). What buyers see on the artist's public page:
  photo, name, practice, city, worlds, bio, story, and custom orders.
  The shop address stays fixed so shared links keep working.
*/

export interface ShopDefaults {
  slug: string;
  name: string;
  city: string;
  discipline: string;
  bio: string;
  story: string;
  years_practising: number;
  art_forms: string[];
  custom_orders: boolean;
  commission_time: string;
  avatar_path: string | null;
  avatar_url: string | null;
}

function Card({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
      <h2 className="font-display text-2xl">{title}</h2>
      {intro && (
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/65">
          {intro}
        </p>
      )}
      <div className="mt-6 grid gap-6">{children}</div>
    </section>
  );
}

export function ShopForm({
  defaults,
  worlds,
}: {
  defaults: ShopDefaults;
  worlds: { slug: string; name: string }[];
}) {
  const [state, action] = useActionState<FormState, FormData>(updateShop, {});
  const err = state.errors ?? {};
  const [v, setV] = useState({
    name: defaults.name,
    city: defaults.city,
    discipline: defaults.discipline,
    bio: defaults.bio,
    story: defaults.story,
    years_practising: defaults.years_practising,
    art_forms: defaults.art_forms,
    custom_orders: defaults.custom_orders,
    commission_time: defaults.commission_time,
  });
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) =>
    setV((s) => ({ ...s, [k]: value }));

  // profile photo
  const [avatar, setAvatar] = useState<{
    path: string | null;
    url: string | null;
  }>({
    path: defaults.avatar_path,
    url: defaults.avatar_url,
  });
  const [photoState, setPhotoState] = useState<"idle" | "uploading" | "error">(
    "idle",
  );
  const [photoError, setPhotoError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    if (!isImage(file)) {
      setPhotoState("error");
      setPhotoError("Please choose a photo.");
      return;
    }
    setPhotoState("uploading");
    setPhotoError(null);
    try {
      const img = await prepareImage(file, 800, 0.88);
      const path = await uploadToMyFolder(
        "avatars",
        "profile",
        img.blob,
        "jpg",
      );
      setAvatar({ path, url: img.previewUrl });
      setPhotoState("idle");
    } catch (e) {
      setPhotoState("error");
      setPhotoError((e as Error).message);
    }
    if (picker.current) picker.current.value = "";
  }

  const payload = JSON.stringify({ ...v, avatar_path: avatar.path });
  const initials = v.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <form action={action} className="grid gap-6" noValidate>
      <input type="hidden" name="payload" value={payload} />

      <Card
        title="Profile photo"
        intro="A friendly photo of you, or of you at work. Shown in a circle on your page."
      >
        <div className="flex flex-wrap items-center gap-6">
          <span className="relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-ink font-display text-4xl text-paper">
            {avatar.url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar.url} alt="" className="size-full object-cover" />
            ) : (
              initials || "?"
            )}
            {photoState === "uploading" && (
              <span className="absolute inset-0 grid place-items-center bg-ink/50">
                <Loader2
                  className="animate-spin text-paper"
                  size={24}
                  aria-label="Uploading"
                />
              </span>
            )}
          </span>
          <div className="grid gap-2">
            <button
              type="button"
              onClick={() => picker.current?.click()}
              disabled={photoState === "uploading"}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/20 px-4 text-sm font-semibold hover:border-ink/60 disabled:opacity-50"
            >
              <Camera size={16} /> {avatar.url ? "Change photo" : "Add a photo"}
            </button>
            {avatar.url && (
              <button
                type="button"
                onClick={() => setAvatar({ path: null, url: null })}
                className="inline-flex h-9 items-center gap-2 text-sm font-semibold text-ink/60 hover:text-ink"
              >
                <Trash2 size={15} /> Remove photo
              </button>
            )}
            {photoError && <p className="text-sm text-madder">{photoError}</p>}
          </div>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => pickPhoto(e.target.files?.[0])}
          />
        </div>
      </Card>

      <Card title="Shop details">
        <Field
          label="Shop or artist name"
          value={v.name}
          onChange={(e) => set("name", e.target.value)}
          maxLength={60}
          error={err.name}
        />
        <p className="-mt-3 text-sm text-ink/55">
          Your shop address stays{" "}
          <span className="font-semibold text-ink">
            /artists/{defaults.slug}
          </span>
          , so links you&rsquo;ve shared keep working.
        </p>
        <Field
          label="Your practice, in a few words"
          value={v.discipline}
          onChange={(e) => set("discipline", e.target.value)}
          maxLength={60}
          placeholder="e.g. Landscape painter, Truck artist, Potter"
          error={err.discipline}
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <CityPicker
            label="City"
            value={v.city}
            onChange={(c) => set("city", c.slice(0, 60))}
            error={err.city}
          />
          <Field
            label="Years practising"
            type="number"
            inputMode="numeric"
            min={0}
            max={80}
            value={String(v.years_practising)}
            onChange={(e) =>
              set(
                "years_practising",
                Math.max(0, Math.min(80, Number(e.target.value) || 0)),
              )
            }
            error={err.years_practising}
          />
        </div>
        <fieldset>
          <legend className="text-sm font-semibold">Worlds you work in</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {worlds.map((w) => {
              const on = v.art_forms.includes(w.slug);
              return (
                <button
                  key={w.slug}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    set(
                      "art_forms",
                      on
                        ? v.art_forms.filter((x) => x !== w.slug)
                        : [...v.art_forms, w.slug],
                    )
                  }
                  className={cn(
                    "inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors",
                    on
                      ? "border-ink bg-ink text-paper"
                      : "border-ink/20 hover:border-ink/60",
                  )}
                >
                  {on && <Check size={14} />} {w.name}
                </button>
              );
            })}
          </div>
          {err.art_forms && (
            <p className="mt-2 text-sm text-madder">{err.art_forms}</p>
          )}
        </fieldset>
      </Card>

      <Card title="About you">
        <TextArea
          label="Short bio"
          value={v.bio}
          onChange={(x) => set("bio", x)}
          max={800}
          rows={4}
          error={err.bio}
          hint="Who you are and what you make, in 2–4 sentences."
        />
        <TextArea
          label="Your story (optional)"
          value={v.story}
          onChange={(x) => set("story", x)}
          max={1500}
          rows={5}
          error={err.story}
          hint="How you learned, what inspires you, your process."
        />
      </Card>

      <Card
        title="Custom orders"
        intro="Let buyers ask you for a portrait, a piece in their size, or a name in truck-art lettering."
      >
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[0.5rem] border border-ink/12 px-4 py-3">
          <span>
            <span className="block font-semibold">Accept custom orders</span>
            <span className="block text-sm text-ink/60">
              Shows &ldquo;Custom orders open&rdquo; on your page.
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={v.custom_orders}
            onChange={(e) => set("custom_orders", e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-7 w-12 shrink-0 rounded-full bg-ink/15 transition-colors peer-checked:bg-[#2f5420] peer-focus-visible:ring-2 peer-focus-visible:ring-ink/50 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-paper after:transition-transform after:duration-300 peer-checked:after:translate-x-5"
          />
        </label>
        {v.custom_orders && (
          <Field
            label="Usual time for a custom piece"
            value={v.commission_time}
            onChange={(e) =>
              set("commission_time", e.target.value.slice(0, 40))
            }
            placeholder="e.g. 2–3 weeks"
            error={err.commission_time}
          />
        )}
      </Card>

      <div className="sticky bottom-4 z-10 rounded-[0.75rem] bg-paper/95 p-4 shadow-[0_20px_40px_-24px_rgb(22_19_15/0.5)] ring-1 ring-ink/10 backdrop-blur-sm">
        <FormMessage ok={state.ok}>{state.message}</FormMessage>
        <div
          className={cn(
            "flex flex-wrap items-center gap-4",
            state.message && "mt-3",
          )}
        >
          <div className="w-full sm:w-56">
            <SubmitButton pendingText="Saving…">Save shop</SubmitButton>
          </div>
          <a
            href={`/artists/${defaults.slug}`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-semibold underline underline-offset-4"
          >
            View my public page ↗
          </a>
        </div>
      </div>
    </form>
  );
}

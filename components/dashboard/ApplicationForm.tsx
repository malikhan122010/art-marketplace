"use client";

import { useActionState, useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { checkShopAddress, submitApplication } from "@/lib/actions/artist";
import { toShopAddress } from "@/lib/validation/artist";
import type { FormState } from "@/lib/validation/auth";
import { cn } from "@/lib/cn";
import {
  Field,
  FormMessage,
  SubmitButton,
} from "@/components/account/FormBits";
import { CityPicker } from "./CityPicker";
import { PhotoGrid, SingleUpload, type Uploaded } from "./Uploaders";

/*
  ARTIST APPLICATION FORM (Stage 8a). Five short sections. Photos upload as
  soon as they're picked (into the applicant's private folder); the final
  button sends everything to the server, which checks it all again.
*/

export interface ApplicationDefaults {
  name: string;
  slug: string;
  city: string;
  discipline: string;
  bio: string;
  story: string;
  years_practising: number;
  art_forms: string[];
  portfolio_links: string[];
  phone: string;
  street_address: string;
  portfolio: Uploaded[];
  cnic_front?: Uploaded;
  cnic_back?: Uploaded;
  selfie?: Uploaded;
  selfie_kind: "photo" | "video";
}

function Section({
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
      <p className="text-eyebrow text-ink/50">Step {n} of 5</p>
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

export function TextArea({
  label,
  value,
  onChange,
  error,
  hint,
  rows = 4,
  max,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  hint?: string;
  rows?: number;
  max: number;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold">{label}</span>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, max))}
        rows={rows}
        aria-invalid={error ? true : undefined}
        className={cn(
          "mt-2 w-full rounded-[0.5rem] border bg-transparent px-4 py-3 text-[0.9375rem] leading-relaxed outline-none transition-colors",
          error ? "border-madder" : "border-ink/20 focus:border-ink/70",
        )}
      />
      <span
        className={cn(
          "mt-1.5 flex justify-between gap-4 text-sm",
          error ? "text-madder" : "text-ink/55",
        )}
      >
        <span>{error ?? hint}</span>
        <span className="shrink-0 tabular-nums text-ink/40">
          {value.length}/{max}
        </span>
      </span>
    </label>
  );
}

export function ApplicationForm({
  defaults,
  worlds,
}: {
  defaults: ApplicationDefaults;
  worlds: { slug: string; name: string }[];
}) {
  const [state, action] = useActionState<FormState, FormData>(
    submitApplication,
    {},
  );
  const err = state.errors ?? {};

  const [v, setV] = useState({
    name: defaults.name,
    slug: defaults.slug,
    city: defaults.city,
    discipline: defaults.discipline,
    bio: defaults.bio,
    story: defaults.story,
    years_practising: defaults.years_practising,
    art_forms: defaults.art_forms,
    links: [...defaults.portfolio_links, "", "", ""].slice(0, 3),
    phone: defaults.phone,
    street_address: defaults.street_address,
    selfie_kind: defaults.selfie_kind,
    consent: false,
  });
  const set = <K extends keyof typeof v>(k: K, value: (typeof v)[K]) =>
    setV((s) => ({ ...s, [k]: value }));
  const [slugTouched, setSlugTouched] = useState(!!defaults.slug);

  const [photos, setPhotos] = useState<string[]>(
    defaults.portfolio.map((p) => p.path),
  );
  const [cnicFront, setCnicFront] = useState<string | null>(
    defaults.cnic_front?.path ?? null,
  );
  const [cnicBack, setCnicBack] = useState<string | null>(
    defaults.cnic_back?.path ?? null,
  );
  const [selfie, setSelfie] = useState<string | null>(
    defaults.selfie?.path ?? null,
  );

  // live "is this shop address free?" check
  const [slugState, setSlugState] = useState<
    "idle" | "checking" | "free" | "taken"
  >("idle");
  useEffect(() => {
    const s = v.slug;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s) || s.length < 3) return;
    const t = window.setTimeout(async () => {
      setSlugState("checking");
      setSlugState((await checkShopAddress(s)) ? "free" : "taken");
    }, 400);
    return () => window.clearTimeout(t);
  }, [v.slug]);

  const payload = JSON.stringify({
    name: v.name,
    slug: v.slug,
    city: v.city,
    discipline: v.discipline,
    bio: v.bio,
    story: v.story,
    years_practising: v.years_practising,
    art_forms: v.art_forms,
    portfolio_photos: photos,
    portfolio_links: v.links.map((l) => l.trim()).filter(Boolean),
    phone: v.phone,
    street_address: v.street_address,
    cnic_front: cnicFront ?? "",
    cnic_back: cnicBack ?? "",
    selfie: selfie ?? "",
    selfie_kind: v.selfie_kind,
    consent: v.consent,
  });

  return (
    <form action={action} className="grid gap-6" noValidate>
      <input type="hidden" name="payload" value={payload} />

      <Section
        n={1}
        title="Your shop"
        intro="How buyers will see you. You can polish all of this later."
      >
        <Field
          label="Shop or artist name"
          value={v.name}
          onChange={(e) => {
            set("name", e.target.value);
            if (!slugTouched) set("slug", toShopAddress(e.target.value));
          }}
          maxLength={60}
          error={err.name}
          placeholder="e.g. Ayesha Rahman Studio"
        />
        <div>
          <Field
            label="Shop address"
            placeholder="e.g. ayesha-rahman-studio"
            value={v.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set(
                "slug",
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9-]/g, "-")
                  .slice(0, 40),
              );
            }}
            error={
              err.slug ??
              (slugState === "taken"
                ? "That address is taken. Please try another."
                : undefined)
            }
            hint={`Your page: /artists/${v.slug || "your-name"}`}
          />
          {slugState === "free" && !err.slug && (
            <p className="mt-1 flex items-center gap-1 text-sm text-[#3f6b2a]">
              <Check size={14} /> Available
            </p>
          )}
          {slugState === "checking" && (
            <p className="mt-1 flex items-center gap-1 text-sm text-ink/55">
              <Loader2 size={14} className="animate-spin" /> Checking…
            </p>
          )}
        </div>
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
        <Field
          label="Your practice, in a few words"
          value={v.discipline}
          onChange={(e) => set("discipline", e.target.value)}
          maxLength={60}
          placeholder="e.g. Landscape painter, Truck artist, Potter"
          error={err.discipline}
        />
      </Section>

      <Section
        n={2}
        title="Your work"
        intro="Show us what you make. Photos are only seen by our review team until you're approved."
      >
        <fieldset>
          <legend className="text-sm font-semibold">
            Which worlds do you work in?
          </legend>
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

        <div>
          <p className="text-sm font-semibold">Photos of your past work</p>
          <p className="mt-1 mb-3 text-sm text-ink/55">
            3 to 8 photos. Good daylight, the whole piece in view.
          </p>
          <PhotoGrid
            bucket="portfolio"
            folder="portfolio"
            min={3}
            max={8}
            initial={defaults.portfolio}
            onChange={setPhotos}
            error={err.portfolio_photos}
          />
        </div>

        <div className="grid gap-3">
          <p className="text-sm font-semibold">
            Links{" "}
            <span className="font-normal text-ink/55">
              (optional: Instagram, Behance, website)
            </span>
          </p>
          {v.links.map((l, i) => (
            <Field
              key={i}
              label={`Link ${i + 1}`}
              className="[&_label]:sr-only"
              type="url"
              inputMode="url"
              placeholder="https://instagram.com/yourname"
              value={l}
              onChange={(e) =>
                set(
                  "links",
                  v.links.map((x, j) => (j === i ? e.target.value : x)),
                )
              }
            />
          ))}
          {err.portfolio_links && (
            <p className="text-sm text-madder">{err.portfolio_links}</p>
          )}
        </div>
      </Section>

      <Section
        n={3}
        title="About you"
        intro="Shown on your artist page once you're approved."
      >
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
      </Section>

      <Section
        n={4}
        title="Contact and identity check"
        intro="Private, only for our review team. It protects buyers and genuine artists from fake sellers."
      >
        <div>
          <Field
            label="Mobile number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0300 1234567"
            value={v.phone}
            onChange={(e) => set("phone", e.target.value)}
            error={err.phone}
            hint="Pakistani mobile only (030x–034x or 0355). We'll give you a quick call to confirm it before approving your shop."
          />
        </div>
        <Field
          label="Studio or pickup address"
          autoComplete="street-address"
          placeholder="e.g. House 12, Street 4, Gulberg III, Lahore"
          value={v.street_address}
          onChange={(e) => set("street_address", e.target.value.slice(0, 200))}
          error={err.street_address}
          hint="Where you work or where couriers can collect parcels. Private: never shown on the site."
        />
        <div className="grid gap-6 sm:grid-cols-2">
          <SingleUpload
            label="CNIC: front"
            accept="image"
            capture="environment"
            folder="cnic"
            initial={defaults.cnic_front}
            onChange={setCnicFront}
            error={
              err.cnic_front ? "Please add the front of your CNIC." : undefined
            }
          />
          <SingleUpload
            label="CNIC: back"
            accept="image"
            capture="environment"
            folder="cnic"
            initial={defaults.cnic_back}
            onChange={setCnicBack}
            error={
              err.cnic_back ? "Please add the back of your CNIC." : undefined
            }
          />
        </div>
        <fieldset>
          <legend className="text-sm font-semibold">Selfie check</legend>
          <p className="mt-1 text-sm text-ink/55">
            So we can see the CNIC is really yours. Choose one:
          </p>
          <div className="mt-3 inline-flex rounded-full border border-ink/15 p-1">
            {(["photo", "video"] as const).map((k) => (
              <button
                key={k}
                type="button"
                aria-pressed={v.selfie_kind === k}
                onClick={() => {
                  if (v.selfie_kind !== k) setSelfie(null);
                  set("selfie_kind", k);
                }}
                className={cn(
                  "h-9 rounded-full px-4 text-sm font-semibold transition-colors",
                  v.selfie_kind === k ? "bg-ink text-paper" : "text-ink/65",
                )}
              >
                {k === "photo"
                  ? "Photo holding your CNIC"
                  : "Short selfie video"}
              </button>
            ))}
          </div>
          <div className="mt-4">
            <SingleUpload
              key={v.selfie_kind}
              label={
                v.selfie_kind === "photo"
                  ? "Selfie holding your CNIC"
                  : "Selfie video (up to 10 seconds)"
              }
              accept={v.selfie_kind === "photo" ? "image" : "video"}
              capture="user"
              folder="selfie"
              initial={
                defaults.selfie_kind === v.selfie_kind
                  ? defaults.selfie
                  : undefined
              }
              onChange={setSelfie}
              error={err.selfie ? "Please add your selfie check." : undefined}
              hint={
                v.selfie_kind === "photo"
                  ? "Hold your CNIC next to your face, both clearly visible."
                  : "Look at the camera, say your name, then show your CNIC."
              }
            />
          </div>
        </fieldset>
        <p className="rounded-[0.5rem] bg-paper-deep px-4 py-3 text-sm leading-relaxed text-ink/70">
          Your CNIC and selfie are stored in a locked area only our review team
          can open. They&rsquo;re never shown on the site, and are deleted 30
          days after we decide on your application.
        </p>
      </Section>

      <Section n={5} title="Send your application">
        <label className="flex items-start gap-3 text-[0.9375rem] leading-relaxed">
          <input
            type="checkbox"
            checked={v.consent}
            onChange={(e) => set("consent", e.target.checked)}
            className="mt-1 size-5 shrink-0 accent-ink"
          />
          <span>
            The work I&rsquo;ll sell is my own original work (or clearly
            labelled prints of it), and I agree to the identity check described
            above and to the{" "}
            <a href="/seller-agreement" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-4">
              seller agreement
            </a>
            .
          </span>
        </label>
        {err.consent && (
          <p className="-mt-3 text-sm text-madder">{err.consent}</p>
        )}
        <FormMessage ok={state.ok}>{state.message}</FormMessage>
        <div className="sm:w-72">
          <SubmitButton pendingText="Sending…">Send application</SubmitButton>
        </div>
        <p className="text-sm text-ink/55">
          We usually reply within a few working days.
        </p>
      </Section>
    </form>
  );
}

"use client";

import { useState, useTransition } from "react";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Field, FormMessage } from "@/components/account/FormBits";
import { TextArea } from "@/components/dashboard/ApplicationForm";
import { CityPicker } from "@/components/dashboard/CityPicker";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { deleteAddress, makeDefaultAddress, saveAddress, type AddressResult } from "@/lib/actions/address";
import type { SavedAddress } from "@/lib/data/addresses";
import { cn } from "@/lib/cn";

/*
  ADDRESS BOOK (Stage 11a). Save up to 10 delivery addresses; the default
  one fills in checkout automatically, and the others can be picked there.
*/

type Draft = { id: string; label: string; name: string; phone: string; city: string; address: string; isDefault: boolean };

const blank = (name: string, phone: string): Draft => ({
  id: "",
  label: "Home",
  name,
  phone,
  city: "",
  address: "",
  isDefault: false,
});

export function AddressBook({
  addresses,
  defaultName,
  defaultPhone,
}: {
  addresses: SavedAddress[];
  defaultName: string;
  defaultPhone: string;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [result, setResult] = useState<AddressResult>({});
  const [removing, setRemoving] = useState<SavedAddress | null>(null);
  const [pending, start] = useTransition();
  const full = addresses.length >= 10;

  function edit(a: SavedAddress) {
    setResult({});
    setDraft({ id: a.id, label: a.label, name: a.name, phone: toLocal(a.phone), city: a.city, address: a.address, isDefault: a.isDefault });
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    start(async () => {
      const r = await saveAddress(draft);
      setResult(r);
      if (r.ok) setDraft(null);
    });
  }

  const err = result.errors ?? {};
  const set = (k: keyof Draft) => (v: string) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <div className="grid gap-6">
      {addresses.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) => (
            <li
              key={a.id}
              className={cn("rounded-[0.75rem] bg-paper p-5 ring-1", a.isDefault ? "ring-ink/40" : "ring-ink/8")}
            >
              <p className="flex items-center gap-2 font-semibold">
                <MapPin size={16} aria-hidden className="text-ink/50" /> {a.label}
                {a.isDefault && (
                  <span className="rounded-full bg-saffron/30 px-2 py-0.5 text-xs font-semibold">Default</span>
                )}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink/75">
                {a.name}
                <br />
                {a.address}
                <br />
                {a.city}
                <br />
                {toLocal(a.phone)}
              </p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold">
                <button type="button" onClick={() => edit(a)} className="inline-flex items-center gap-1 text-ink/60 hover:text-ink">
                  <Pencil size={14} aria-hidden /> Edit
                </button>
                {!a.isDefault && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => start(async () => setResult(await makeDefaultAddress(a.id)))}
                    className="inline-flex items-center gap-1 text-ink/60 hover:text-ink"
                  >
                    <Star size={14} aria-hidden /> Make default
                  </button>
                )}
                <button type="button" onClick={() => setRemoving(a)} className="inline-flex items-center gap-1 text-ink/60 hover:text-madder">
                  <Trash2 size={14} aria-hidden /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {draft ? (
        <form onSubmit={save} noValidate className="max-w-2xl rounded-[0.75rem] bg-paper p-6 ring-1 ring-ink/8 sm:p-8">
          <h2 className="font-display text-2xl">{draft.id ? "Edit address" : "New address"}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field label="Name for this address" value={draft.label} onChange={(e) => set("label")(e.target.value)} error={err.label} hint="e.g. Home, Office, Ammi's house" maxLength={30} />
            <Field label="Full name" value={draft.name} onChange={(e) => set("name")(e.target.value)} error={err.name} autoComplete="name" maxLength={80} />
            <Field label="Mobile number" value={draft.phone} onChange={(e) => set("phone")(e.target.value)} error={err.phone} hint="e.g. 0300 1234567" inputMode="tel" autoComplete="tel" maxLength={16} />
            <CityPicker label="City" value={draft.city} onChange={set("city")} error={err.city} />
            <div className="sm:col-span-2">
              <TextArea label="Full address" value={draft.address} onChange={set("address")} error={err.address} hint="e.g. House 12, Street 4, Gulberg III, near Main Market" rows={3} max={300} />
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2">
              <input
                type="checkbox"
                checked={draft.isDefault}
                onChange={(e) => setDraft((d) => (d ? { ...d, isDefault: e.target.checked } : d))}
                className="size-4 accent-ink"
              />
              Use as my default delivery address
            </label>
          </div>
          {result.message && !result.ok && (
            <div className="mt-4">
              <FormMessage>{result.message}</FormMessage>
            </div>
          )}
          <div className="mt-6 flex gap-3">
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save address"}
            </Button>
            <Button variant="outline" onClick={() => setDraft(null)} disabled={pending}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div>
          {addresses.length === 0 && (
            <div className="mb-6 rounded-[0.75rem] bg-paper p-8 text-center ring-1 ring-ink/8">
              <p className="font-display text-2xl">No saved addresses yet</p>
              <p className="mt-2 text-ink/65">Save your home or office once, then pick it at checkout with one tap.</p>
            </div>
          )}
          <Button
            variant={addresses.length ? "outline" : "accent"}
            disabled={full}
            onClick={() => {
              setResult({});
              setDraft(blank(defaultName, defaultPhone));
            }}
          >
            <Plus size={17} aria-hidden /> Add an address
          </Button>
          {full && <p className="mt-2 text-sm text-ink/55">You can save up to 10 addresses. Remove one to add another.</p>}
          {result.message && !result.ok && (
            <div className="mt-4 max-w-xl">
              <FormMessage>{result.message}</FormMessage>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={!!removing}
        title={`Remove “${removing?.label ?? ""}”?`}
        confirmLabel="Remove address"
        cancelLabel="Keep it"
        busy={pending}
        onCancel={() => setRemoving(null)}
        onConfirm={() =>
          start(async () => {
            if (removing) setResult(await deleteAddress(removing.id));
            setRemoving(null);
          })
        }
      >
        <p>Past orders keep the address they were sent to.</p>
      </ConfirmDialog>
    </div>
  );
}

function toLocal(phone: string) {
  const m = phone.match(/^\+92(3\d{2})(\d{7})$/);
  return m ? `0${m[1]} ${m[2]}` : phone;
}

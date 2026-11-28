import type { ReactNode } from "react";
import { FileWarning } from "lucide-react";
import { TransitionLink } from "@/components/motion/TransitionLink";
import { Container } from "@/components/ui/Container";
import { site } from "@/lib/site";

/*
  LEGAL & HELP PAGE LAYOUT (Stage 13a). A calm, readable page: title, a
  short summary, a table of contents on wide screens, numbered sections.
  While site.legal.draft is true, a notice says the wording is a draft
  under review (D54).
*/

export interface LegalSection {
  id: string;
  heading: string;
  body: ReactNode;
}

export function LegalPage({
  eyebrow,
  title,
  summary,
  sections,
  legal = true,
  related,
}: {
  eyebrow: string;
  title: string;
  summary: ReactNode;
  sections: LegalSection[];
  /** legal pages show the draft notice and the "last updated" line */
  legal?: boolean;
  related?: { href: string; label: string }[];
}) {
  return (
    <section className="bg-paper py-16 lg:py-24">
      <Container>
        <p className="text-eyebrow text-ink/60">{eyebrow}</p>
        <h1 className="text-display-lg mt-3 max-w-3xl text-balance">{title}</h1>
        <div className="mt-5 max-w-2xl text-lg leading-relaxed text-ink/70">{summary}</div>
        {legal && (
          <p className="mt-4 text-sm text-ink/60">
            Last updated {site.legal.updated}
          </p>
        )}
        {legal && site.legal.draft && (
          <p className="mt-6 flex max-w-2xl gap-3 rounded-[0.5rem] bg-saffron/15 px-4 py-3 text-sm ring-1 ring-saffron/40">
            <FileWarning size={18} aria-hidden className="mt-0.5 shrink-0" />
            <span>
              <strong>Draft.</strong> This page explains how {site.name} works today in plain language. It is being
              reviewed and may change before the gallery opens to the public.
            </span>
          </p>
        )}

        <div className="mt-14 grid items-start gap-12 lg:grid-cols-[15rem_1fr]">
          <nav aria-label="On this page" className="hidden lg:sticky lg:top-28 lg:block">
            <p className="text-eyebrow text-ink/60">On this page</p>
            <ol className="mt-4 grid gap-2 text-sm">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-ink/65 hover:text-ink">
                    {i + 1}. {s.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="max-w-2xl">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-28 border-t border-ink/10 py-8 first:border-t-0 first:pt-0">
                <h2 className="font-display text-2xl">
                  <span className="mr-2 text-ink/50 tabular-nums">{i + 1}.</span>
                  {s.heading}
                </h2>
                <div className="legal-prose mt-4 grid gap-4 text-[1.0625rem] leading-relaxed text-ink/80">{s.body}</div>
              </section>
            ))}

            {related && related.length > 0 && (
              <div className="mt-6 rounded-[0.75rem] bg-paper-deep p-6">
                <p className="text-eyebrow text-ink/60">Related</p>
                <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
                  {related.map((r) => (
                    <li key={r.href}>
                      <TransitionLink href={r.href} className="font-semibold underline underline-offset-4">
                        {r.label}
                      </TransitionLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-10 text-sm text-ink/60">
              Questions? Write to{" "}
              <a href={`mailto:${site.contact.email}`} className="font-semibold underline underline-offset-4">
                {site.contact.email}
              </a>{" "}
              or see{" "}
              <TransitionLink href="/contact" className="font-semibold underline underline-offset-4">
                Contact us
              </TransitionLink>
              .
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}

/** A plain bulleted list in the legal style. */
export function Points({ items }: { items: ReactNode[] }) {
  return (
    <ul className="grid list-disc gap-2 pl-5 marker:text-ink/30">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

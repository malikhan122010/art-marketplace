import type { ReactNode } from "react";
import { ArtworkFrame } from "@/components/artwork/ArtworkFrame";
import { Container } from "@/components/ui/Container";
import type { Artwork } from "@/lib/types";

/*
  Calm two-part layout for the account pages (log in, sign up, passwords):
  the form on warm paper, and one artwork shown whole on its mat beside it
  (desktop only, so phones go straight to the form).
*/
export function AuthShell({
  eyebrow,
  title,
  intro,
  artwork,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  artwork?: Artwork;
  children: ReactNode;
}) {
  return (
    <section className="wash-atelier texture-grain">
      <Container className="grid items-center gap-16 py-16 lg:grid-cols-[1fr_0.9fr] lg:py-24">
        <div className="mx-auto w-full max-w-md lg:mx-0">
          <p className="text-eyebrow text-ink/60">{eyebrow}</p>
          <h1 className="text-display-lg mt-4 text-balance">{title}</h1>
          {intro && (
            <div className="mt-4 text-[1.0625rem] leading-relaxed text-ink/70">
              {intro}
            </div>
          )}
          <div className="mt-10 rounded-[0.75rem] bg-paper p-6 shadow-[0_30px_60px_-40px_rgb(22_19_15/0.5)] ring-1 ring-ink/8 sm:p-8">
            {children}
          </div>
        </div>
        {artwork && (
          <figure className="hidden lg:block" aria-hidden>
            <ArtworkFrame
              image={{ ...artwork.image, alt: "" }}
              mat={artwork.mat}
              sizes="40vw"
            />
            <figcaption className="mt-4 text-sm text-ink/60">
              <span className="font-display text-base text-ink italic">
                {artwork.title}
              </span>{" "}
              by {artwork.artist.name}, {artwork.artist.city}
            </figcaption>
          </figure>
        )}
      </Container>
    </section>
  );
}

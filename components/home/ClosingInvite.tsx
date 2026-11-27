import { Reveal } from "@/components/motion/Reveal";
import { PaintDrops } from "@/components/motion/PaintDrops";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/*
  8 · CLOSING
  Invites artists to sell, and gives buyers one last way back into the gallery.
  Fee wording follows the proposed model (BLUEPRINT §9) and may change.
*/
export function ClosingInvite() {
  return (
    <section className="wash-truck-night texture-grain py-28 lg:py-40">
      <PaintDrops
        drops={[
          { at: { top: "12%", left: "8%" }, size: 90, color: "#e9a23b", seed: 53, speed: 40, opacity: 0.35 },
          { at: { top: "18%", right: "10%" }, size: 60, color: "#d4607a", seed: 59, speed: -40, opacity: 0.4 },
          { at: { bottom: "10%", left: "22%" }, size: 46, color: "#1e8c8a", seed: 61, speed: 55, opacity: 0.45 },
          { at: { bottom: "14%", right: "18%" }, size: 80, color: "#93b37c", seed: 67, speed: -30, opacity: 0.3 },
        ]}
      />
      <Container>
        <Reveal className="mx-auto max-w-4xl text-center">
          <p className="text-eyebrow text-paper/60">For artists & makers</p>
          <h2 className="text-display-xl mt-6 text-balance">
            Your art deserves to be{" "}
            <span className="relative inline-block">
              seen.
              {/* painted underline, drawn once when the section comes into view */}
              <svg
                aria-hidden
                className="rv-draw absolute -bottom-[0.18em] left-0 h-[0.32em] w-full overflow-visible"
                viewBox="0 0 200 20"
                preserveAspectRatio="none"
                style={{ "--d": "550ms" } as React.CSSProperties}
              >
                <path
                  d="M4 13 C 50 5, 110 4, 196 9"
                  pathLength={1}
                  fill="none"
                  stroke="var(--color-saffron)"
                  strokeWidth={7}
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>
          <p className="text-lead mx-auto mt-8 max-w-2xl text-paper/75">
            Open your own shop in Pakistan&rsquo;s gallery for independent artists. Free to join, no monthly or
            listing fees. You set your own prices, and we take a small commission only when a piece sells.
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Button href="/sell" variant="accent" size="lg">
              Sell your artwork
            </Button>
            <Button href="/explore" variant="outline" size="lg" className="text-paper">
              Keep exploring
            </Button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

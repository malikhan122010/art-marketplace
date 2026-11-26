import { Reveal } from "@/components/motion/Reveal";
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
      <Container>
        <Reveal className="mx-auto max-w-4xl text-center">
          <p className="text-eyebrow text-paper/60">For artists & makers</p>
          <h2 className="text-display-xl mt-6 text-balance">Your art deserves to be seen.</h2>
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

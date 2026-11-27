import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getSearchIndex } from "@/lib/data/artworks";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

/*
  Shown for any address that doesn't exist yet. During the build stages many
  links (categories, artist pages…) land here until their stage is built.
*/
export default async function NotFound() {
  return (
    <>
      <Header searchIndex={await getSearchIndex()} />
      <main id="main" className="wash-multan-tile texture-grain -mt-18 pt-18">
        <Container className="flex min-h-[78dvh] flex-col items-start justify-center py-24">
          <p className="text-eyebrow text-ink/60">Page not found</p>
          <h1 className="text-display-xl mt-6 max-w-3xl text-balance">
            This room is still being <em className="font-normal italic">hung.</em>
          </h1>
          <p className="text-lead mt-6 max-w-xl text-ink/70">
            The page you&rsquo;re looking for doesn&rsquo;t exist, or hasn&rsquo;t opened yet. The rest of the gallery is
            this way.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button href="/" size="lg">
              Back to the gallery
            </Button>
            <Button href="/explore" variant="outline" size="lg">
              Explore artwork
            </Button>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}

import { Button } from "@/components/ui/Button";
import { site } from "@/lib/site";

/* Temporary homepage. The real homepage is built in Stage 2. */
export default function Home() {
  return (
    <main className="wash-hunza-dawn texture-grain flex min-h-dvh items-center">
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-eyebrow text-ink/60">Under construction · Stage 1</p>
        <h1 className="text-display-xl mt-6 text-balance">{site.name}</h1>
        <p className="text-lead mx-auto mt-6 max-w-xl text-ink/75">
          The homepage arrives in Stage 2. For now, review the visual language on the design system page.
        </p>
        <div className="mt-10 flex justify-center">
          <Button href="/styleguide" size="lg">
            Open the design system
          </Button>
        </div>
      </div>
    </main>
  );
}

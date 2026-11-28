import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getSearchIndex } from "@/lib/data/artworks";
import { site } from "@/lib/site";

/*
  Layout shared by every customer-facing page (the "(shop)" folder name is a
  route group: it organises files without appearing in the URL).
*/
export default async function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-ink px-5 py-3 text-paper focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      {site.preview && (
        // private preview only: scrolls away above the sticky header, never over artwork
        <p className="bg-ink px-4 py-2 text-center text-xs leading-relaxed text-paper/90">
          <strong className="font-semibold text-paper">Preview site</strong> · for testing only. Payments and phone codes
          are pretend, and orders aren&rsquo;t real.
        </p>
      )}
      <Header searchIndex={await getSearchIndex()} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getSearchIndex } from "@/lib/data/artworks";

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
      <Header searchIndex={await getSearchIndex()} />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}

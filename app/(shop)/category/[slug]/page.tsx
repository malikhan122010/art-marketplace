import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WallView } from "@/components/wall-lab/WallView";
import { getCategories, getCategoryBySlug } from "@/lib/data/artworks";
import { getWallPieces } from "@/lib/data/wall";

/*
  CATEGORY PAGE (D71)
  Each category is shown as the "See it on your wall" room, opened on that
  category's tab: every piece hangs at its real size with its price beneath,
  the others float either side as cards. The tabs switch category in place
  (and update the address). The old grid with filters (D59) was replaced at
  the owner's request; search still lives on Explore.
*/

// These pages read their address (the slug) at the top: let them load as whole pages.
export const instant = false;

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCategoryBySlug(slug);
  if (!data) return {};
  return {
    title: `${data.category.name} by Pakistani artists`,
    description: data.category.intro.slice(0, 158),
    alternates: { canonical: `/category/${slug}` },
    openGraph: { title: data.category.name, description: data.category.intro.slice(0, 158), url: `/category/${slug}` },
  };
}

export default async function CategoryPage({ params }: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const data = await getCategoryBySlug(slug);
  if (!data) notFound();
  const pieces = await getWallPieces();

  // key: moving between two category pages starts the room fresh on the new tab
  return <WallView key={slug} pieces={pieces} initialCat={slug} heading={data.category.name} />;
}

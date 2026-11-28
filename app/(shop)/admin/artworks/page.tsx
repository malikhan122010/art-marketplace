import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { ArtworksCuration } from "@/components/admin/ArtworksCuration";
import { getAdminArtworks } from "@/lib/data/admin";
import { getCategories } from "@/lib/data/artworks";

export const metadata: Metadata = {
  title: "Artworks · Admin",
  robots: { index: false },
};

/* ARTWORKS (Stage 9): every live piece; homepage picks; take down. */
export default function AdminArtworksPage() {
  return (
    <AdminShell path="/admin/artworks" title="Artworks">
      {async () => {
        const [artworks, categories] = await Promise.all([
          getAdminArtworks(),
          getCategories(),
        ]);
        const worldNames = Object.fromEntries(
          categories.map((c) => [c.slug, c.name]),
        );
        return (
          <>
            <p className="mb-6 max-w-2xl text-ink/65">
              Choose which three pieces the homepage shows under
              &ldquo;Featured&rdquo; and &ldquo;Trending&rdquo;. Giving a
              position to a piece moves the previous holder out.
            </p>
            <ArtworksCuration artworks={artworks} worldNames={worldNames} />
          </>
        );
      }}
    </AdminShell>
  );
}

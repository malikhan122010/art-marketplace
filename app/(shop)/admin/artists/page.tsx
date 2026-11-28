import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { ArtistsTable } from "@/components/admin/ArtistsTable";
import { getAdminArtists } from "@/lib/data/admin";

export const metadata: Metadata = {
  title: "Artists · Admin",
  robots: { index: false },
};

/* ARTISTS (Stage 9): every live or paused shop; pause or restore. */
export default function AdminArtistsPage() {
  return (
    <AdminShell path="/admin/artists" title="Artists">
      {async () => {
        const artists = await getAdminArtists();
        return (
          <>
            <p className="mb-6 max-w-2xl text-ink/65">
              Pausing a shop hides it and all its artworks from the gallery
              until you restore it. Nothing is deleted.
            </p>
            <ArtistsTable artists={artists} />
          </>
        );
      }}
    </AdminShell>
  );
}

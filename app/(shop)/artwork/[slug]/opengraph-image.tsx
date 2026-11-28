import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getArtworkPage } from "@/lib/data/artworks";
import { formatPKR } from "@/lib/money";
import { site } from "@/lib/site";

/*
  ARTWORK SHARE PREVIEW (Stage 13b). When an artwork link is shared on
  WhatsApp / Facebook, this card shows the WHOLE piece on its mat (never
  cropped), with the title, artist and price beside it — no text on the art.
*/
export const alt = "Artwork preview";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const MAT: Record<string, string> = { ivory: "#fbf8f3", stone: "#e4ded3", charcoal: "#1f1d1b" };

/** Satori needs absolute URLs or inline data: local sample files are read from /public. */
async function imageData(src: string): Promise<string | null> {
  if (/^https?:\/\//.test(src)) return src;
  if (!src.startsWith("/") || src.includes("..")) return null;
  try {
    const buf = await readFile(join(process.cwd(), "public", src));
    const type = src.endsWith(".svg") ? "image/svg+xml" : src.endsWith(".png") ? "image/png" : "image/jpeg";
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function ArtworkOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getArtworkPage(slug);
  const a = data?.artwork;
  const src = a ? await imageData(a.image.src) : null;

  // fit the artwork inside the mat area, keeping its real proportions
  const box = { w: 520, h: 470 };
  const ratio = a && a.image.width && a.image.height ? a.image.width / a.image.height : 1;
  const w = ratio >= box.w / box.h ? box.w : Math.round(box.h * ratio);
  const h = ratio >= box.w / box.h ? Math.round(box.w / ratio) : box.h;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f6f1e7", padding: 48, gap: 56 }}>
        <div
          style={{
            width: 600,
            height: 534,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: MAT[a?.mat ?? "ivory"] ?? MAT.ivory,
            borderRadius: 6,
            boxShadow: "0 24px 48px -28px rgba(22,19,15,0.55)",
          }}
        >
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element -- rendered into a PNG, not a page
            <img src={src} width={w} height={h} alt="" style={{ objectFit: "contain" }} />
          ) : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingTop: 24 }}>
          <div style={{ fontSize: 26, color: "rgba(22,19,15,0.55)", textTransform: "uppercase", letterSpacing: 3 }}>
            {a?.isOriginal ? "Original" : "Artwork"}
          </div>
          <div style={{ fontSize: a && a.title.length > 28 ? 52 : 64, color: "#16130f", marginTop: 18, lineHeight: 1.08, fontFamily: "serif" }}>
            {a?.title ?? site.name}
          </div>
          {a && (
            <div style={{ fontSize: 32, color: "rgba(22,19,15,0.72)", marginTop: 22 }}>
              {`${a.artist.name} · ${a.artist.city}`}
            </div>
          )}
          {a && <div style={{ fontSize: 26, color: "rgba(22,19,15,0.55)", marginTop: 10 }}>{a.medium}</div>}
          {a && <div style={{ fontSize: 44, color: "#16130f", marginTop: "auto" }}>{formatPKR(a.pricePKR)}</div>}
          <div style={{ fontSize: 24, color: "rgba(22,19,15,0.5)", marginTop: 14 }}>{site.name}</div>
        </div>
      </div>
    ),
    size,
  );
}

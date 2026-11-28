import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

/*
  DEFAULT SHARE PREVIEW (Stage 13b): the card WhatsApp, Facebook and others
  show when a page without its own picture is shared. Calm paper with a
  paint-wash band in the gallery's colours.
*/
export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#f6f1e7", padding: 72 }}>
        <div
          style={{
            display: "flex",
            height: 18,
            width: 420,
            borderRadius: 9,
            background: "linear-gradient(90deg, #e9a23b, #d4607a 45%, #1e8c8a)",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
          <div style={{ fontSize: 96, color: "#16130f", letterSpacing: -2, fontFamily: "serif" }}>{site.name}</div>
          <div style={{ fontSize: 40, color: "rgba(22,19,15,0.7)", marginTop: 18 }}>{site.tagline}</div>
          <div style={{ fontSize: 28, color: "rgba(22,19,15,0.55)", marginTop: 36 }}>
            Paintings · Sketches · Manga · Truck Art · Sculpture · Handmade Crafts
          </div>
        </div>
      </div>
    ),
    size,
  );
}

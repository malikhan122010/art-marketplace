import type { Metadata } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { SitePaint } from "@/components/motion/SitePaint";
import { TransitionProvider } from "@/components/motion/TransitionProvider";
import { FORCE_MOTION_SCRIPT, MOTION_TOOLS } from "@/lib/motion";
import { site } from "@/lib/site";
import "./globals.css";

/*
  Fonts are downloaded at build time and served from our own site
  (no requests to Google from the visitor's browser).
  - Fraunces: expressive display serif for headings
  - Manrope: clean, modern sans for body text, prices and buttons
*/
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"], // "SOFT" removed in Stage 13c (unused; smaller font file)
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: site.locale,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  twitter: { card: "summary_large_image" },
  // until launch (Stage 13d) search engines are asked not to list any page
  ...(site.allowIndexing ? {} : { robots: { index: false, follow: false } }),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" dir="ltr" className={`${fraunces.variable} ${manrope.variable}`} suppressHydrationWarning>
      <head>
        {/* Runs before the first paint: tells our CSS that scripts are working,
            so scroll-entrance "before" states are safe to use. */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.classList.add("js")` }} />
        {MOTION_TOOLS && <script dangerouslySetInnerHTML={{ __html: FORCE_MOTION_SCRIPT }} />}
      </head>
      {/* browser extensions (e.g. Grammarly) add their own attributes to <body> before React loads */}
      <body className="min-h-dvh bg-paper text-ink antialiased" suppressHydrationWarning>
        <TransitionProvider>{children}</TransitionProvider>
        {/* paint that follows the mouse, on every page (computers only, never on artwork) */}
        <SitePaint />
      </body>
    </html>
  );
}

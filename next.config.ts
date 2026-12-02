import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    Lets your phone (on the same Wi-Fi) use the development site at
    http://192.168.18.107:3000. If your router gives this computer a new
    address one day, update it here. Only affects `npm run dev`, never the
    live website.
  */
  allowedDevOrigins: ["192.168.18.151", "192.168.18.107"],
  cacheComponents: true,
  /* Photos from our own Supabase public storage (profile photos, artwork). */
  images: {
    // Stage 13c: modern formats first (AVIF is much smaller for photos), WebP as fallback
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: new URL(
          process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://example.supabase.co",
        ).hostname,
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  partialPrefetching: true,
  /* Woodwork became a craft type inside Handmade Crafts (BLUEPRINT D21):
     old links land on the Crafts shop with the Woodwork filter on. */
  async redirects() {
    return [
      {
        source: "/category/woodwork",
        destination: "/category/crafts?craft=woodwork",
        permanent: true,
      },
      /* the wall room prototype is now Explore and every category page (D71) */
      { source: "/wall-lab", destination: "/explore", permanent: true },
    ];
  },
  /* Safety headers on every page (Stage 7d): no showing our pages inside
     other sites' frames (stops "click-jacking"), no guessing file types,
     only send our address to other sites, and no camera/mic/location access.
     A full Content-Security-Policy comes with launch (Stage 13). */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

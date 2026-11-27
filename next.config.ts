import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
    Lets your phone (on the same Wi-Fi) use the development site at
    http://192.168.18.107:3000. If your router gives this computer a new
    address one day, update it here. Only affects `npm run dev`, never the
    live website.
  */
  allowedDevOrigins: ["192.168.18.107"],
  cacheComponents: true,
  partialPrefetching: true,
  /* Woodwork became a craft type inside Handmade Crafts (BLUEPRINT D21):
     old links land on the Crafts shop with the Woodwork filter on. */
  async redirects() {
    return [{ source: "/category/woodwork", destination: "/category/crafts?craft=woodwork", permanent: true }];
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

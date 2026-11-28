import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

/*
  ROBOTS (Stage 13b): tells search engines what they may visit.
  Until launch (NEXT_PUBLIC_ALLOW_INDEXING=1, Stage 13d) they're asked to
  stay away completely. After launch, private areas stay off-limits.
*/
export default function robots(): MetadataRoute.Robots {
  if (!site.allowIndexing) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/account", "/admin", "/dashboard", "/checkout", "/bag", "/wishlist", "/api/", "/auth/", "/login", "/signup", "/forgot-password", "/reset-password", "/custom/new", "/styleguide"],
    },
    sitemap: `${site.url}/sitemap.xml`,
  };
}

import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { PROTECTED_PREFIXES } from "@/lib/paths";

export default function robots(): MetadataRoute.Robots {
  return {
    // Signed-in areas only answer crawlers with a redirect. /verify stays crawlable so its noindex tag can be read.
    rules: { userAgent: "*", allow: "/", disallow: [...PROTECTED_PREFIXES, "/auth/"] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}

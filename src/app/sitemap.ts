import type { MetadataRoute } from "next";
import { listPublishedSlugs } from "@/features/catalog/queries";
import { policiesReady } from "@/lib/business";
import { env } from "@/lib/env";

const PAGES = ["/", "/courses", "/teach", "/verify", "/contact", ...(policiesReady ? ["/privacy", "/terms"] : [])];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await listPublishedSlugs();
  return [...PAGES, ...slugs.map((slug) => `/courses/${slug}`)].map((path) => ({ url: `${env.siteUrl}${path === "/" ? "" : path}` }));
}

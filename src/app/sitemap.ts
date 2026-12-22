import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { getSiteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/chat`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
  ];

  try {
    const profiles = await db.listProfilesForSitemap();
    const profileEntries: MetadataRoute.Sitemap = profiles
      .filter((p) => Boolean(p.username))
      .map((p) => {
        const parsedDate = p.updatedAt ? new Date(p.updatedAt) : now;
        return {
          url: `${siteUrl}/${encodeURIComponent(p.username)}`,
          lastModified: Number.isNaN(parsedDate.getTime()) ? now : parsedDate,
          changeFrequency: "weekly",
          priority: 0.8,
        };
      });

    return [...staticEntries, ...profileEntries];
  } catch {
    return staticEntries;
  }
}

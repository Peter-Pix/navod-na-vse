import type { MetadataRoute } from "next";
import { db } from '@/db';
import { nodes } from '@/db/schema';
import { eq } from 'drizzle-orm';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.APP_URL || "http://localhost:3109";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/feed`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/archive`, lastModified: new Date(), changeFrequency: "weekly", priority: 0.6 },
  ];

  const manuals = await db
    .select()
    .from(nodes)
    .where(eq(nodes.type, 'MANUAL'));

  const manualRoutes: MetadataRoute.Sitemap = manuals.map((node) => {
    const lastMod = node.updatedAt || node.createdAt;
    return {
      url: `${baseUrl}/n/${node.id}`,
      lastModified: lastMod instanceof Date && !isNaN(lastMod.getTime()) ? lastMod : new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    };
  });

  return [...staticRoutes, ...manualRoutes];
}

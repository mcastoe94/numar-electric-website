import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { getPublishedPosts } from "@/lib/blog";
import { getAllCitySlugs } from "@/lib/city-pages";
import { getAllServiceSlugs } from "@/lib/service-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  const serviceRoutes = getAllServiceSlugs().map((slug) => ({
    url: `${SITE_URL}/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const cityRoutes = getAllCitySlugs().map((slug) => ({
    url: `${SITE_URL}/${slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const posts = getPublishedPosts();
  const blogRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/blog`,
      lastModified: posts[0] ? new Date(`${posts[0].date}T00:00:00`) : now,
      changeFrequency: "weekly",
      priority: 0.5,
    },
    ...posts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: new Date(`${post.date}T00:00:00`),
      changeFrequency: "monthly" as const,
      priority: 0.4,
    })),
  ];

  return [...staticRoutes, ...serviceRoutes, ...cityRoutes, ...blogRoutes];
}

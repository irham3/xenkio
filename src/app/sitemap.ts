import { MetadataRoute } from 'next'
import { TOOLS } from '@/data/tools'

export const dynamic = "force-static";

const baseUrl = "https://xenkio.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  const staticRoutes: { path: string; changeFrequency: 'weekly' | 'monthly'; priority: number }[] = [
    { path: '', changeFrequency: 'weekly', priority: 1.0 },
    { path: '/tools', changeFrequency: 'weekly', priority: 0.9 },
    { path: '/how-it-works', changeFrequency: 'monthly', priority: 0.7 },
  ];

  const seen = new Set(staticRoutes.map((route) => route.path));
  const toolRoutes = TOOLS.map((tool) => tool.href)
    .filter((href) => {
      if (seen.has(href)) return false;
      seen.add(href);
      return true;
    })
    .map((path) => ({
      path,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    }));

  return [...staticRoutes, ...toolRoutes].map(({ path, changeFrequency, priority }) => ({
    url: `${baseUrl}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));
}

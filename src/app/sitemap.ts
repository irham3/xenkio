import { MetadataRoute } from 'next';
import { TOOLS } from '@/data/tools';

export const dynamic = 'force-static';

const baseUrl = 'https://xenkio.com';

export default function sitemap(): MetadataRoute.Sitemap {
    const staticRoutes = ['', '/tools', '/how-it-works', '/local-data'];

    const toolRoutes = TOOLS.map((tool) => tool.href);

    const allRoutes = [...new Set([...staticRoutes, ...toolRoutes])];

    return allRoutes.map((route) => ({
        url: `${baseUrl}${route}`,
    }));
}

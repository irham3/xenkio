import { MetadataRoute } from 'next';
import { TOOLS } from '@/data/tools';
import { FORMAT_PAGES } from '@/features/image-converter/format-pages';

export const dynamic = 'force-static';

const baseUrl = 'https://xenkio.com';

export default function sitemap(): MetadataRoute.Sitemap {
    const staticRoutes = ['', '/tools', '/how-it-works', '/local-data', '/credits'];

    const toolRoutes = TOOLS.map((tool) => tool.href);

    const formatRoutes = FORMAT_PAGES.map((page) => `/tools/${page.slug}`);

    const allRoutes = [...new Set([...staticRoutes, ...toolRoutes, ...formatRoutes])];

    return allRoutes.map((route) => ({
        url: `${baseUrl}${route}`,
    }));
}

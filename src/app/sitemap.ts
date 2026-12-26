import { MetadataRoute } from 'next';
import { TOOLS } from '@/data/tools';
import { FORMAT_PAGES } from '@/features/image-converter/format-pages';
import { SIZE_PAGES } from '@/features/size-pages/size-pages';

export const dynamic = 'force-static';

const baseUrl = 'https://xenkio.com';

export default function sitemap(): MetadataRoute.Sitemap {
    const staticRoutes = ['', '/tools', '/how-it-works', '/developers', '/local-data', '/credits'];

    const toolRoutes = TOOLS.map((tool) => tool.href);

    const formatRoutes = FORMAT_PAGES.map((page) => `/tools/${page.slug}`);

    const sizeRoutes = SIZE_PAGES.map((page) => `/tools/${page.slug}`);

    const allRoutes = [...new Set([...staticRoutes, ...toolRoutes, ...formatRoutes, ...sizeRoutes])];

    return allRoutes.map((route) => ({
        url: `${baseUrl}${route}`,
    }));
}

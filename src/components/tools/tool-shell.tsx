'use client';

import { usePathname } from 'next/navigation';
import { JsonLd } from '@/components/shared/json-ld';
import { ToolFrame } from '@/components/tools/tool-frame';
import { getCategoryById } from '@/data/categories';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';

const SITE_URL = 'https://xenkio.com';

/** Gives every tool in the registry its page frame. Other pages under /tools pass through. */
export function ToolShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const tool = TOOLS.find((entry) => entry.href === pathname);
    const category = tool && getCategoryById(tool.categoryId);
    if (!tool || !category) return <>{children}</>;

    const crumbs = [
        { name: 'Tools', path: '/tools' },
        { name: category.name, path: `/tools#${category.id}` },
        { name: tool.title, path: tool.href },
    ];
    const breadcrumbs = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((crumb, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: crumb.name,
            item: `${SITE_URL}${crumb.path}`,
        })),
    };

    return (
        <>
            <JsonLd data={breadcrumbs} />
            <ToolFrame
                key={tool.href}
                slug={toolSlug(tool)}
                categoryId={tool.categoryId}
                title={tool.title}
                description={tool.description}
                path={tool.href}
            >
                {children}
            </ToolFrame>
        </>
    );
}

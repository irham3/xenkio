'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LocalReadout } from '@/components/tools/local-readout';
import { getCategoryById } from '@/data/categories';
import { TOOLS } from '@/data/tools';
import { usesNetwork } from '@/lib/network-tools';

const SITE_URL = 'https://xenkio.com';

/** Breadcrumb, privacy readout and related tools around every tool page. */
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
    const related = TOOLS.filter((entry) => entry.categoryId === category.id && entry.id !== tool.id).slice(0, 8);
    const breadcrumbSchema = {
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
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-6 lg:px-8">
                <nav aria-label="Breadcrumb">
                    <ol className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
                        {crumbs.map((crumb, index) => (
                            <li key={crumb.path} className="flex items-center gap-2">
                                {index > 0 && <span aria-hidden="true">/</span>}
                                {index === crumbs.length - 1 ? (
                                    <span aria-current="page" className="text-gray-900">{crumb.name}</span>
                                ) : (
                                    <Link href={crumb.path} className="text-primary-700 hover:text-primary-800">
                                        {crumb.name}
                                    </Link>
                                )}
                            </li>
                        ))}
                    </ol>
                </nav>
                <LocalReadout network={usesNetwork(tool.href.replace('/tools/', ''))} />
            </div>
            {children}
            <nav aria-labelledby="related-tools" className="mx-auto w-full max-w-7xl border-t border-gray-200 px-4 py-10 sm:px-6 lg:px-8">
                <h2 id="related-tools" className="mb-4 text-lg font-semibold text-gray-950">
                    More in {category.name}
                </h2>
                <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
                    {related.map((entry) => (
                        <li key={entry.id}>
                            <Link href={entry.href} className="text-[15px] text-primary-700 hover:text-primary-800">
                                {entry.title}
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </>
    );
}

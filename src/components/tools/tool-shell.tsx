'use client';

import { FeedbackDialog } from '@/features/feedback/components/feedback-dialog';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { FullscreenSurface } from '@/components/tools/fullscreen-surface';
import { HttpsNotice } from '@/components/tools/https-notice';
import { FavoriteButton } from '@/components/tools/favorite-button';
import { LocalReadout } from '@/components/tools/local-readout';
import { ModelsProvider } from '@/components/tools/models-context';
import { ToolModels } from '@/components/tools/tool-models';
import { getCategoryById } from '@/data/categories';
import { relatedTools, TOOLS } from '@/data/tools';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { HTTPS_NOTES } from '@/lib/https-notes';
import { readoutNote, usesNetwork } from '@/lib/network-tools';
import { toolSlug } from '@/lib/tool-slug';

const SITE_URL = 'https://xenkio.com';

/** The shared page frame: paper-sky header with the page's h1, then the tool, then related tools. */
export function ToolShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const tool = TOOLS.find((entry) => entry.href === pathname);
    const category = tool && getCategoryById(tool.categoryId);
    const slug = tool ? toolSlug(tool) : null;
    const { favorites, toggleFavorite, recordVisit } = useSavedTools();

    useEffect(() => {
        if (slug) recordVisit(slug);
    }, [slug, recordVisit]);

    if (!tool || !category) return <>{children}</>;

    const crumbs = [
        { name: 'Tools', path: '/tools' },
        { name: category.name, path: `/tools#${category.id}` },
        { name: tool.title, path: tool.href },
    ];
    const related = relatedTools(tool, 8);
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
        <ModelsProvider>
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
            <header className="tool-header relative -mt-24 bg-linear-to-b from-sky-paper-top to-sky-paper-bottom pb-14 pt-28 print:hidden">
                <div className="mx-auto flex max-w-[74rem] flex-col gap-5 px-4 sm:px-8">
                    <nav aria-label="Breadcrumb">
                        <ol className="flex flex-wrap items-center gap-2 text-sm text-primary-950">
                            {crumbs.map((crumb, index) => (
                                <li key={crumb.path} className="flex items-center gap-2">
                                    {index > 0 && <span aria-hidden="true">/</span>}
                                    {index === crumbs.length - 1 ? (
                                        <span aria-current="page" className="font-semibold">
                                            {crumb.name}
                                        </span>
                                    ) : (
                                        <Link href={crumb.path} className="underline-offset-4 hover:underline">
                                            {crumb.name}
                                        </Link>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </nav>
                    <div className="flex items-start gap-4 sm:gap-5">
                        <span
                            data-vt-header=""
                            className="shrink-0 drop-shadow-lg"
                            style={{ viewTransitionName: 'tool-icon' }}
                            key={tool.slug}
                        >
                            <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={64} />
                        </span>
                        <div className="flex min-w-0 flex-col items-start gap-2">
                            <h1 className="text-balance text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                                {tool.title}
                            </h1>
                            <p className="max-w-2xl text-pretty text-base text-primary-950 sm:text-lg">
                                {tool.description}
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                <FavoriteButton
                                    saved={favorites.includes(toolSlug(tool))}
                                    onToggle={() => toggleFavorite(toolSlug(tool))}
                                />
                                <FeedbackDialog className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-primary-950 hover:underline" />
                                <LocalReadout
                                    network={usesNetwork(toolSlug(tool))}
                                    label={readoutNote(toolSlug(tool))}
                                />
                            </div>
                        </div>
                    </div>
                </div>
                <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-4 bg-washi [clip-path:polygon(0_70%,4%_30%,9%_62%,15%_18%,21%_55%,28%_8%,35%_48%,41%_26%,48%_60%,55%_6%,62%_44%,68%_20%,75%_66%,82%_16%,88%_52%,94%_10%,100%_40%,100%_100%,0_100%)]"
                />
            </header>
            {HTTPS_NOTES[toolSlug(tool)] && (
                <div className="mx-auto w-full max-w-[74rem] px-4 pt-4 sm:px-8 print:hidden">
                    <HttpsNotice>This page is on plain HTTP. {HTTPS_NOTES[toolSlug(tool)]}</HttpsNotice>
                </div>
            )}
            <ToolModels />
            <FullscreenSurface className="tool-body">{children}</FullscreenSurface>
            <nav
                aria-labelledby="related-tools"
                className="mx-auto w-full max-w-[74rem] border-t border-dashed border-gray-300 px-4 py-12 sm:px-8 print:hidden"
            >
                <h2 id="related-tools" className="mb-4 text-xl font-semibold tracking-tight text-ink">
                    More in {category.name}
                </h2>
                <ScrollReveal>
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {related.map((entry) => (
                            <li key={entry.slug} data-reveal="">
                                <Link
                                    href={entry.href}
                                    className="flex min-h-16 items-center gap-3 rounded-2xl border border-gray-200 bg-surface px-3.5 text-[0.9375rem] font-medium text-ink transition-shadow hover:shadow-lift"
                                >
                                    <ToolIcon slug={toolSlug(entry)} categoryId={entry.categoryId} size={36} />
                                    {entry.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </ScrollReveal>
            </nav>
        </ModelsProvider>
    );
}

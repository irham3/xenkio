'use client';

import { MagnifyingGlass, X } from '@phosphor-icons/react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { CategoryNav } from '@/components/tools/category-nav';

export interface CatalogToolItem {
    id: string;
    title: string;
    description: string;
    href: string;
    slug: string;
    categoryId: string;
}

export interface CatalogCategory {
    id: string;
    name: string;
    color: string;
}

interface ToolsCatalogProps {
    categories: CatalogCategory[];
    tools: CatalogToolItem[];
}

function ToolCard({ tool }: { tool: CatalogToolItem }) {
    return (
        <Link
            href={tool.href}
            className="note-card flex h-full items-center gap-4 rounded-[0.375rem_1.25rem_1.25rem_1.25rem] border border-gray-200 bg-white p-4"
        >
            <ToolIcon slug={tool.slug} categoryId={tool.categoryId} size={48} />
            <span className="min-w-0">
                <span className="block font-semibold text-ink">{tool.title}</span>
                <span className="line-clamp-2 text-sm text-gray-600">{tool.description}</span>
            </span>
        </Link>
    );
}

export function ToolsCatalog({ categories, tools }: ToolsCatalogProps) {
    const [query, setQuery] = useState('');
    const trimmed = query.trim().toLowerCase();

    const categoryNames = useMemo(
        () => new Map(categories.map((category) => [category.id, category.name.toLowerCase()])),
        [categories],
    );

    const filteredTools = useMemo(() => {
        if (!trimmed) return tools;
        return tools.filter(
            (tool) =>
                tool.title.toLowerCase().includes(trimmed) ||
                tool.description.toLowerCase().includes(trimmed) ||
                (categoryNames.get(tool.categoryId)?.includes(trimmed) ?? false),
        );
    }, [tools, trimmed, categoryNames]);

    return (
        <div className="flex flex-col gap-8">
            <div className="relative max-w-md">
                <MagnifyingGlass
                    aria-hidden="true"
                    weight="bold"
                    className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-gray-500"
                />
                <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === 'Escape' && query) {
                            event.stopPropagation();
                            setQuery('');
                        }
                    }}
                    placeholder={`Filter ${tools.length} tools by name or task...`}
                    aria-label="Filter tools"
                    className="h-12 w-full rounded-full border border-gray-200 bg-white pl-11 pr-11 text-sm text-ink shadow-xs outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Clear filter"
                        className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 transition hover:bg-washi-deep hover:text-ink"
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>

            {trimmed ? (
                <div className="flex flex-col gap-4">
                    <p className="text-sm text-gray-600" role="status" aria-live="polite">
                        Showing {filteredTools.length} of {tools.length} tools
                    </p>
                    {filteredTools.length > 0 ? (
                        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredTools.map((tool) => (
                                <li key={tool.id}>
                                    <ToolCard tool={tool} />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-8 text-center">
                            <p className="text-base font-medium text-ink">No tools match &ldquo;{query.trim()}&rdquo;.</p>
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                className="mt-3 inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-primary-900"
                            >
                                Clear filter
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                <>
                    <CategoryNav items={categories} />
                    <ScrollReveal className="flex flex-col gap-10">
                        {categories.map((category) => (
                            <section
                                key={category.id}
                                id={category.id}
                                aria-labelledby={`${category.id}-title`}
                                className="flex scroll-mt-44 flex-col gap-4"
                            >
                                <h2 id={`${category.id}-title`} className="text-2xl font-semibold tracking-tight text-ink">
                                    {category.name}
                                </h2>
                                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {tools
                                        .filter((tool) => tool.categoryId === category.id)
                                        .map((tool) => (
                                            <li key={tool.id} data-reveal="">
                                                <ToolCard tool={tool} />
                                            </li>
                                        ))}
                                </ul>
                            </section>
                        ))}
                    </ScrollReveal>
                </>
            )}
        </div>
    );
}

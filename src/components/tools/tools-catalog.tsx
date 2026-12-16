'use client';

import { MagnifyingGlass, X } from '@phosphor-icons/react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { ScrollReveal } from '@/components/motion/scroll-reveal';
import { CategoryNav } from '@/components/tools/category-nav';

export interface CatalogTool {
    slug: string;
    title: string;
    description: string;
    href: string;
    categoryId: string;
}

export interface CatalogCategory {
    id: string;
    name: string;
    color: string;
}

function ToolCard({ tool }: { tool: CatalogTool }) {
    return (
        <Link
            href={tool.href}
            className="note-card flex h-full items-center gap-4 rounded-[0.375rem_1.25rem_1.25rem_1.25rem] border border-gray-200 bg-surface p-4"
        >
            <ToolIcon slug={tool.slug} categoryId={tool.categoryId} size={48} />
            <span className="min-w-0">
                <span className="block font-semibold text-ink">{tool.title}</span>
                <span className="line-clamp-2 text-sm text-gray-600">{tool.description}</span>
            </span>
        </Link>
    );
}

function matches(tool: CatalogTool, categoryName: string, query: string) {
    return [tool.title, tool.description, categoryName].some((text) => text.toLowerCase().includes(query));
}

/** Every tool by category, with a filter that narrows the list to one flat set of matches. */
export function ToolsCatalog({ categories, tools }: { categories: CatalogCategory[]; tools: CatalogTool[] }) {
    const [filter, setFilter] = useState('');
    const query = filter.trim().toLowerCase();

    const found = useMemo(() => {
        if (!query) return tools;
        const names = new Map(categories.map((category) => [category.id, category.name]));
        return tools.filter((tool) => matches(tool, names.get(tool.categoryId) ?? '', query));
    }, [categories, tools, query]);

    return (
        <div className="flex flex-col gap-8">
            <div className="relative max-w-md">
                <MagnifyingGlass
                    aria-hidden="true"
                    weight="bold"
                    className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-gray-600"
                />
                <input
                    type="search"
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    aria-label="Filter tools"
                    placeholder={`Filter ${tools.length} tools by name or task`}
                    className="min-h-12 w-full rounded-full border border-gray-500 bg-surface pl-11 pr-12 text-ink placeholder:text-gray-600 [&::-webkit-search-cancel-button]:hidden"
                />
                {filter && (
                    <button
                        type="button"
                        onClick={() => setFilter('')}
                        aria-label="Clear filter"
                        className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-ink"
                    >
                        <X aria-hidden="true" className="size-4" />
                    </button>
                )}
            </div>

            {query ? (
                <section aria-label="Matching tools" className="flex flex-col gap-4">
                    <p role="status" className="text-sm text-gray-600">
                        {found.length} of {tools.length} tools match
                    </p>
                    {found.length > 0 ? (
                        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {found.map((tool) => (
                                <li key={tool.slug}>
                                    <ToolCard tool={tool} />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="rounded-2xl border-2 border-dashed border-gray-300 px-5 py-8 text-gray-600">
                            No tool matches &quot;{filter.trim()}&quot;. Try a shorter word, such as pdf or image.
                        </p>
                    )}
                </section>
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
                                <h2
                                    id={`${category.id}-title`}
                                    className="text-2xl font-semibold tracking-tight text-ink"
                                >
                                    {category.name}
                                </h2>
                                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {tools
                                        .filter((tool) => tool.categoryId === category.id)
                                        .map((tool) => (
                                            <li key={tool.slug} data-reveal="">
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

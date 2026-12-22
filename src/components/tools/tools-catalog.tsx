'use client';

import { MagnifyingGlass } from '@phosphor-icons/react';
import { useMemo, useRef, useState } from 'react';
import { FoldBody } from '@/components/shared/fold';
import { ToolLink } from '@/components/shared/tool-link';
import { CategoryNav } from '@/components/tools/category-nav';
import { FolderArt } from '@/components/ui/folder-art';

export interface CatalogTool {
    slug: string;
    title: string;
    description: string;
    href: string;
    categoryId: string;
    need: keyof typeof NEEDS;
}

export interface CatalogCategory {
    id: string;
    name: string;
    count: number;
}

const NEEDS = {
    nothing: { filter: 'No download', note: undefined },
    download: { filter: 'Uses a model or engine', note: 'Needs a download' },
    network: { filter: 'Needs the network', note: 'Needs the network' },
};
const FIRST = 9;

function ToolList({ tools }: { tools: CatalogTool[] }) {
    return (
        <ul className="grid grid-cols-1 gap-x-3 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
            {tools.map((tool) => (
                <li key={tool.slug}>
                    <ToolLink tool={tool} note={NEEDS[tool.need].note} />
                </li>
            ))}
        </ul>
    );
}

function CategoryShelf({ category, tools }: { category: CatalogCategory; tools: CatalogTool[] }) {
    const [open, setOpen] = useState(false);
    const section = useRef<HTMLElement>(null);
    const rest = tools.slice(FIRST);
    const restId = `${category.id}-more`;

    const toggle = () => {
        // Folding a long shelf from its end would drop the reader somewhere below it.
        if (open) section.current?.scrollIntoView({ block: 'start' });
        setOpen(!open);
    };

    return (
        <section
            ref={section}
            id={category.id}
            aria-labelledby={`${category.id}-title`}
            className="scroll-mt-48 pb-10 max-lg:scroll-mt-56"
        >
            <h2
                id={`${category.id}-title`}
                className="flex items-center gap-3 px-3 pb-3 text-2xl font-semibold tracking-tight text-ink"
            >
                <FolderArt categoryId={category.id} className="h-8 w-9 shrink-0" />
                {category.name}
            </h2>
            <ToolList tools={tools.slice(0, FIRST)} />
            {rest.length > 0 && (
                <>
                    <FoldBody id={restId} open={open}>
                        <div className="pt-1">
                            <ToolList tools={rest} />
                        </div>
                    </FoldBody>
                    <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={restId}
                        onClick={toggle}
                        className="btn-secondary mt-3 ml-3"
                    >
                        {open ? 'Show fewer' : `Show ${rest.length} more in ${category.name}`}
                    </button>
                </>
            )}
        </section>
    );
}

/** Every tool by category, with filters that narrow the page to one flat list of matches. */
export function ToolsCatalog({ categories, tools }: { categories: CatalogCategory[]; tools: CatalogTool[] }) {
    const [text, setText] = useState('');
    const [need, setNeed] = useState<CatalogTool['need'] | ''>('');
    const input = useRef<HTMLInputElement>(null);
    const query = text.trim().toLowerCase();
    const filtering = query !== '' || need !== '';

    const found = useMemo(() => {
        const names = new Map(categories.map((category) => [category.id, category.name]));
        const matches = (tool: CatalogTool) =>
            [tool.title, tool.description, names.get(tool.categoryId) ?? ''].some((value) =>
                value.toLowerCase().includes(query),
            );
        return tools.filter((tool) => (!need || tool.need === need) && (!query || matches(tool)));
    }, [categories, tools, query, need]);

    const clear = () => {
        setText('');
        setNeed('');
        input.current?.focus();
    };

    return (
        <div className="relative mx-auto w-full max-w-[74rem] px-4 sm:px-8">
            <div className="z-30 sm:sticky sm:top-22 flex flex-wrap items-center gap-3 rounded-2xl bg-surface p-3 shadow-lift sm:p-4">
                <span className="relative min-w-0 flex-1 basis-60">
                    <MagnifyingGlass
                        aria-hidden="true"
                        weight="bold"
                        className="pointer-events-none absolute top-4 left-4 size-4 text-gray-600"
                    />
                    <input
                        ref={input}
                        type="search"
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        aria-label="Filter tools"
                        placeholder="Filter by name or task"
                        className="field min-h-12 pl-11!"
                    />
                </span>
                <select
                    aria-label="What it needs"
                    value={need}
                    onChange={(event) => setNeed(event.target.value as CatalogTool['need'] | '')}
                    className="field min-h-12 w-auto max-sm:flex-1"
                >
                    <option value="">Needs anything</option>
                    {Object.entries(NEEDS).map(([value, { filter }]) => (
                        <option key={value} value={value}>
                            {filter}
                        </option>
                    ))}
                </select>
                <p role="status" className="min-w-20 text-right font-medium text-ink empty:hidden">
                    {filtering && `${found.length} ${found.length === 1 ? 'tool' : 'tools'}`}
                </p>
            </div>

            <div className="mt-9 grid items-start gap-9 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <CategoryNav items={categories} hidden={filtering} />
                {filtering ? (
                    <section aria-label="Matching tools" className="min-h-[60vh] lg:col-span-2">
                        {found.length > 0 ? (
                            <ToolList tools={found} />
                        ) : (
                            <div className="flex flex-col items-start gap-4 px-3 py-8">
                                <p className="text-lg text-ink">
                                    No tool matches that. Try a shorter word or clear the filters
                                </p>
                                <button type="button" onClick={clear} className="btn-primary">
                                    Clear filters
                                </button>
                            </div>
                        )}
                    </section>
                ) : (
                    <div>
                        {categories.map((category) => (
                            <CategoryShelf
                                key={category.id}
                                category={category}
                                tools={tools.filter((tool) => tool.categoryId === category.id)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

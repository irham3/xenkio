'use client';

import { MagnifyingGlass } from '@phosphor-icons/react';
import Fuse from 'fuse.js';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useState } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { TOOLS } from '@/data/tools';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

const POPULAR = toolsBySlug(['merge-pdf', 'image-compressor', 'json-formatter', 'password-generator']);
const fuse = new Fuse(TOOLS, {
    keys: [{ name: 'title', weight: 3 }, 'description'],
    threshold: 0.35,
    ignoreLocation: true,
});
// The four corners of the logo fly in and close around the search box.
const CORNERS = [
    { position: '-left-4 -top-4', flip: '', x: -1, y: -1 },
    { position: '-right-4 -top-4', flip: '-scale-x-100', x: 1, y: -1 },
    { position: '-bottom-4 -left-4', flip: '-scale-y-100', x: -1, y: 1 },
    { position: '-bottom-4 -right-4', flip: '-scale-100', x: 1, y: 1 },
];

export function HeroSearch() {
    const router = useRouter();
    const listId = useId();
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);
    const results = useMemo(
        () => (query.trim() ? fuse.search(query.trim(), { limit: 6 }).map((hit) => hit.item) : []),
        [query],
    );
    const showList = open && query.trim() !== '';

    const go = (href: string) => router.push(href);

    const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Escape') return setOpen(false);
        if (!results.length) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            const step = event.key === 'ArrowDown' ? 1 : -1;
            setOpen(true);
            setActive((index) => (index + step + results.length) % results.length);
        }
    };

    return (
        <div className="relative w-full max-w-[46rem]">
            {CORNERS.map((corner, index) => (
                <motion.span
                    key={corner.position}
                    aria-hidden="true"
                    className={`absolute ${corner.position}`}
                    initial={{ x: corner.x * 90, y: corner.y * 70, rotate: corner.x * corner.y * 45, opacity: 0 }}
                    animate={{ x: open ? corner.x * 6 : 0, y: open ? corner.y * 6 : 0, rotate: 0, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 170, damping: 15, delay: open ? 0 : 0.35 + index * 0.06 }}
                >
                    <svg viewBox="0 0 120 120" className={`size-11 fill-primary ${corner.flip}`}>
                        <path d="M12 40A28 28 0 0 1 40 12H120V56L56 120H12Z" />
                    </svg>
                </motion.span>
            ))}
            <div className="flex flex-col gap-4 rounded-[1.875rem] bg-surface p-4 shadow-lift sm:p-7">
                <form
                    role="search"
                    className="relative"
                    onSubmit={(event) => {
                        event.preventDefault();
                        const target = results[active];
                        go(target ? target.href : '/tools');
                    }}
                    onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
                    }}
                >
                    <div className="flex h-[4.25rem] items-center gap-3 rounded-2xl border-2 border-primary-200 pl-4 pr-2 focus-within:border-primary sm:pl-5">
                        <MagnifyingGlass aria-hidden="true" weight="bold" className="size-6 shrink-0 text-brand" />
                        <input
                            type="search"
                            role="combobox"
                            aria-label="Search tools"
                            aria-expanded={showList}
                            aria-controls={listId}
                            aria-autocomplete="list"
                            aria-activedescendant={showList && results[active] ? `${listId}-${active}` : undefined}
                            autoComplete="off"
                            enterKeyHint="search"
                            placeholder="What do you need to do?"
                            value={query}
                            onFocus={() => setOpen(true)}
                            onKeyDown={onKeyDown}
                            onChange={(event) => {
                                setQuery(event.target.value);
                                setActive(0);
                                setOpen(true);
                            }}
                            className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-gray-500 sm:text-xl"
                        />
                        <button
                            type="submit"
                            className="hidden h-13 rounded-2xl bg-solid px-7 font-semibold text-white transition-colors hover:bg-solid-hover sm:block"
                        >
                            Search
                        </button>
                    </div>
                    <AnimatePresence>
                        {showList && (
                            <motion.ul
                                id={listId}
                                role="listbox"
                                aria-label="Matching tools"
                                initial={{ opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.16 }}
                                className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-gray-200 bg-surface p-2 text-left shadow-lift"
                            >
                                {results.map((tool, index) => (
                                    <li
                                        key={tool.id}
                                        id={`${listId}-${index}`}
                                        role="option"
                                        aria-selected={index === active}
                                    >
                                        <Link
                                            href={tool.href}
                                            tabIndex={-1}
                                            onMouseEnter={() => setActive(index)}
                                            className={`flex items-center gap-3 rounded-xl p-2 ${index === active ? 'bg-primary-50' : ''}`}
                                        >
                                            <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={40} />
                                            <span className="min-w-0">
                                                <span className="block font-semibold text-ink">{tool.title}</span>
                                                <span className="block truncate text-sm text-gray-600">
                                                    {tool.description}
                                                </span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                                {!results.length && <li className="p-3 text-gray-600">No tool matches that yet</li>}
                            </motion.ul>
                        )}
                    </AnimatePresence>
                </form>
                <ul className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap sm:justify-center">
                    {POPULAR.map((tool) => (
                        <li key={tool.id}>
                            <Link
                                href={tool.href}
                                className="flex h-full min-h-11 items-center gap-2 rounded-full bg-washi-deep py-1 pl-1.5 pr-3.5 text-left text-sm font-medium leading-tight text-ink transition-colors hover:bg-primary-100"
                            >
                                <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={28} />
                                {tool.title}
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}

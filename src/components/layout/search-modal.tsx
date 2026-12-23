'use client';

import { BookmarkSimple, MagnifyingGlass, X } from '@phosphor-icons/react/dist/ssr';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { TornPage } from '@/components/shared/paper-page';
import { FolderArt } from '@/components/ui/folder-art';
import { CATEGORIES } from '@/data/categories';
import { SHORT_NAMES } from '@/data/tool-groups';
import { TOOLS, type ToolData } from '@/data/tools';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { track } from '@/lib/analytics';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

const OFTEN_USED = toolsBySlug(['merge-pdf', 'background-remover', 'image-compressor']);
const LIMIT = 12;
/** With fewer matches than this, the folders below help more than an empty sheet. */
const FEW = 5;

/** The matched words of a title on yellow highlighter. */
function Marked({ text, query }: { text: string; query: string }) {
    const words = query.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return text;
    const pattern = new RegExp(`(${words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    return text.split(pattern).map((part, index) =>
        index % 2 ? (
            <mark key={index} className="rounded bg-marker px-px text-[#0a1a2a]">
                {part}
            </mark>
        ) : (
            part
        ),
    );
}

function Folders({ onPick }: { onPick: () => void }) {
    return (
        <section aria-labelledby="search-folders">
            <h2 id="search-folders" className="px-3 pt-4 pb-1.5 text-[0.9375rem] font-medium text-gray-600">
                Browse by folder
            </h2>
            <ul className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                {CATEGORIES.map((category) => (
                    <li key={category.id}>
                        <Link
                            href={`/tools#${category.id}`}
                            onClick={onPick}
                            className="folder-link flex min-h-16 items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-ink hover:bg-washi-deep"
                        >
                            <FolderArt categoryId={category.id} className="h-10 w-11 shrink-0" />
                            <span className="min-w-0">
                                <span className="block leading-tight font-medium">
                                    {SHORT_NAMES[category.id] ?? category.name}
                                </span>
                                <span className="block text-sm text-gray-600">{category.toolCount} tools</span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** The search panel: type a job, or open one of the folders. */
export function SearchModal({ onClose }: { onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState('');
    const [search, setSearch] = useState<((query: string, limit?: number) => ToolData[]) | null>(null);
    const { favorites, recent, toggleFavorite } = useSavedTools();

    useEffect(() => {
        // Load the shared search (and Fuse.js with it) only when the panel opens.
        void import('@/lib/search').then((mod) => setSearch(() => mod.searchTools));
        track('search_opened');
        dialog.current?.showModal();
        input.current?.focus();
    }, []);

    const term = query.trim();
    const results = useMemo(() => {
        if (!term) return [];
        if (!search)
            return TOOLS.filter((tool) => tool.title.toLowerCase().includes(term.toLowerCase())).slice(0, LIMIT);
        return search(query, LIMIT);
    }, [term, query, search]);

    // Searches that find nothing show which tools people expect and Xenkio lacks.
    // Only short plain words are sent, so a pasted token, email or URL never leaves the tab.
    useEffect(() => {
        const word = term.toLowerCase();
        if (results.length > 0 || !/^[a-z][a-z -]{2,29}$/.test(word)) return;
        const timer = setTimeout(() => track('search_no_results', { query: word }), 1000);
        return () => clearTimeout(timer);
    }, [term, results.length]);

    const close = () => dialog.current?.close();
    const trackPick = (tool: string, index: number) =>
        track('search_result_opened', {
            source: 'panel',
            opened_tool: tool,
            position: index + 1,
            results: results.length,
        });

    function moveFocus(event: KeyboardEvent<HTMLDialogElement>) {
        const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('[data-result]')];
        const at = links.indexOf(document.activeElement as HTMLAnchorElement);
        if (event.key === 'ArrowDown') (links[at + 1] ?? links[0])?.focus();
        else if (event.key === 'ArrowUp') (at === 0 ? input.current : (links[at - 1] ?? links.at(-1)))?.focus();
        else if (event.key === 'Enter' && event.target === input.current && term) links[0]?.click();
        else if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) close();
        else return;
        event.preventDefault();
    }

    // Browsers without `closedby` still close on a click outside the panel.
    function closeOnBackdrop(event: MouseEvent<HTMLDialogElement>) {
        if (event.target === event.currentTarget) close();
    }

    const recentTools = toolsBySlug(recent.slice(0, 3));
    const count = () => {
        if (!term) return `${TOOLS.length} tools`;
        if (results.length === LIMIT) return `Top ${LIMIT} results`;
        return `${results.length} ${results.length === 1 ? 'result' : 'results'}`;
    };

    function rows(tools: ToolData[]) {
        return (
            <ul>
                {tools.map((tool, index) => {
                    const slug = toolSlug(tool);
                    const saved = favorites.includes(slug);
                    return (
                        <li
                            key={tool.slug}
                            className={`flex items-center rounded-xl has-[a:hover]:bg-washi-deep ${term && index === 0 ? 'bg-washi-deep' : ''}`}
                        >
                            <Link
                                href={tool.href}
                                onClick={() => {
                                    if (term) trackPick(slug, index);
                                    close();
                                }}
                                data-result
                                className="flex min-w-0 flex-1 items-center gap-3.5 rounded-xl px-3 py-2 focus-visible:outline-offset-[-3px]"
                            >
                                <ToolIcon slug={slug} categoryId={tool.categoryId} size={40} />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium text-ink">
                                        <Marked text={tool.title} query={query} />
                                    </span>
                                    <span className="block truncate text-[0.9375rem] text-gray-600">
                                        {tool.description}
                                    </span>
                                </span>
                                <span className="hidden shrink-0 text-[0.9375rem] text-gray-600 sm:block">
                                    {SHORT_NAMES[tool.categoryId]}
                                </span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => toggleFavorite(slug)}
                                aria-pressed={saved}
                                aria-label={`Save ${tool.title}`}
                                title={saved ? 'Saved' : 'Save'}
                                className="grid size-11 shrink-0 place-items-center rounded-full text-gray-600 hover:text-ink aria-pressed:text-brand"
                            >
                                <BookmarkSimple
                                    aria-hidden="true"
                                    weight={saved ? 'fill' : 'bold'}
                                    className="size-5"
                                />
                            </button>
                        </li>
                    );
                })}
            </ul>
        );
    }

    return (
        <dialog
            ref={dialog}
            {...{ closedby: 'any' }}
            aria-label="Search tools"
            onClose={onClose}
            onClick={closeOnBackdrop}
            onKeyDown={moveFocus}
            className="search-dialog mx-auto mt-2 mb-auto h-[88dvh] max-h-none w-[min(43.75rem,calc(100vw-1.5rem))] rounded-[1.375rem] bg-surface p-0 text-ink sm:mt-[9vh] sm:h-[min(39.5rem,80dvh)]"
        >
            <div className="flex h-full flex-col">
                <div className="relative shrink-0 overflow-hidden bg-linear-to-b from-sky-paper-top to-sky-paper-bottom px-4 pt-4 pb-9 sm:px-6 sm:pt-6 sm:pb-10">
                    {[
                        ['cloud-from-left', '-left-9 top-11'],
                        ['cloud-from-right', '-right-5 -top-4'],
                    ].map(([motion, position]) => (
                        <picture key={position} className={`absolute w-32 ${position} ${motion}`}>
                            <img src="/art/cloud.svg" alt="" className="w-full dark:opacity-15" />
                        </picture>
                    ))}
                    <div className="relative flex items-center gap-3 rounded-2xl bg-surface py-1.5 pr-2 pl-4 shadow-[0_8px_20px_rgb(10_60_100/0.2)] outline-2 outline-transparent transition-[outline-color] focus-within:outline-brand">
                        <MagnifyingGlass aria-hidden="true" weight="bold" className="size-5 shrink-0 text-brand" />
                        <input
                            ref={input}
                            type="text"
                            enterKeyHint="go"
                            aria-label="Search tools"
                            placeholder="What do you need to do?"
                            autoComplete="off"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            className="min-h-12 min-w-0 flex-1 bg-transparent text-lg outline-none sm:text-xl"
                        />
                        <button
                            type="button"
                            onClick={close}
                            aria-label="Close search"
                            className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-washi-deep"
                        >
                            <X aria-hidden="true" weight="bold" className="size-5" />
                        </button>
                    </div>
                    <span aria-hidden="true" className="torn-edge absolute inset-x-0 -bottom-px h-5 bg-surface" />
                </div>

                <div
                    data-lenis-prevent=""
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-4 sm:px-4"
                >
                    {!term && (
                        <>
                            <h2 className="px-3 pt-3 pb-1.5 text-[0.9375rem] font-medium text-gray-600">
                                {recentTools.length > 0 ? 'Opened recently' : 'Often used'}
                            </h2>
                            {rows(recentTools.length > 0 ? recentTools : OFTEN_USED)}
                        </>
                    )}
                    {term && results.length > 0 && <div className="pt-2">{rows(results)}</div>}
                    {term && results.length === 0 && (
                        <div className="flex items-center gap-5 px-3 py-4">
                            <TornPage className="shrink-0" />
                            <div>
                                <h2 className="text-xl font-semibold [overflow-wrap:anywhere]">
                                    Nothing matches &quot;{term}&quot;
                                </h2>
                                <p className="mt-1 text-gray-600">Try a shorter word, or open a folder.</p>
                            </div>
                        </div>
                    )}
                    {results.length < FEW && <Folders onPick={close} />}
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 bg-washi-deep px-5 py-2.5 text-[0.9375rem] text-gray-600 sm:px-7">
                    <span role="status">{count()}</span>
                    <span aria-hidden="true" className="hidden items-center gap-1.5 sm:flex">
                        {[
                            ['↑↓', 'choose'],
                            ['Enter', 'open'],
                            ['Esc', 'close'],
                        ].map(([key, action]) => (
                            <span key={key} className="flex items-center gap-1.5">
                                <kbd className="ml-2 rounded-md bg-surface px-1.5 py-0.5 font-mono text-[0.8125rem] text-ink">
                                    {key}
                                </kbd>
                                {action}
                            </span>
                        ))}
                    </span>
                </div>
            </div>
        </dialog>
    );
}

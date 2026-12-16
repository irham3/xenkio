'use client';

import { BookmarkSimple, MagnifyingGlass, X } from '@phosphor-icons/react/dist/ssr';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { TOOLS, type ToolData } from '@/data/tools';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { track } from '@/lib/analytics';
import { KIND_TOOLS, type FileKind } from '@/lib/file-kinds';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';
import { cn } from '@/lib/utils';

const STARTERS: { label: string; kinds: FileKind[] }[] = [
    { label: 'A PDF', kinds: ['pdf'] },
    { label: 'A photo', kinds: ['image'] },
    { label: 'A video or audio', kinds: ['video', 'audio'] },
    { label: 'Text or data', kinds: ['data', 'text'] },
];
const POPULAR_SLUGS = ['merge-pdf', 'image-compressor', 'qr-code-generator', 'password-generator', 'color-picker'];
const CORNERS = [
    '-top-1.5 -left-1.5 [clip-path:polygon(0_0,100%_0,0_100%)]',
    '-top-1.5 -right-1.5 [clip-path:polygon(0_0,100%_0,100%_100%)]',
    '-bottom-1.5 -left-1.5 [clip-path:polygon(0_0,0_100%,100%_100%)]',
    '-bottom-1.5 -right-1.5 [clip-path:polygon(100%_0,100%_100%,0_100%)]',
];

/** The search panel: type a job, or start from the kind of file you have. */
export function SearchModal({ onClose }: { onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const input = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState('');
    const [starter, setStarter] = useState<number | null>(null);
    const [search, setSearch] = useState<((query: string, limit?: number) => ToolData[]) | null>(null);
    const { favorites, recent, toggleFavorite } = useSavedTools();

    useEffect(() => {
        // Load the shared search (and Fuse.js with it) only when the panel opens.
        void import('@/lib/search').then((mod) => setSearch(() => mod.searchTools));
        dialog.current?.showModal();
        input.current?.focus();
    }, []);

    const term = query.trim();
    const results = useMemo(() => {
        if (!term) return [];
        if (!search) return TOOLS.filter((tool) => tool.title.toLowerCase().includes(term.toLowerCase())).slice(0, 5);
        return search(query, 5);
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
    const starterTools =
        starter === null
            ? []
            : toolsBySlug([...new Set(STARTERS[starter].kinds.flatMap((kind) => KIND_TOOLS[kind]))].slice(0, 6));
    const idle =
        starter !== null
            ? { label: null, tools: starterTools }
            : recentTools.length > 0
              ? { label: 'Recent', tools: recentTools }
              : { label: 'Popular tools', tools: TOOLS.filter((tool) => POPULAR_SLUGS.includes(tool.slug)) };

    function rows(tools: ToolData[]) {
        return (
            <ul>
                {tools.map((tool) => {
                    const slug = toolSlug(tool);
                    const saved = favorites.includes(slug);
                    return (
                        <li key={tool.slug} className="flex items-center gap-2">
                            <Link
                                href={tool.href}
                                onClick={close}
                                data-result
                                className="flex min-w-0 flex-1 items-center gap-4 rounded-lg px-3 py-2 hover:bg-washi-deep focus-visible:bg-washi-deep"
                            >
                                <ToolIcon slug={slug} categoryId={tool.categoryId} size={36} />
                                <span className="min-w-0">
                                    <span className="block truncate font-medium text-ink">{tool.title}</span>
                                    <span className="block truncate text-sm text-gray-600">{tool.description}</span>
                                </span>
                            </Link>
                            <button
                                type="button"
                                onClick={() => toggleFavorite(slug)}
                                aria-pressed={saved}
                                aria-label={`Save ${tool.title}`}
                                title={saved ? 'Saved' : 'Save'}
                                className="flex size-11 shrink-0 items-center justify-center rounded-full text-gray-600 hover:bg-washi-deep aria-pressed:text-brand"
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
            className="search-dialog mx-auto mt-[12vh] mb-auto w-[min(40rem,calc(100%-1.5rem))] overflow-visible bg-transparent p-0 text-ink"
        >
            <motion.div
                initial={{ opacity: 0, y: -16 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative bg-surface p-4 shadow-lift sm:p-5"
            >
                {CORNERS.map((corner) => (
                    <span key={corner} aria-hidden="true" className={cn('absolute size-8 bg-[#0272ad]', corner)} />
                ))}
                <div className="flex items-center gap-3 rounded-xl border-2 border-brand px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand">
                    <MagnifyingGlass aria-hidden="true" weight="bold" className="size-5 shrink-0 text-brand" />
                    <input
                        ref={input}
                        type="text"
                        aria-label="Search tools"
                        placeholder="What do you need to do?"
                        autoComplete="off"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        className="min-w-0 flex-1 bg-transparent py-3 text-base text-ink sm:text-lg outline-none placeholder:text-gray-600"
                    />
                    <button
                        type="button"
                        onClick={close}
                        aria-label="Close search"
                        className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-washi-deep"
                    >
                        <X aria-hidden="true" weight="bold" className="size-5" />
                    </button>
                </div>

                <div className="mt-4 max-h-[52vh] overflow-y-auto">
                    {term ? (
                        results.length > 0 ? (
                            rows(results)
                        ) : (
                            <p className="px-3 py-8 text-center text-gray-600">
                                No tool matches &quot;{query}&quot;. Try a file type, such as PDF
                            </p>
                        )
                    ) : (
                        <>
                            <h2 className="tape-rule mb-3 text-[0.9375rem]">Start from a file</h2>
                            <div className="mb-3 flex flex-wrap gap-2">
                                {STARTERS.map(({ label }, index) => (
                                    <button
                                        key={label}
                                        type="button"
                                        aria-pressed={starter === index}
                                        onClick={() => setStarter(starter === index ? null : index)}
                                        className="min-h-9 rounded-full border-[1.5px] border-dashed border-gray-500 px-4 text-sm font-semibold aria-pressed:border-solid aria-pressed:border-brand aria-pressed:bg-washi-deep aria-pressed:text-brand"
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            {idle.label && <h2 className="tape-rule mb-2 text-[0.9375rem]">{idle.label}</h2>}
                            {rows(idle.tools)}
                        </>
                    )}
                </div>
            </motion.div>
        </dialog>
    );
}

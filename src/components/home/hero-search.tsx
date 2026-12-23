'use client';

import { MagnifyingGlass, Plus, X } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { GrowBox } from '@/components/shared/grow-box';
import type { ToolData } from '@/data/tools';
import { track } from '@/lib/analytics';
import { clearHandoff, handOff } from '@/lib/file-handoff';
import { KIND_LABEL, KIND_TOOLS, kindOf } from '@/lib/file-kinds';
import { searchTools } from '@/lib/search';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';
import { cn } from '@/lib/utils';

const POPULAR = toolsBySlug(['merge-pdf', 'image-compressor', 'json-formatter', 'password-generator']);
const LIMIT = 6;
// The four corners of the logo fly in and close around the search box.
const CORNERS = [
    { position: '-left-4 -top-4', flip: '', x: -1, y: -1 },
    { position: '-right-4 -top-4', flip: '-scale-x-100', x: 1, y: -1 },
    { position: '-bottom-4 -left-4', flip: '-scale-y-100', x: -1, y: 1 },
    { position: '-bottom-4 -right-4', flip: '-scale-100', x: 1, y: 1 },
];

/** Text being typed or pasted somewhere else is not a file for this box. */
const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea'));

const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

/**
 * Search by task, or choose, drop or paste a file to see the tools that open it. The file stays in this
 * tab's memory until the chosen tool takes it: nothing here reads, stores or sends it.
 */
export function HeroSearch() {
    const router = useRouter();
    const listId = useId();
    const input = useRef<HTMLInputElement>(null);
    const picker = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [dragging, setDragging] = useState(false);
    const [active, setActive] = useState(0);

    const term = query.trim();
    const kind = file && kindOf(file.name, file.type);
    const results = useMemo(() => {
        if (term) return searchTools(term, LIMIT);
        return kind ? toolsBySlug(KIND_TOOLS[kind].slice(0, LIMIT)) : [];
    }, [term, kind]);
    const open = term !== '' || file !== null;

    const pick = (next: File | undefined) => {
        if (!next) return;
        setFile(next);
        setQuery('');
        setActive(0);
    };

    useEffect(() => {
        // Back on this page, a file meant for a tool that never opened is dropped.
        clearHandoff();
        const onPaste = (event: ClipboardEvent) => {
            if (!event.clipboardData?.files.length || isTyping(event.target)) return;
            event.preventDefault();
            pick(event.clipboardData.files[0]);
        };
        const onDragOver = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setDragging(true);
        };
        const onDragLeave = (event: DragEvent) => {
            if (!event.relatedTarget) setDragging(false);
        };
        const onDrop = (event: DragEvent) => {
            if (!hasFiles(event)) return;
            event.preventDefault();
            setDragging(false);
            pick(event.dataTransfer?.files[0]);
            input.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        };
        window.addEventListener('paste', onPaste);
        window.addEventListener('dragover', onDragOver);
        window.addEventListener('dragleave', onDragLeave);
        window.addEventListener('drop', onDrop);
        return () => {
            window.removeEventListener('paste', onPaste);
            window.removeEventListener('dragover', onDragOver);
            window.removeEventListener('dragleave', onDragLeave);
            window.removeEventListener('drop', onDrop);
        };
    }, []);

    const clear = () => {
        setFile(null);
        setQuery('');
        setActive(0);
        input.current?.focus();
    };

    const carryFile = (tool: ToolData, event?: MouseEvent) => {
        // A new tab starts with empty memory.
        if (!file || event?.metaKey || event?.ctrlKey || event?.shiftKey) return;
        handOff(file, tool.href);
    };

    const trackPick = (tool: ToolData, index: number) =>
        track('search_result_opened', {
            source: file ? 'home file' : 'home',
            opened_tool: toolSlug(tool),
            position: index + 1,
            results: results.length,
        });

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Escape' && open) {
            event.preventDefault();
            clear();
        }
        if (!results.length || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setActive((index) => (index + step + results.length) % results.length);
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
            <div
                className={cn(
                    'rounded-[1.875rem] bg-surface p-3 shadow-lift outline-4 -outline-offset-[0.625rem] outline-transparent outline-dashed transition-[outline-color] sm:p-6',
                    dragging && 'outline-brand',
                )}
            >
                <form
                    role="search"
                    onSubmit={(event) => {
                        event.preventDefault();
                        const target = results[active];
                        if (target) {
                            trackPick(target, active);
                            carryFile(target);
                        }
                        router.push(target ? target.href : '/tools');
                    }}
                    className="flex flex-wrap items-center gap-2 rounded-2xl border-2 border-primary-200 p-1.5 pl-4 focus-within:border-primary sm:pl-5"
                >
                    <MagnifyingGlass aria-hidden="true" weight="bold" className="size-6 shrink-0 text-brand" />
                    <input
                        ref={input}
                        type="search"
                        role="combobox"
                        aria-label="Search tools"
                        aria-expanded={results.length > 0}
                        aria-controls={listId}
                        aria-autocomplete="list"
                        aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
                        autoComplete="off"
                        enterKeyHint="search"
                        placeholder="What do you need to do?"
                        value={query}
                        onKeyDown={onKeyDown}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setFile(null);
                            setActive(0);
                        }}
                        className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-gray-500 sm:text-xl"
                    />
                    <button
                        type="button"
                        onClick={() => picker.current?.click()}
                        className="flex h-12 items-center justify-center gap-2 rounded-xl bg-solid px-5 font-semibold text-white transition-colors hover:bg-solid-hover max-sm:-ml-2.5 max-sm:w-[calc(100%+0.625rem)]"
                    >
                        <Plus aria-hidden="true" weight="bold" className="size-4" />
                        Choose a file
                    </button>
                    <input
                        ref={picker}
                        type="file"
                        hidden
                        onChange={(event) => {
                            pick(event.target.files?.[0]);
                            event.target.value = '';
                        }}
                    />
                </form>

                <GrowBox className="pt-3">
                    {file && (
                        <div className="flex items-center justify-between gap-3 px-2 pb-1 text-left">
                            <p role="status" className="min-w-0 text-ink">
                                <span className="font-mono text-[0.9375rem] font-medium [overflow-wrap:anywhere]">
                                    {file.name}
                                </span>{' '}
                                {kind ? `is ${KIND_LABEL[kind]}. Pick a tool:` : 'is a type no tool here opens yet'}
                            </p>
                            <button type="button" onClick={clear} className="btn-secondary min-h-11 shrink-0">
                                <X aria-hidden="true" weight="bold" className="size-4" />
                                Clear
                            </button>
                        </div>
                    )}
                    <ul
                        id={listId}
                        role="listbox"
                        aria-label="Matching tools"
                        className={cn('grid grid-cols-1 gap-x-2 text-left sm:grid-cols-2', !results.length && 'hidden')}
                    >
                        {results.map((tool, index) => (
                            <li
                                key={tool.slug}
                                id={`${listId}-${index}`}
                                role="option"
                                aria-selected={index === active}
                                className="rounded-xl aria-selected:bg-washi-deep"
                            >
                                <Link
                                    href={tool.href}
                                    tabIndex={file ? 0 : -1}
                                    onClick={(event) => {
                                        trackPick(tool, index);
                                        carryFile(tool, event);
                                    }}
                                    onMouseEnter={() => setActive(index)}
                                    className="flex min-h-14 items-center gap-3 rounded-xl px-3 py-2"
                                >
                                    <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={38} />
                                    <span className="min-w-0">
                                        <span className="block truncate font-medium text-ink">{tool.title}</span>
                                        <span className="block truncate text-[0.9375rem] text-gray-600">
                                            {tool.description}
                                        </span>
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    {open && results.length === 0 && (
                        <p className="px-2 py-3 text-left text-gray-700">
                            {term ? 'Nothing matches. Try a shorter word, or ' : 'You can still '}
                            <Link href="/tools" className="font-medium text-ink underline underline-offset-4">
                                see all tools
                            </Link>
                        </p>
                    )}
                    {!open && (
                        <ul className="flex flex-wrap justify-center gap-x-4 max-sm:grid max-sm:grid-cols-2">
                            {POPULAR.map((tool) => (
                                <li key={tool.slug}>
                                    <Link
                                        href={tool.href}
                                        className="flex min-h-11 items-center gap-2 text-left font-medium leading-tight text-ink underline-offset-4 hover:underline"
                                    >
                                        <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={28} />
                                        {tool.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </GrowBox>
            </div>
        </div>
    );
}

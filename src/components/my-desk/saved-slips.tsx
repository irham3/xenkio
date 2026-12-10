'use client';

import { useGSAP } from '@gsap/react';
import { ArrowLeft, ArrowRight, X } from '@phosphor-icons/react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { ToolIcon } from '@/components/icons/ki';
import type { ToolData } from '@/data/tools';
import { useSavedTools } from '@/hooks/use-saved-tools';
import { toolSlug, toolsBySlug } from '@/lib/tool-slug';

gsap.registerPlugin(useGSAP, Flip);

const FILTER_FROM = 7;
const CONTROL =
    'flex size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep aria-disabled:cursor-default aria-disabled:text-gray-400 aria-disabled:hover:bg-transparent';

/** The saved tools as taped slips that can be reordered and removed. */
export function SavedSlips() {
    const { favorites, toggleFavorite, moveFavorite, restoreFavorite } = useSavedTools();
    const [filter, setFilter] = useState('');
    const grid = useRef<HTMLUListElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const before = useRef<ReturnType<typeof Flip.getState> | null>(null);

    const filterable = favorites.length >= FILTER_FROM;
    const term = filterable ? filter.trim().toLowerCase() : '';
    const tools = toolsBySlug(favorites).filter((tool) => tool.title.toLowerCase().includes(term));

    const slips = () => grid.current?.querySelectorAll('[data-slip]') ?? [];
    const remember = () => {
        before.current = Flip.getState(slips());
    };

    // Slides each slip from where it was to where it is now.
    useGSAP(
        () => {
            const state = before.current;
            before.current = null;
            if (!state) return;
            gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
                Flip.from(state, { targets: slips(), duration: 0.3, ease: 'power2.out' });
            });
        },
        { dependencies: [favorites.join()] },
    );

    function remove(tool: ToolData) {
        const slug = toolSlug(tool);
        const index = favorites.indexOf(slug);
        remember();
        toggleFavorite(slug);
        heading.current?.focus();
        toast(`Removed ${tool.title}`, {
            action: { label: 'Undo', onClick: () => restoreFavorite(slug, index) },
        });
    }

    function move(slug: string, step: -1 | 1) {
        remember();
        moveFavorite(slug, step);
    }

    return (
        <section aria-labelledby="saved-title" className="flex flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="saved-title" ref={heading} tabIndex={-1} className="tape-rule text-xl text-ink">
                    Saved
                </h2>
                {filterable && (
                    <input
                        type="search"
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                        aria-label="Filter saved tools"
                        placeholder="Filter saved tools"
                        className="min-h-11 rounded-full border border-gray-500 bg-surface px-4 text-ink placeholder:text-gray-600"
                    />
                )}
            </div>

            {favorites.length === 0 ? (
                <p className="rounded-2xl border-2 border-dashed border-gray-300 px-5 py-8 text-gray-600">
                    Nothing saved yet. Press Save on a tool page or in search, or{' '}
                    <Link href="/tools" className="font-semibold text-brand underline underline-offset-4">
                        pick one from all tools
                    </Link>
                    .
                </p>
            ) : tools.length === 0 ? (
                <p className="text-gray-600">No saved tool matches &quot;{filter}&quot;.</p>
            ) : (
                <ul ref={grid} className="grid gap-x-4 gap-y-6 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                    {tools.map((tool, index) => {
                        const slug = toolSlug(tool);
                        return (
                            <li key={slug} data-slip data-flip-id={slug}>
                                <div className="slip flex h-full flex-col gap-2 border border-gray-200 bg-surface p-3 pt-5 shadow-soft">
                                    <Link
                                        href={tool.href}
                                        className="flex flex-1 items-center gap-3 font-semibold text-ink underline-offset-4 hover:underline"
                                    >
                                        <ToolIcon slug={slug} categoryId={tool.categoryId} size={40} />
                                        {tool.title}
                                    </Link>
                                    <div className="flex justify-end">
                                        {!term && (
                                            <>
                                                <button
                                                    type="button"
                                                    className={CONTROL}
                                                    aria-label={`Move ${tool.title} earlier`}
                                                    aria-disabled={index === 0}
                                                    onClick={() => move(slug, -1)}
                                                >
                                                    <ArrowLeft aria-hidden="true" weight="bold" className="size-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    className={CONTROL}
                                                    aria-label={`Move ${tool.title} later`}
                                                    aria-disabled={index === tools.length - 1}
                                                    onClick={() => move(slug, 1)}
                                                >
                                                    <ArrowRight aria-hidden="true" weight="bold" className="size-4" />
                                                </button>
                                            </>
                                        )}
                                        <button
                                            type="button"
                                            className={CONTROL}
                                            aria-label={`Remove ${tool.title}`}
                                            onClick={() => remove(tool)}
                                        >
                                            <X aria-hidden="true" weight="bold" className="size-4" />
                                        </button>
                                    </div>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

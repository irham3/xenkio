'use client';

import { useGSAP } from '@gsap/react';
import { ArrowLeft, ArrowRight, Plus, X } from '@phosphor-icons/react';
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

const SUGGESTED = toolsBySlug([
    'merge-pdf',
    'image-compressor',
    'background-remover',
    'json-formatter',
    'password-generator',
]);
const FILTER_FROM = 7;
const CONTROL =
    'flex size-11 items-center justify-center rounded-full text-ink hover:bg-[#f0e2bb] aria-disabled:cursor-default aria-disabled:opacity-35 aria-disabled:hover:bg-transparent';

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
        <section
            aria-labelledby="saved-title"
            className="paper-grid -m-5 flex flex-col gap-5 p-5 sm:-m-8 sm:p-8 md:-m-10 md:p-10"
        >
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2
                    id="saved-title"
                    ref={heading}
                    tabIndex={-1}
                    className="text-2xl font-semibold tracking-tight text-ink"
                >
                    Saved tools
                </h2>
                {filterable && (
                    <input
                        type="search"
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                        aria-label="Filter saved tools"
                        placeholder="Filter saved tools"
                        className="field w-auto"
                    />
                )}
            </div>

            {favorites.length === 0 ? (
                <div className="flex flex-col gap-4">
                    <p className="max-w-prose text-lg text-gray-700">
                        Nothing here yet. Save a tool you use often and it waits on this page
                    </p>
                    <ul className="flex flex-wrap gap-2">
                        {SUGGESTED.map((tool) => (
                            <li key={tool.slug}>
                                <button
                                    type="button"
                                    onClick={() => toggleFavorite(toolSlug(tool))}
                                    aria-label={`Save ${tool.title}`}
                                    className="btn-secondary pl-2.5"
                                >
                                    <ToolIcon slug={toolSlug(tool)} categoryId={tool.categoryId} size={28} />
                                    {tool.title}
                                    <Plus aria-hidden="true" weight="bold" className="size-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                    <Link href="/tools" className="link-action self-start">
                        Choose from all tools
                    </Link>
                </div>
            ) : tools.length === 0 ? (
                <p className="text-gray-600">No saved tool matches &quot;{filter}&quot;.</p>
            ) : (
                <ul ref={grid} className="grid gap-x-4 gap-y-6 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                    {tools.map((tool, index) => {
                        const slug = toolSlug(tool);
                        return (
                            <li key={slug} data-slip data-flip-id={slug}>
                                <div className="slip theme-fixed flex h-full flex-col gap-2 bg-[#fff8e6] p-4 pt-6 shadow-[0_6px_14px_rgb(10_40_70/0.2)]">
                                    <Link
                                        href={tool.href}
                                        className="flex flex-1 items-center gap-3 font-semibold text-ink underline-offset-4 hover:underline"
                                    >
                                        <ToolIcon slug={slug} categoryId={tool.categoryId} size={44} />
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

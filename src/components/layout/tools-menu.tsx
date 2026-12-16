'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { CATEGORY_COLORS, ToolIcon } from '@/components/icons/ki';
import { CATEGORIES } from '@/data/categories';
import { SHORT_NAMES, toolColumns } from '@/data/tool-groups';
import { toolSlug } from '@/lib/tool-slug';

gsap.registerPlugin(useGSAP);

interface ToolsMenuProps {
    id: string;
    open: boolean;
    panelProps: ComponentProps<'div'>;
    /** The category of the page being read, which the menu opens on. */
    activeCategory: string | undefined;
}

/** Every category as a folder with an index tab; one folder's tools show at a time. */
export function ToolsMenu({ id, open, panelProps, activeCategory }: ToolsMenuProps) {
    return (
        <div
            {...panelProps}
            id={id}
            className="fixed inset-auto top-(--below) left-1/2 m-0 w-[min(72rem,calc(100%-1.5rem))] -translate-x-1/2 overflow-visible bg-transparent p-0"
        >
            {open && <Folder activeCategory={activeCategory} />}
        </div>
    );
}

function Folder({ activeCategory }: { activeCategory: string | undefined }) {
    const [selected, setSelected] = useState(activeCategory ?? CATEGORIES[0].id);
    const tabs = useRef<HTMLDivElement>(null);
    const page = useRef<HTMLDivElement>(null);
    const columns = toolColumns(selected);

    useGSAP(
        () => {
            gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
                gsap.from('[data-row]', {
                    autoAlpha: 0,
                    y: 8,
                    duration: 0.24,
                    ease: 'power2.out',
                    stagger: { amount: 0.18 },
                    clearProps: 'all',
                });
            });
        },
        { scope: page, dependencies: [selected], revertOnUpdate: true },
    );

    function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (index + step + CATEGORIES.length) % CATEGORIES.length;
        setSelected(CATEGORIES[next].id);
        tabs.current?.querySelectorAll('button')[next]?.focus();
    }

    return (
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-end gap-1 px-4">
                <div ref={tabs} role="tablist" aria-label="Categories" className="flex flex-8 items-end gap-1">
                    {CATEGORIES.map((category, index) => (
                        <button
                            key={category.id}
                            type="button"
                            role="tab"
                            id={`tab-${category.id}`}
                            aria-selected={category.id === selected}
                            aria-controls="tools-folder"
                            tabIndex={category.id === selected ? 0 : -1}
                            onClick={() => setSelected(category.id)}
                            onKeyDown={(event) => moveTab(event, index)}
                            style={{ background: CATEGORY_COLORS[category.id] }}
                            className="h-10 flex-1 rounded-t-2xl text-sm font-semibold whitespace-nowrap text-white hover:h-11 aria-selected:h-12 aria-selected:font-bold"
                        >
                            {SHORT_NAMES[category.id] ?? category.name}
                        </button>
                    ))}
                </div>
                <Link
                    href="/tools"
                    className="flex h-10 flex-1 items-center justify-center rounded-t-2xl bg-surface text-sm font-bold whitespace-nowrap text-brand"
                >
                    All tools
                </Link>
            </div>
            <div
                ref={page}
                id="tools-folder"
                role="tabpanel"
                aria-labelledby={`tab-${selected}`}
                style={{ borderColor: CATEGORY_COLORS[selected] }}
                className="flex max-h-[calc(100dvh-var(--below)-5rem)] overflow-hidden rounded-t-lg rounded-b-3xl border-t-[6px] bg-surface px-2 py-5 shadow-lift"
            >
                {columns.map((column, index) => (
                    <div
                        key={`${selected}-${column.label ?? index}`}
                        className="flex min-w-0 flex-1 flex-col border-l border-dashed border-gray-200 px-1 first:border-l-0"
                    >
                        {column.label && (
                            <h2 className="tape-rule mb-2 ml-3 self-start text-[0.9375rem]">{column.label}</h2>
                        )}
                        <ul className="min-h-0 overflow-y-auto overscroll-contain px-2 [scrollbar-width:thin]">
                            {column.tools.map((tool) => (
                                <li key={tool.slug} data-row>
                                    <Link
                                        href={tool.href}
                                        className="flex min-h-10 items-center gap-3 rounded-lg px-2 py-1 text-[0.9375rem] font-medium text-ink hover:bg-washi-deep"
                                    >
                                        <ToolIcon slug={toolSlug(tool)} categoryId={selected} size={28} />
                                        {tool.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                ))}
            </div>
        </motion.div>
    );
}

'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRef, useState, type ComponentProps } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { FolderTabs } from '@/components/ui/folder-tabs';
import { CATEGORIES } from '@/data/categories';
import { toolColumns } from '@/data/tool-groups';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';

gsap.registerPlugin(useGSAP);

interface ToolsMenuProps {
    id: string;
    open: boolean;
    panelProps: ComponentProps<'div'>;
    /** The category of the page being read, which the menu opens on. */
    activeCategory: string | undefined;
}

/** Every category as a separate folder; the open one shows its tools below. */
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

    return (
        <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex max-h-[calc(100dvh-var(--below)-1.5rem)] flex-col overflow-hidden rounded-3xl bg-surface shadow-lift"
        >
            <div className="flex items-center gap-6 bg-washi-deep px-6 pt-4 pb-3">
                <FolderTabs
                    selected={selected}
                    onSelect={setSelected}
                    panelId="tools-folder"
                    size="small"
                    className="flex-1 grid-cols-8 gap-3"
                />
                <Link href="/tools" className="link-action shrink-0">
                    All {TOOLS.length} tools
                </Link>
            </div>
            <div
                ref={page}
                id="tools-folder"
                role="tabpanel"
                aria-labelledby={`tools-folder-${selected}`}
                className="flex min-h-0 px-2 py-5"
            >
                {columns.map((column, index) => (
                    <div
                        key={`${selected}-${column.label ?? index}`}
                        className="flex min-w-0 flex-1 flex-col border-l border-dashed border-gray-200 px-1 first:border-l-0"
                    >
                        {column.label && <h2 className="mb-1.5 ml-4 font-semibold text-gray-600">{column.label}</h2>}
                        <ul className="min-h-0 overflow-y-auto overscroll-contain px-2 [scrollbar-width:thin]">
                            {column.tools.map((tool) => (
                                <li key={tool.slug} data-row>
                                    <Link
                                        href={tool.href}
                                        className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-1 text-[0.9375rem] font-medium text-ink hover:bg-washi-deep"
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

'use client';

import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { SectionHead } from '@/components/shared/section-head';
import { ToolLink } from '@/components/shared/tool-link';
import { GrowBox } from '@/components/shared/grow-box';
import { FolderTabs } from '@/components/ui/folder-tabs';
import { CATEGORIES } from '@/data/categories';
import { TOOLS } from '@/data/tools';

const SHOWN = 12;
const PANEL = 'home-folder';

/** The eight categories as folders. Opening one lays its first tools on a sheet of paper. */
export function FolderShelf() {
    const [selected, setSelected] = useState(CATEGORIES[0].id);
    const category = CATEGORIES.find((item) => item.id === selected) ?? CATEGORIES[0];
    const tools = TOOLS.filter((tool) => tool.categoryId === selected).slice(0, SHOWN);

    return (
        <section aria-labelledby="folders" className="mx-auto w-full max-w-[74rem] px-4 pt-20 sm:px-8 sm:pt-24">
            <SectionHead id="folders" title="Or open a folder" />
            <FolderTabs
                selected={selected}
                onSelect={setSelected}
                panelId={PANEL}
                className="mt-6 grid-cols-4 gap-x-4 gap-y-6 lg:grid-cols-8 lg:gap-x-6"
            />
            <div className="paper mt-6">
                <div
                    id={PANEL}
                    role="tabpanel"
                    aria-labelledby={`${PANEL}-${selected}`}
                    className="paper-sheet bg-surface"
                >
                    <GrowBox>
                        <AnimatePresence mode="popLayout" initial={false}>
                            <motion.div
                                key={selected}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.24, ease: 'easeOut' }}
                                className="px-3 py-6 sm:px-6 sm:py-7"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-3 pr-8 pb-3">
                                    <div>
                                        <h3 className="text-xl font-semibold text-ink">{category.name}</h3>
                                        <p className="text-gray-600">{category.description}</p>
                                    </div>
                                    <Link href={`/tools#${category.id}`} className="link-action">
                                        All {category.toolCount} in {category.name}
                                    </Link>
                                </div>
                                <ul className="grid grid-cols-1 gap-x-3 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3">
                                    {tools.map((tool, index) => (
                                        <li key={tool.slug} className={index >= 6 ? 'max-sm:hidden' : undefined}>
                                            <ToolLink tool={tool} />
                                        </li>
                                    ))}
                                </ul>
                            </motion.div>
                        </AnimatePresence>
                    </GrowBox>
                </div>
            </div>
        </section>
    );
}

'use client';

import { GithubLogo } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import Link from 'next/link';
import type { ComponentProps } from 'react';
import { ThemePicker } from '@/components/layout/theme-picker';
import { FolderArt } from '@/components/ui/folder-art';
import { CATEGORIES } from '@/data/categories';
import { REPO_URL } from '@/data/site';
import { SHORT_NAMES } from '@/data/tool-groups';
import { FeedbackDialog } from '@/features/feedback/components/feedback-dialog';
import { openModelsDrawer } from '@/lib/models-drawer';

const ROW =
    'flex min-h-12 w-full items-center gap-2 border-t border-dashed border-gray-200 px-1 font-semibold text-ink';

interface MobileMenuProps {
    id: string;
    open: boolean;
    panelProps: ComponentProps<'div'>;
    close: () => void;
}

/** A torn sheet with the categories as folders. Stays mounted so the feedback form can outlive it. */
export function MobileMenu({ id, open, panelProps, close }: MobileMenuProps) {
    return (
        <div
            {...panelProps}
            id={id}
            className="menu-sheet fixed inset-x-0 top-(--below) bottom-0 m-0 h-auto max-h-none w-full max-w-none overflow-y-auto bg-surface px-4 pt-9 pb-8 text-ink"
        >
            <motion.nav
                aria-label="Mobile"
                initial={false}
                animate={{ opacity: open ? 1 : 0, y: open ? 0 : 16 }}
                className="mx-auto max-w-xl"
            >
                <h2 className="mb-2 font-semibold text-gray-600">Folders</h2>
                <ul className="mb-5 grid grid-cols-2 gap-1">
                    {CATEGORIES.map((category) => (
                        <li key={category.id}>
                            <Link
                                href={`/tools#${category.id}`}
                                onClick={close}
                                className="folder-link flex min-h-16 items-center gap-2.5 rounded-xl px-2 py-1.5 active:bg-washi-deep"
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
                <Link href="/my-desk" onClick={close} className={ROW}>
                    My desk
                </Link>
                <Link href="/how-it-works" onClick={close} className={ROW}>
                    How it works
                </Link>
                <button
                    type="button"
                    onClick={() => {
                        close();
                        openModelsDrawer();
                    }}
                    className={ROW}
                >
                    Models on this device
                </button>
                <Link href="/tools" onClick={close} className={ROW}>
                    All tools
                </Link>
                <FeedbackDialog className={ROW} onTrigger={close} />
                <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={ROW}>
                    <GithubLogo aria-hidden="true" weight="fill" className="size-5" />
                    Star on GitHub
                </a>
                <div className="mt-5">
                    <ThemePicker />
                </div>
            </motion.nav>
        </div>
    );
}

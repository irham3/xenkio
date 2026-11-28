'use client';

import { CaretDown, ListBullets, MagnifyingGlass, X } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { XenkioLogo } from '@/components/ui/xenkio-logo';
import { CATEGORIES, getCategoryById } from '@/data/categories';
import { TOOLS } from '@/data/tools';
import { FeedbackPopover } from '@/features/feedback/components/feedback-popover';
import { toolSlug } from '@/lib/tool-slug';

const SearchModal = dynamic(() => import('./search-modal').then((mod) => mod.SearchModal), { ssr: false });

const MENU = [
    { id: 'documents', label: 'Documents' },
    { id: 'media-images', label: 'Images' },
    { id: 'developer-tools', label: 'Developer' },
];
const MORE = CATEGORIES.filter((category) => !MENU.some((item) => item.id === category.id));
const PANEL = 'absolute left-1/2 top-full z-50 mt-3 max-h-[70vh] -translate-x-1/2 overflow-y-auto rounded-3xl border border-gray-200 bg-white p-3 shadow-lift';

function ToolMenu({ categoryId }: { categoryId: string }) {
    const category = getCategoryById(categoryId);
    return (
        <>
            <ul className="grid w-[34rem] grid-cols-2 gap-1">
                {TOOLS.filter((tool) => tool.categoryId === categoryId).map((tool) => (
                    <li key={tool.id}>
                        <Link href={tool.href} className="flex items-center gap-3 rounded-xl p-2 text-sm font-medium text-ink hover:bg-primary-50">
                            <ToolIcon slug={toolSlug(tool)} categoryId={categoryId} size={32} />
                            {tool.title}
                        </Link>
                    </li>
                ))}
            </ul>
            <Link href={`/tools#${categoryId}`} className="block px-2 pb-1 pt-3 text-sm font-semibold text-primary-800">
                See all in {category?.name}
            </Link>
        </>
    );
}

function MoreMenu() {
    return (
        <ul className="w-64">
            {MORE.map((category) => (
                <li key={category.id}>
                    <Link href={`/tools#${category.id}`} className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-primary-50">
                        {category.name}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

export function Navbar() {
    const pathname = usePathname();
    const [openMenu, setOpenMenu] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [seenPath, setSeenPath] = useState(pathname);

    // Close every menu when the route changes.
    if (seenPath !== pathname) {
        setSeenPath(pathname);
        setOpenMenu(null);
        setMobileOpen(false);
    }

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
                event.preventDefault();
                setSearchOpen((open) => !open);
            }
            if (event.key === 'Escape') setOpenMenu(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <header className="sticky top-0 z-50 h-24 px-3 pt-5 sm:px-8">
            <div className="relative mx-auto flex h-[4.25rem] max-w-[72rem] items-center justify-between gap-4 rounded-full bg-white pl-5 pr-3 shadow-lift xl:grid xl:grid-cols-[1fr_auto_1fr]">
                <Link href="/" className="flex items-center gap-2.5 justify-self-start">
                    <XenkioLogo className="size-7 text-primary" />
                    <span className="text-[1.375rem] font-semibold tracking-tight text-ink">Xenkio</span>
                </Link>

                <nav aria-label="Main" className="hidden xl:block">
                    <ul className="flex items-center gap-1">
                        {[...MENU, { id: 'more', label: 'More' }].map((item) => (
                            <li
                                key={item.id}
                                className="relative"
                                onMouseEnter={() => setOpenMenu(item.id)}
                                onMouseLeave={() => setOpenMenu(null)}
                                onBlur={(event) => {
                                    if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
                                }}
                            >
                                <button
                                    type="button"
                                    aria-expanded={openMenu === item.id}
                                    onClick={() => setOpenMenu(openMenu === item.id ? null : item.id)}
                                    className="flex h-11 items-center gap-1.5 rounded-full px-4 text-[0.9375rem] font-medium text-ink hover:bg-washi-deep aria-expanded:bg-washi-deep"
                                >
                                    {item.label}
                                    <CaretDown aria-hidden="true" className="size-3.5" />
                                </button>
                                <AnimatePresence>
                                    {openMenu === item.id && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -6 }}
                                            transition={{ duration: 0.16 }}
                                            // Bridges the gap so the pointer can travel into the panel.
                                            className="before:absolute before:-top-3 before:h-3 before:w-full"
                                        >
                                            <div className={PANEL}>{item.id === 'more' ? <MoreMenu /> : <ToolMenu categoryId={item.id} />}</div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </li>
                        ))}
                        <li>
                            <Link href="/how-it-works" className="flex h-11 items-center rounded-full px-4 text-[0.9375rem] font-medium text-ink hover:bg-washi-deep">
                                How it works
                            </Link>
                        </li>
                    </ul>
                </nav>

                <div className="flex items-center gap-2 justify-self-end">
                    <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search tools" className="flex h-11 items-center gap-2 rounded-full bg-washi-deep px-3.5 text-sm text-gray-700 hover:bg-primary-100">
                        <MagnifyingGlass aria-hidden="true" weight="bold" className="size-4 text-primary" />
                        <kbd className="hidden font-mono text-xs sm:inline">⌘K</kbd>
                    </button>
                    <FeedbackPopover />
                    <Link href="/tools" className="hidden h-11 items-center whitespace-nowrap rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-primary-900 sm:flex">
                        All {TOOLS.length} tools
                    </Link>
                    <button type="button" onClick={() => setMobileOpen((open) => !open)} aria-expanded={mobileOpen} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep xl:hidden">
                        {mobileOpen ? <X className="size-6" /> : <ListBullets className="size-6" />}
                    </button>
                </div>

                <AnimatePresence>
                    {mobileOpen && (
                        <motion.nav
                            aria-label="Mobile"
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.18 }}
                            className="absolute inset-x-0 top-full mt-3 max-h-[70vh] overflow-y-auto rounded-3xl border border-gray-200 bg-white p-3 shadow-lift xl:hidden"
                        >
                            <ul className="grid gap-1 sm:grid-cols-2">
                                {[...CATEGORIES.map((category) => ({ href: `/tools#${category.id}`, label: category.name })), { href: '/how-it-works', label: 'How it works' }, { href: '/tools', label: 'All tools' }].map((link) => (
                                    <li key={link.href}>
                                        <Link href={link.href} onClick={() => setMobileOpen(false)} className="flex min-h-12 items-center rounded-xl px-4 font-medium text-ink hover:bg-primary-50">
                                            {link.label}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </motion.nav>
                    )}
                </AnimatePresence>
            </div>
            <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        </header>
    );
}

'use client';

import { CaretDown, GithubLogo, ListBullets, MagnifyingGlass, X } from '@phosphor-icons/react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, type Variants } from 'motion/react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { XenkioLogo } from '@/components/ui/xenkio-logo';
import { CATEGORIES, getCategoryById } from '@/data/categories';
import { REPO_URL } from '@/data/site';
import { TOOLS } from '@/data/tools';
import { FeedbackDialog } from '@/features/feedback/components/feedback-dialog';
import { toolSlug } from '@/lib/tool-slug';

const SearchModal = dynamic(() => import('./search-modal').then((mod) => mod.SearchModal), { ssr: false });

const MENU = [
    { id: 'documents', label: 'Documents' },
    { id: 'media-images', label: 'Images' },
    { id: 'developer-tools', label: 'Developer' },
];
const MORE = CATEGORIES.filter((category) => !MENU.some((item) => item.id === category.id));
const PANEL =
    'absolute left-1/2 top-full z-50 mt-3 max-h-[70vh] -translate-x-1/2 overflow-y-auto rounded-3xl border border-gray-200 bg-white p-3 shadow-lift';

const SPRING = { type: 'spring', stiffness: 420, damping: 34 } as const;
// A panel opens first, then deals its entries out one by one.
const SHEET: Variants = {
    closed: { opacity: 0, y: -12, transition: { duration: 0.14 } },
    open: { opacity: 1, y: 0, transition: { ...SPRING, staggerChildren: 0.018, delayChildren: 0.03 } },
};
const ENTRY: Variants = {
    closed: { opacity: 0, y: 12 },
    open: { opacity: 1, y: 0, transition: SPRING },
};

function ToolMenu({ categoryId }: { categoryId: string }) {
    const category = getCategoryById(categoryId);
    return (
        <>
            <ul className="grid w-[34rem] grid-cols-2 gap-1">
                {TOOLS.filter((tool) => tool.categoryId === categoryId).map((tool) => (
                    <motion.li key={tool.id} variants={ENTRY}>
                        <Link
                            href={tool.href}
                            className="flex items-center gap-3 rounded-xl p-2 text-sm font-medium text-ink hover:bg-primary-50"
                        >
                            <ToolIcon slug={toolSlug(tool)} categoryId={categoryId} size={32} />
                            {tool.title}
                        </Link>
                    </motion.li>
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
                <motion.li key={category.id} variants={ENTRY}>
                    <Link
                        href={`/tools#${category.id}`}
                        className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink hover:bg-primary-50"
                    >
                        {category.name}
                    </Link>
                </motion.li>
            ))}
        </ul>
    );
}

/** The highlight slides between items instead of blinking from one to the next. */
function Highlight() {
    return (
        <motion.span
            layoutId="nav-highlight"
            aria-hidden="true"
            transition={SPRING}
            className="absolute inset-0 rounded-full bg-washi-deep"
        />
    );
}

function ActiveMark() {
    return <span aria-hidden="true" className="absolute inset-x-3 bottom-1 h-0.5 rounded-full bg-primary" />;
}

export function Navbar() {
    const pathname = usePathname();
    const [openMenu, setOpenMenu] = useState<string | null>(null);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [seenPath, setSeenPath] = useState(pathname);
    const [hovered, setHovered] = useState<string | null>(null);
    const [scrolled, setScrolled] = useState(false);
    const [tuckedAway, setTuckedAway] = useState(false);
    const { scrollY } = useScroll();

    // Gets out of the way while you read down, returns as soon as you scroll up.
    useMotionValueEvent(scrollY, 'change', (y) => {
        const delta = y - (scrollY.getPrevious() ?? 0);
        setScrolled(y > 24);
        // The all-tools page keeps it: its category bar sits directly underneath.
        if (pathname === '/tools' || y < 240) setTuckedAway(false);
        else if (Math.abs(delta) > 4) setTuckedAway(delta > 0);
    });

    const shown = !tuckedAway || openMenu !== null || mobileOpen || searchOpen;
    const highlighted = openMenu ?? hovered;
    const categoryId = TOOLS.find((tool) => tool.href === pathname)?.categoryId;
    const activeItem = categoryId && (MENU.some((item) => item.id === categoryId) ? categoryId : 'more');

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
            if (event.key === 'Escape') {
                setOpenMenu(null);
                setMobileOpen(false);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <header className="site-header pointer-events-none sticky top-0 z-50 h-24 px-3 pt-5 sm:px-8">
            <motion.div
                layoutRoot
                initial={false}
                animate={{ y: shown ? 0 : -112 }}
                transition={SPRING}
                onFocus={() => setTuckedAway(false)}
                className={`pointer-events-auto relative mx-auto flex max-w-[72rem] items-center justify-between gap-4 rounded-full bg-white pl-5 pr-3 transition-[height,box-shadow] duration-300 xl:grid xl:grid-cols-[1fr_auto_1fr] ${scrolled ? 'h-14 shadow-[0_18px_40px_-18px_rgb(10_26_42/0.45)]' : 'h-[4.25rem] shadow-lift'}`}
            >
                <Link href="/" className="group flex items-center gap-2.5 justify-self-start">
                    <XenkioLogo className="size-7 text-primary transition-transform duration-500 ease-[cubic-bezier(0.2,1.6,0.4,1)] group-hover:rotate-90 motion-reduce:transition-none" />
                    <span className="text-[1.375rem] font-semibold tracking-tight text-ink">Xenkio</span>
                </Link>

                <nav aria-label="Main" className="hidden xl:block">
                    <ul className="flex items-center gap-1" onMouseLeave={() => setHovered(null)}>
                        {[...MENU, { id: 'more', label: 'More' }].map((item) => (
                            <li
                                key={item.id}
                                className="relative"
                                onMouseEnter={() => {
                                    setHovered(item.id);
                                    setOpenMenu(item.id);
                                }}
                                onMouseLeave={() => setOpenMenu(null)}
                                onBlur={(event) => {
                                    if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
                                }}
                            >
                                <button
                                    type="button"
                                    aria-expanded={openMenu === item.id}
                                    onClick={() => setOpenMenu(openMenu === item.id ? null : item.id)}
                                    className="relative flex h-11 items-center rounded-full px-3 text-[0.9375rem] font-medium text-ink"
                                >
                                    {highlighted === item.id && <Highlight />}
                                    <span className="relative flex items-center gap-1.5">
                                        {item.label}
                                        <CaretDown
                                            aria-hidden="true"
                                            className={`size-3.5 transition-transform duration-300 ${openMenu === item.id ? 'rotate-180' : ''}`}
                                        />
                                    </span>
                                    {activeItem === item.id && <ActiveMark />}
                                </button>
                                <AnimatePresence>
                                    {openMenu === item.id && (
                                        <motion.div
                                            variants={SHEET}
                                            initial="closed"
                                            animate="open"
                                            exit="closed"
                                            // Bridges the gap so the pointer can travel into the panel.
                                            className="before:absolute before:-top-3 before:h-3 before:w-full"
                                        >
                                            <div className={PANEL}>
                                                {item.id === 'more' ? <MoreMenu /> : <ToolMenu categoryId={item.id} />}
                                            </div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </li>
                        ))}
                        <li className="relative" onMouseEnter={() => setHovered('how')}>
                            <Link
                                href="/how-it-works"
                                aria-current={pathname === '/how-it-works' ? 'page' : undefined}
                                className="relative flex h-11 items-center rounded-full px-3 text-[0.9375rem] font-medium text-ink"
                            >
                                {highlighted === 'how' && <Highlight />}
                                <span className="relative">How it works</span>
                                {pathname === '/how-it-works' && <ActiveMark />}
                            </Link>
                        </li>
                    </ul>
                </nav>

                <div className="flex items-center gap-2 justify-self-end">
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        aria-label="Search tools"
                        className="flex h-11 items-center gap-2 rounded-full bg-washi-deep px-3.5 text-sm text-gray-700 hover:bg-primary-100"
                    >
                        <MagnifyingGlass aria-hidden="true" weight="bold" className="size-4 text-primary" />
                        <kbd className="hidden font-mono text-xs sm:inline">⌘K</kbd>
                    </button>
                    <a
                        href={REPO_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Star Xenkio on GitHub"
                        title="Star Xenkio on GitHub"
                        className="hidden size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep sm:flex"
                    >
                        <GithubLogo aria-hidden="true" weight="fill" className="size-6" />
                    </a>
                    <Link
                        href="/tools"
                        className="hidden h-11 items-center whitespace-nowrap rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-primary-900 sm:flex"
                    >
                        All {TOOLS.length} tools
                    </Link>
                    <button
                        type="button"
                        onClick={() => setMobileOpen((open) => !open)}
                        aria-expanded={mobileOpen}
                        aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
                        className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep xl:hidden"
                    >
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.span
                                key={mobileOpen ? 'close' : 'open'}
                                initial={{ rotate: -90, opacity: 0 }}
                                animate={{ rotate: 0, opacity: 1 }}
                                exit={{ rotate: 90, opacity: 0 }}
                                transition={{ duration: 0.12 }}
                            >
                                {mobileOpen ? <X className="size-6" /> : <ListBullets className="size-6" />}
                            </motion.span>
                        </AnimatePresence>
                    </button>
                </div>

                <AnimatePresence>
                    {mobileOpen && (
                        <motion.nav
                            aria-label="Mobile"
                            variants={SHEET}
                            initial="closed"
                            animate="open"
                            exit="closed"
                            className="absolute inset-x-0 top-full mt-3 max-h-[calc(100dvh-7.5rem)] overflow-y-auto rounded-3xl border border-gray-200 bg-white p-3 shadow-lift xl:hidden"
                        >
                            <ul className="grid gap-1 sm:grid-cols-2">
                                {[
                                    ...CATEGORIES.map((category) => ({
                                        href: `/tools#${category.id}`,
                                        label: category.name,
                                    })),
                                    { href: '/how-it-works', label: 'How it works' },
                                    { href: '/tools', label: 'All tools' },
                                ].map((link) => (
                                    <motion.li key={link.href} variants={ENTRY}>
                                        <Link
                                            href={link.href}
                                            onClick={() => setMobileOpen(false)}
                                            className="flex min-h-12 items-center rounded-xl px-4 font-medium text-ink hover:bg-primary-50"
                                        >
                                            {link.label}
                                        </Link>
                                    </motion.li>
                                ))}
                                <motion.li variants={ENTRY}>
                                    <FeedbackDialog className="flex min-h-12 w-full items-center gap-2 rounded-xl px-4 font-medium text-ink hover:bg-primary-50" />
                                </motion.li>
                                <motion.li variants={ENTRY}>
                                    <a
                                        href={REPO_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="flex min-h-12 items-center gap-2 rounded-xl px-4 font-medium text-ink hover:bg-primary-50"
                                    >
                                        <GithubLogo aria-hidden="true" weight="fill" className="size-5" />
                                        Star on GitHub
                                    </a>
                                </motion.li>
                            </ul>
                        </motion.nav>
                    )}
                </AnimatePresence>
            </motion.div>
            <div className="pointer-events-auto">
                <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
            </div>
        </header>
    );
}

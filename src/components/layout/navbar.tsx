'use client';

import { BookmarkSimple, CaretDown, Cube, ListBullets, MagnifyingGlass, X } from '@phosphor-icons/react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { MobileMenu } from '@/components/layout/mobile-menu';
import { ThemeMenu } from '@/components/layout/theme-menu';
import { ToolsMenu } from '@/components/layout/tools-menu';
import { useHoverOpen, usePopoverPanel } from '@/components/layout/use-popover-panel';
import { XenkioLogo } from '@/components/ui/xenkio-logo';
import { TOOLS } from '@/data/tools';
import { usePendingLeave } from '@/lib/leave-guard';
import { onModelsDrawer } from '@/lib/models-drawer';

const SearchModal = dynamic(() => import('./search-modal').then((mod) => mod.SearchModal), { ssr: false });

const ModelsDrawer = dynamic(() => import('./models-drawer').then((mod) => mod.ModelsDrawer), { ssr: false });

const SPRING = { type: 'spring', stiffness: 420, damping: 34 } as const;
const LINK =
    'relative h-11 items-center gap-1.5 rounded-full px-4 text-[0.9375rem] font-semibold text-ink hover:bg-washi-deep';

/** Closes every panel the bar opened: they sit in the top layer, above anything else on the page. */
function closeOverlays() {
    document.querySelectorAll<HTMLElement>('.site-header :popover-open').forEach((panel) => panel.hidePopover());
    document.querySelectorAll<HTMLDialogElement>('.search-dialog, .drawer').forEach((dialog) => dialog.close());
}

function ActiveMark() {
    return <span aria-hidden="true" className="absolute inset-x-4 bottom-1 h-0.5 rounded-full bg-primary" />;
}

export function Navbar() {
    const pathname = usePathname();
    const bar = useRef<HTMLDivElement>(null);
    const tools = usePopoverPanel(bar);
    const theme = usePopoverPanel(bar);
    const toolsHover = useHoverOpen();
    const mobile = usePopoverPanel(bar);
    const pendingLeave = usePendingLeave();
    const [searchOpen, setSearchOpen] = useState(false);
    const [modelsOpen, setModelsOpen] = useState(false);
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

    const shown = !tuckedAway || tools.open || theme.open || mobile.open || searchOpen || modelsOpen;
    // Lets what sticks under the bar move up when it is away.
    useEffect(() => {
        document.documentElement.toggleAttribute('data-nav-away', !shown);
    }, [shown]);

    const activeCategory = TOOLS.find((tool) => tool.href === pathname)?.categoryId;

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || !(event.metaKey || event.ctrlKey) || event.key !== 'k') return;
            event.preventDefault();
            setSearchOpen(true);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => onModelsDrawer(() => setModelsOpen(true)), []);

    // A tablet turned to a wide layout loses the menu button, so the sheet must not stay open.
    useEffect(() => {
        const wide = matchMedia('(min-width: 64rem)');
        wide.addEventListener('change', closeOverlays);
        return () => wide.removeEventListener('change', closeOverlays);
    }, []);

    // A new page, or a "leave this tool?" question, must not be hidden behind a panel.
    useEffect(closeOverlays, [pathname]);
    useEffect(() => {
        if (pendingLeave) closeOverlays();
    }, [pendingLeave]);

    return (
        <header className="site-header pointer-events-none sticky top-0 z-50 h-24 px-3 pt-5 sm:px-8">
            <motion.div
                ref={bar}
                initial={false}
                animate={{ y: shown ? 0 : -112 }}
                transition={SPRING}
                onFocus={() => setTuckedAway(false)}
                className={`pointer-events-auto relative mx-auto flex max-w-[72rem] items-center gap-2 rounded-full bg-surface pl-5 pr-3 transition-[height,box-shadow] duration-300 ${scrolled ? 'h-14 shadow-[0_18px_40px_-18px_rgb(10_26_42/0.45)]' : 'h-[4.25rem] shadow-lift'}`}
            >
                <Link href="/" className="group mr-auto flex items-center gap-2.5 lg:mr-4">
                    <XenkioLogo className="size-7 text-brand transition-transform duration-500 ease-[cubic-bezier(0.2,1.6,0.4,1)] group-hover:rotate-90 motion-reduce:transition-none" />
                    <span className="text-[1.375rem] font-semibold tracking-tight text-ink">Xenkio</span>
                </Link>

                <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
                    <button
                        type="button"
                        popoverTarget="tools-menu"
                        {...toolsHover.triggerProps}
                        className={`${LINK} flex`}
                    >
                        Tools
                        <CaretDown
                            weight="bold"
                            aria-hidden="true"
                            className={`size-3.5 transition-transform duration-300 ${tools.open ? 'rotate-180' : ''}`}
                        />
                        {(tools.open || activeCategory) && <ActiveMark />}
                    </button>
                    <Link
                        href="/how-it-works"
                        aria-current={pathname === '/how-it-works' ? 'page' : undefined}
                        className={`${LINK} flex`}
                    >
                        How it works
                        {pathname === '/how-it-works' && <ActiveMark />}
                    </Link>
                </nav>

                <button
                    type="button"
                    onClick={() => setSearchOpen(true)}
                    aria-label="Search tools"
                    className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full text-sm text-gray-700 lg:ml-auto lg:min-w-52 lg:justify-start lg:bg-washi-deep lg:px-4 hover:bg-primary-100"
                >
                    <MagnifyingGlass aria-hidden="true" weight="bold" className="size-5 text-brand lg:size-4" />
                    <span className="hidden lg:inline">Search tools</span>
                    <kbd className="ml-auto hidden font-mono text-xs lg:inline">⌘K</kbd>
                </button>
                <button
                    type="button"
                    onClick={() => setModelsOpen(true)}
                    aria-label="Models on this device"
                    title="Models on this device"
                    className={`${LINK} flex min-w-11 justify-center max-lg:px-0`}
                >
                    <Cube aria-hidden="true" weight="bold" className="size-5 lg:size-4" />
                    <span className="hidden lg:inline">Models</span>
                </button>
                <Link
                    href="/my-desk"
                    aria-current={pathname === '/my-desk' ? 'page' : undefined}
                    className={`${LINK} hidden lg:flex`}
                >
                    <BookmarkSimple aria-hidden="true" weight="bold" className="size-4" />
                    My desk
                    {pathname === '/my-desk' && <ActiveMark />}
                </Link>
                <ThemeMenu id="theme-menu" panelProps={theme.panelProps} />
                <button
                    type="button"
                    popoverTarget="mobile-menu"
                    aria-label={mobile.open ? 'Close menu' : 'Open menu'}
                    className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-washi-deep lg:hidden"
                >
                    {mobile.open ? (
                        <X aria-hidden="true" weight="bold" className="size-6" />
                    ) : (
                        <ListBullets aria-hidden="true" weight="bold" className="size-6" />
                    )}
                </button>

                <ToolsMenu
                    id="tools-menu"
                    open={tools.open}
                    panelProps={{ ...tools.panelProps, ...toolsHover.panelProps }}
                    activeCategory={activeCategory}
                />
                <MobileMenu id="mobile-menu" open={mobile.open} panelProps={mobile.panelProps} close={closeOverlays} />
            </motion.div>
            {modelsOpen && (
                <div className="pointer-events-auto">
                    <ModelsDrawer onClose={() => setModelsOpen(false)} />
                </div>
            )}
            {searchOpen && (
                <div className="pointer-events-auto">
                    <SearchModal onClose={() => setSearchOpen(false)} />
                </div>
            )}
        </header>
    );
}

'use client';

import { MotionConfig } from 'motion/react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Toaster } from 'sonner';
import { Analytics } from '@/components/analytics';
import { ScrollTop } from '@/components/layout/scroll-top';
import { RouteTransition } from '@/components/motion/route-transition';
import { StarInvite } from '@/components/star-invite';
import { TooltipProvider } from '@/components/ui/tooltip';
import { followSystemTheme, useIsDark } from '@/lib/theme';

const SmoothScroll = dynamic(() => import('@/components/layout/smooth-scroll').then((mod) => mod.SmoothScroll), {
    ssr: false,
});

// Smooth scroll is for the browsing pages. Tool pages skip Lenis and GSAP so they load lighter.
const SMOOTH_SCROLL_PATHS = new Set(['/', '/tools', '/how-it-works']);

export function Providers({ children }: { children: React.ReactNode }) {
    const dark = useIsDark();
    const smoothScroll = SMOOTH_SCROLL_PATHS.has(usePathname());
    useEffect(followSystemTheme, []);
    return (
        <MotionConfig reducedMotion="user">
            <TooltipProvider>
                <Analytics />
                <StarInvite />
                {smoothScroll && <SmoothScroll />}
                <RouteTransition>{children}</RouteTransition>
                <ScrollTop />
                <Toaster position="bottom-center" richColors theme={dark ? 'dark' : 'light'} />
            </TooltipProvider>
        </MotionConfig>
    );
}

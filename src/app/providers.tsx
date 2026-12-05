'use client';

import { MotionConfig } from 'motion/react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { Toaster } from 'sonner';
import { Analytics } from '@/components/analytics';
import { ScrollTop } from '@/components/layout/scroll-top';
import { RouteTransition } from '@/components/motion/route-transition';
import { TooltipProvider } from '@/components/ui/tooltip';

const SmoothScroll = dynamic(
    () => import('@/components/layout/smooth-scroll').then((mod) => mod.SmoothScroll),
    { ssr: false },
);

/** Smooth scroll is reserved for browsing/marketing pages so interactive tools stay snappy. */
function useSmoothScrollEnabled() {
    const pathname = usePathname();
    return pathname === '/' || pathname === '/tools' || pathname === '/how-it-works';
}

export function Providers({ children }: { children: React.ReactNode }) {
    const smoothScrollEnabled = useSmoothScrollEnabled();

    return (
        <MotionConfig reducedMotion="user">
            <TooltipProvider>
                <Analytics />
                {smoothScrollEnabled && <SmoothScroll />}
                <RouteTransition>{children}</RouteTransition>
                <ScrollTop />
                <Toaster position="top-center" richColors />
            </TooltipProvider>
        </MotionConfig>
    );
}

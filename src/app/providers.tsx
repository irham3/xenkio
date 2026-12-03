'use client';

import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { Analytics } from '@/components/analytics';
import { ScrollTop } from '@/components/layout/scroll-top';
import { SmoothScroll } from '@/components/layout/smooth-scroll';
import { RouteTransition } from '@/components/motion/route-transition';
import { TooltipProvider } from '@/components/ui/tooltip';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <MotionConfig reducedMotion="user">
            <TooltipProvider>
                <Analytics />
                <SmoothScroll />
                <RouteTransition>{children}</RouteTransition>
                <ScrollTop />
                <Toaster position="top-center" richColors />
            </TooltipProvider>
        </MotionConfig>
    );
}

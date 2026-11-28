'use client';

import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { SmoothScroll } from '@/components/layout/smooth-scroll';
import { TooltipProvider } from '@/components/ui/tooltip';

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <MotionConfig reducedMotion="user">
            <TooltipProvider>
                <SmoothScroll />
                {children}
                <Toaster position="top-center" richColors />
            </TooltipProvider>
        </MotionConfig>
    );
}

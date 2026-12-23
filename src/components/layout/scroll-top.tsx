'use client';

import { ArrowUp } from '@phosphor-icons/react';
import { useLenis } from 'lenis/react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { useState } from 'react';

/** Back to top, ringed by how far down the page you are. */
export function ScrollTop() {
    const lenis = useLenis();
    const { scrollY, scrollYProgress } = useScroll();
    const progress = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });
    const [visible, setVisible] = useState(false);
    useMotionValueEvent(scrollY, 'change', (y) => setVisible(y > 700));

    return (
        <AnimatePresence>
            {visible && (
                <motion.button
                    type="button"
                    aria-label="Back to top"
                    onClick={() => (lenis ? lenis.scrollTo(0) : window.scrollTo({ top: 0 }))}
                    initial={{ opacity: 0, scale: 0.6, y: 24 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.6, y: 24 }}
                    whileHover={{ y: -4 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                    // Above the action a tool keeps at the bottom edge of a phone
                    className="fixed bottom-5 right-5 z-40 max-[54rem]:in-[body:has(.tool-action)]:bottom-24 flex size-14 items-center justify-center rounded-full bg-surface text-ink shadow-lift print:hidden"
                >
                    <svg viewBox="0 0 56 56" aria-hidden="true" className="absolute inset-0 -rotate-90">
                        <motion.circle
                            cx="28"
                            cy="28"
                            r="26"
                            fill="none"
                            strokeWidth="3"
                            strokeLinecap="round"
                            className="stroke-primary"
                            style={{ pathLength: progress }}
                        />
                    </svg>
                    <ArrowUp weight="bold" className="size-5" />
                </motion.button>
            )}
        </AnimatePresence>
    );
}

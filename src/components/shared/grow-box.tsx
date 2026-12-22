'use client';

import { motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/** A box that eases to the height of whatever is inside it now, so swapped content never jumps the page. */
export function GrowBox({ children, className }: { children: ReactNode; className?: string }) {
    const inner = useRef<HTMLDivElement>(null);
    const [height, setHeight] = useState<number | 'auto'>('auto');

    useEffect(() => {
        const element = inner.current;
        if (!element) return;
        const observer = new ResizeObserver(() => setHeight(element.offsetHeight));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return (
        <motion.div
            initial={false}
            animate={{ height }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
        >
            <div ref={inner} className={className}>
                {children}
            </div>
        </motion.div>
    );
}

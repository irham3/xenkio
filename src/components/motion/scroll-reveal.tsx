'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Drops `[data-reveal]` descendants onto the page like paper notes as they scroll into view.
 * Anything already on screen is left alone, so there is no flash on load.
 */
export function ScrollReveal({ children, className }: { children: React.ReactNode; className?: string }) {
    const scope = useRef<HTMLDivElement>(null);
    const pathname = usePathname();

    useGSAP(
        () => {
            const media = gsap.matchMedia();
            media.add('(prefers-reduced-motion: no-preference)', () => {
                const below = gsap.utils
                    .toArray<HTMLElement>('[data-reveal]', scope.current)
                    .filter((element) => element.getBoundingClientRect().top > window.innerHeight * 0.92);
                // Opacity, not visibility: hidden items stay reachable by keyboard.
                gsap.set(below, { opacity: 0, y: 56, rotate: (index: number) => (index % 2 ? 2 : -2) });
                const show = (batch: Element[]) =>
                    gsap.to(batch, {
                        opacity: 1,
                        y: 0,
                        rotate: 0,
                        duration: 0.75,
                        ease: 'back.out(1.5)',
                        stagger: 0.07,
                        overwrite: true,
                        clearProps: 'opacity,transform,translate,rotate',
                    });
                ScrollTrigger.batch(below, { start: 'top 94%', once: true, onEnter: show });
                const onFocus = (event: FocusEvent) => {
                    const item = below.find(
                        (element) => event.target instanceof Node && element.contains(event.target),
                    );
                    if (item) show([item]);
                };
                const root = scope.current;
                root?.addEventListener('focusin', onFocus);
                return () => root?.removeEventListener('focusin', onFocus);
            });
        },
        { scope, dependencies: [pathname], revertOnUpdate: true },
    );

    return (
        <div ref={scope} className={className}>
            {children}
        </div>
    );
}

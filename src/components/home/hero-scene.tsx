'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const CLOUDS = [
    // Kept to the edges: the headline and the file slips need open sky.
    { className: 'left-[-7%] top-[35rem] hidden w-64 md:block', depth: -120 },
    { className: 'right-[-6%] top-28 hidden w-56 md:block', depth: -90 },
    { className: 'left-[-2%] top-[25rem] w-48 opacity-90 xl:hidden', depth: -60 },
    { className: 'right-[9%] top-[25rem] w-44 opacity-90 xl:hidden', depth: -150 },
];

// Back layers travel further than front ones, so the paper separates as the page leaves.
const PAPER = [
    { src: '/art/paper-back.svg', depth: 70 },
    { src: '/art/paper-mid.svg', depth: 36 },
];

export function HeroScene() {
    const scene = useRef<HTMLDivElement>(null);

    useGSAP(
        () => {
            const media = gsap.matchMedia();
            media.add('(prefers-reduced-motion: no-preference)', () => {
                const section = scene.current?.parentElement;
                if (!section) return;
                // Scroll: layers separate, the copy lifts away from the paper.
                const scroll = gsap.timeline({
                    defaults: { ease: 'none' },
                    scrollTrigger: { trigger: section, start: 'top top', end: 'bottom top', scrub: 0.4 },
                });
                gsap.utils.toArray<HTMLElement>('[data-depth]', section).forEach((layer) => {
                    scroll.to(layer, { y: Number(layer.dataset.depth) }, 0);
                });
                scroll.to(section.querySelector('[data-hero-copy]'), { y: 120, scale: 0.94, opacity: 0.25 }, 0);
            });
            media.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
                // Pointer: clouds drift against the mouse, nearer clouds further.
                const movers = gsap.utils
                    .toArray<HTMLElement>('[data-drift]', scene.current?.parentElement)
                    .map((element) => ({
                        amount: Number(element.dataset.drift),
                        x: gsap.quickTo(element, 'x', { duration: 0.9, ease: 'power3.out' }),
                        y: gsap.quickTo(element, 'y', { duration: 0.9, ease: 'power3.out' }),
                    }));
                const move = (event: PointerEvent) => {
                    const dx = event.clientX / window.innerWidth - 0.5;
                    const dy = event.clientY / window.innerHeight - 0.5;
                    movers.forEach((mover) => {
                        mover.x(dx * mover.amount);
                        mover.y(dy * mover.amount * 0.4);
                    });
                };
                window.addEventListener('pointermove', move);
                return () => window.removeEventListener('pointermove', move);
            });
        },
        { scope: scene },
    );

    return (
        <div ref={scene} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {CLOUDS.map((cloud, index) => (
                <div key={cloud.className} data-drift={cloud.depth / 2} className={`absolute ${cloud.className}`}>
                    <picture
                        className={`block ${index % 2 ? 'cloud-from-right' : 'cloud-from-left'}`}
                        style={{ animationDelay: `${index * 90}ms` }}
                    >
                        <img src="/art/cloud.svg" alt="" data-depth={cloud.depth} className="w-full" />
                    </picture>
                </div>
            ))}
            {PAPER.map((layer, index) => (
                <picture
                    key={layer.src}
                    className="paper-rise absolute inset-x-0 -bottom-0.5 block"
                    style={{ animationDelay: `${120 + index * 110}ms` }}
                >
                    <img
                        src={layer.src}
                        alt=""
                        data-depth={layer.depth}
                        className="h-56 w-full object-cover object-bottom sm:h-80 dark:brightness-[0.36] dark:saturate-125"
                    />
                </picture>
            ))}
            {/* The nearest sheet is the page itself, so it takes the page's colour in both themes. */}
            <div
                className="paper-rise absolute inset-x-0 -bottom-0.5 h-56 bg-washi [mask:url(/art/paper-front.svg)_bottom/cover_no-repeat] sm:h-80"
                style={{ animationDelay: '340ms' }}
            />
        </div>
    );
}

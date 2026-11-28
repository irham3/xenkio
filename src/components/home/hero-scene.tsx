'use client';

import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const CLOUDS = [
    { className: 'left-[2%] top-36 hidden w-80 md:block', depth: -120 },
    { className: 'right-[-3%] top-40 hidden w-72 md:block', depth: -90 },
    { className: 'left-[-2%] top-[25rem] w-48 opacity-90', depth: -60 },
    { className: 'right-[9%] top-[25rem] w-44 opacity-90', depth: -150 },
    { className: 'left-[27%] top-20 hidden w-28 opacity-75 lg:block', depth: -40 },
];

// Back layers travel further than front ones, so the paper separates as the page leaves.
const PAPER = [
    { src: '/art/paper-back.svg', depth: 70 },
    { src: '/art/paper-mid.svg', depth: 36 },
    { src: '/art/paper-front.svg', depth: 0 },
];

export function HeroScene() {
    const scene = useRef<HTMLDivElement>(null);

    useGSAP(() => {
        const media = gsap.matchMedia();
        media.add('(prefers-reduced-motion: no-preference)', () => {
            gsap.utils.toArray<HTMLElement>('[data-depth]').forEach((layer) => {
                gsap.to(layer, {
                    y: Number(layer.dataset.depth),
                    ease: 'none',
                    scrollTrigger: { trigger: scene.current, start: 'top top', end: 'bottom top', scrub: true },
                });
            });
        });
    }, { scope: scene });

    return (
        <div ref={scene} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {CLOUDS.map((cloud) => (
                <picture key={cloud.className}>
                    <img src="/art/cloud.svg" alt="" data-depth={cloud.depth} className={`absolute ${cloud.className}`} />
                </picture>
            ))}
            {PAPER.map((layer) => (
                <picture key={layer.src}>
                    <img
                        src={layer.src}
                        alt=""
                        data-depth={layer.depth}
                        className="absolute inset-x-0 -bottom-0.5 h-56 w-full object-cover object-bottom sm:h-80"
                    />
                </picture>
            ))}
        </div>
    );
}

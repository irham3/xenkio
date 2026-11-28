'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ReactLenis, useLenis, type LenisRef } from 'lenis/react';
import { useEffect, useRef } from 'react';

gsap.registerPlugin(ScrollTrigger);

function ScrollTriggerSync() {
    useLenis(ScrollTrigger.update);
    return null;
}

/** One page-level smooth scroll, advanced by the GSAP ticker so both share a frame. */
export function SmoothScroll() {
    const lenisRef = useRef<LenisRef>(null);

    useEffect(() => {
        const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
        gsap.ticker.add(update);
        gsap.ticker.lagSmoothing(0);
        return () => gsap.ticker.remove(update);
    }, []);

    return (
        <ReactLenis
            root
            ref={lenisRef}
            options={{
                autoRaf: false,
                allowNestedScroll: true,
                autoToggle: true,
                stopInertiaOnNavigate: true,
                anchors: { offset: -96 },
            }}
        >
            <ScrollTriggerSync />
        </ReactLenis>
    );
}

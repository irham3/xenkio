'use client';

import { useId } from 'react';
import { SAMPLE_PHOTO, SceneTag, Snap } from '@/components/tools/start-scene';

const PAINTS = ['#1f64c8', '#7fb4e8', '#d7261e', '#f2e8d5'];

/** A grey print with colour brushed back over part of it, and the paints beside it. */
export function ColorizePhotoScene() {
    const id = useId();
    return (
        <>
            <Snap
                className="top-[5%] left-[14%] w-[64%] md:left-[4%] md:w-[84%] -rotate-3"
                photoClassName="object-bottom grayscale"
            >
                <svg viewBox="0 0 400 300" className="absolute inset-0 size-full">
                    <mask id={id}>
                        <path
                            d="M-20 250 L190 190 L60 300 L300 185 L170 310 L420 215"
                            fill="none"
                            stroke="#fff"
                            strokeWidth="80"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </mask>
                    <image
                        href={SAMPLE_PHOTO}
                        width="400"
                        height="300"
                        preserveAspectRatio="xMidYMax slice"
                        mask={`url(#${id})`}
                    />
                </svg>
            </Snap>
            {PAINTS.map((color, index) => (
                <span
                    key={color}
                    style={{ top: `${12 + index * 17}%`, right: `${index % 2 ? 1 : 5}%`, background: color }}
                    className="theme-fixed absolute block size-12 rounded-full border-4 border-white shadow-[0_6px_14px_rgb(10_40_70/0.28)]"
                />
            ))}
            <SceneTag className="bottom-[4%] left-[10%] rotate-2">Grey to colour</SceneTag>
        </>
    );
}

'use client';

import { useId } from 'react';
import { SAMPLE_PHOTO, SceneTag, Snap } from '@/components/tools/start-scene';

/** One photo split down the middle: coarse blocks on the left, the sharp picture on the right. */
export function ImageUpscalerScene() {
    const id = useId();
    return (
        <>
            <Snap
                className="top-[7%] left-[16%] w-[68%] md:left-[5%] md:w-[90%] rotate-2"
                tape="blue"
                photoClassName="object-top"
            >
                <svg viewBox="0 0 400 300" preserveAspectRatio="none" className="absolute inset-0 size-full">
                    <filter id={id} x="0" y="0" width="400" height="300" filterUnits="userSpaceOnUse">
                        <feFlood x="5" y="5" width="1" height="1" />
                        <feComposite width="11" height="11" />
                        <feTile result="grid" />
                        <feComposite in="SourceGraphic" in2="grid" operator="in" />
                        <feMorphology operator="dilate" radius="5" />
                    </filter>
                    <clipPath id={`${id}-half`}>
                        <rect width="225" height="300" />
                    </clipPath>
                    <g clipPath={`url(#${id}-half)`}>
                        <image
                            href={SAMPLE_PHOTO}
                            width="400"
                            height="300"
                            preserveAspectRatio="xMidYMin slice"
                            filter={`url(#${id})`}
                        />
                    </g>
                    <path d="M225 0 V300" stroke="#fff" strokeWidth="4" />
                </svg>
            </Snap>
            <SceneTag className="bottom-[3%] left-[6%] -rotate-3">Small</SceneTag>
            <SceneTag className="right-[6%] bottom-[3%] rotate-3">Larger and sharper</SceneTag>
        </>
    );
}

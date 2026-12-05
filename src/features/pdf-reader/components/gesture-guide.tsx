'use client';

import { useEffect, useRef } from 'react';
import { X, CaretLeft, CaretRight, HandPalm, Lightbulb, Ruler } from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';

interface GestureGuideProps {
    onClose: () => void;
}

export function GestureGuide({ onClose }: GestureGuideProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    // A modal dialog brings focus handling and Escape with it.
    useEffect(() => {
        dialogRef.current?.showModal();
    }, []);

    return (
        <dialog
            ref={dialogRef}
            onClose={onClose}
            aria-labelledby="gesture-guide-title"
            className="m-auto w-[calc(100%-2rem)] max-w-lg bg-transparent p-0 backdrop:bg-black/60"
        >
            <div className="relative max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white shadow-lift">
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute right-3 top-3 z-10 flex size-11 items-center justify-center rounded-full bg-washi-deep text-gray-700 transition-colors hover:text-ink"
                    aria-label="Close guide"
                >
                    <X className="w-4 h-4" weight="duotone" />
                </button>

                {/* Header */}
                <div className="px-6 pt-6 pb-4">
                    <h2 id="gesture-guide-title" className="pr-12 text-xl font-semibold text-ink">
                        How to navigate with gestures
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                        Hold your hand up to the camera and swipe to flip pages
                    </p>
                </div>

                {/* Animated Hand Guide */}
                <div className="px-6 pb-2">
                    <div className="grid grid-cols-2 gap-4">
                        {/* Swipe Left → Next Page */}
                        <div className="relative flex flex-col items-center p-5 rounded-xl bg-gray-50 border border-gray-200 overflow-hidden">
                            <div className="relative w-full h-28 flex items-center justify-center mb-3">
                                {/* Background arrow hint */}
                                <div className="absolute inset-0 flex items-center justify-center opacity-[0.06]">
                                    <CaretRight className="w-24 h-24" weight="duotone" />
                                </div>
                                {/* Animated hand SVG */}
                                <svg viewBox="0 0 120 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                                    {/* Trail effect */}
                                    <line
                                        x1="25"
                                        y1="50"
                                        x2="95"
                                        y2="50"
                                        stroke="#0278B8"
                                        strokeWidth="2"
                                        strokeDasharray="4 4"
                                        opacity="0.3"
                                    />
                                    <circle cx="25" cy="50" r="4" fill="#0278B8" opacity="0.2" />
                                    <circle cx="95" cy="50" r="4" fill="#0278B8" opacity="0.4" />
                                    {/* Arrow at end */}
                                    <polygon points="90,44 100,50 90,56" fill="#0278B8" opacity="0.5" />
                                    {/* Animated Hand */}
                                    <g className="animate-swipe-right">
                                        {/* Palm */}
                                        <rect
                                            x="-16"
                                            y="-20"
                                            width="32"
                                            height="28"
                                            rx="6"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1.5"
                                        />
                                        {/* Fingers */}
                                        <rect
                                            x="-14"
                                            y="-38"
                                            width="7"
                                            height="22"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        <rect
                                            x="-5"
                                            y="-42"
                                            width="7"
                                            height="26"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        <rect
                                            x="4"
                                            y="-40"
                                            width="7"
                                            height="24"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        <rect
                                            x="13"
                                            y="-36"
                                            width="6"
                                            height="20"
                                            rx="3"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        {/* Thumb */}
                                        <rect
                                            x="-24"
                                            y="-14"
                                            width="14"
                                            height="7"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                    </g>
                                </svg>
                            </div>
                            <div className="text-center">
                                <div className="flex items-center justify-center gap-1.5 mb-1">
                                    <span className="text-sm font-semibold text-ink">Swipe right</span>
                                    <CaretRight className="w-4 h-4 text-primary" weight="duotone" />
                                </div>
                                <p className="text-xs text-gray-600 leading-snug">Next page</p>
                            </div>
                        </div>

                        {/* Swipe Right → Previous Page */}
                        <div className="relative flex flex-col items-center p-5 rounded-xl bg-gray-50 border border-gray-200 overflow-hidden">
                            <div className="relative w-full h-28 flex items-center justify-center mb-3">
                                {/* Background arrow hint */}
                                <div className="absolute inset-0 flex items-center justify-center opacity-[0.06]">
                                    <CaretLeft className="w-24 h-24" weight="duotone" />
                                </div>
                                {/* Animated hand SVG */}
                                <svg viewBox="0 0 120 100" className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
                                    {/* Trail effect */}
                                    <line
                                        x1="95"
                                        y1="50"
                                        x2="25"
                                        y2="50"
                                        stroke="#0278B8"
                                        strokeWidth="2"
                                        strokeDasharray="4 4"
                                        opacity="0.3"
                                    />
                                    <circle cx="95" cy="50" r="4" fill="#0278B8" opacity="0.2" />
                                    <circle cx="25" cy="50" r="4" fill="#0278B8" opacity="0.4" />
                                    {/* Arrow at end */}
                                    <polygon points="30,44 20,50 30,56" fill="#0278B8" opacity="0.5" />
                                    {/* Animated Hand */}
                                    <g className="animate-swipe-left">
                                        {/* Palm */}
                                        <rect
                                            x="-16"
                                            y="-20"
                                            width="32"
                                            height="28"
                                            rx="6"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1.5"
                                        />
                                        {/* Fingers */}
                                        <rect
                                            x="-14"
                                            y="-38"
                                            width="7"
                                            height="22"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        <rect
                                            x="-5"
                                            y="-42"
                                            width="7"
                                            height="26"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        <rect
                                            x="4"
                                            y="-40"
                                            width="7"
                                            height="24"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        <rect
                                            x="13"
                                            y="-36"
                                            width="6"
                                            height="20"
                                            rx="3"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                        {/* Thumb */}
                                        <rect
                                            x="-24"
                                            y="-14"
                                            width="14"
                                            height="7"
                                            rx="3.5"
                                            fill="#f5d0a9"
                                            stroke="#d4a574"
                                            strokeWidth="1"
                                        />
                                    </g>
                                </svg>
                            </div>
                            <div className="text-center">
                                <div className="flex items-center justify-center gap-1.5 mb-1">
                                    <CaretLeft className="w-4 h-4 text-primary" weight="duotone" />
                                    <span className="text-sm font-semibold text-ink">Swipe left</span>
                                </div>
                                <p className="text-xs text-gray-600 leading-snug">Previous page</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tips Section */}
                <div className="px-6 py-4">
                    <div className="grid gap-2 sm:grid-cols-3">
                        <TipCard
                            icon={Lightbulb}
                            title="Good lighting"
                            description="Ensure your face and hand are well-lit"
                        />
                        <TipCard icon={Ruler} title="Arm distance" description="Keep hand 30-60 cm from the camera" />
                        <TipCard icon={HandPalm} title="Open palm" description="Spread fingers for best detection" />
                    </div>
                </div>

                {/* CTA */}
                <div className="px-6 pb-6">
                    <button onClick={onClose} className="btn-primary w-full text-sm">
                        Start detecting
                    </button>
                </div>

                {/* Animation styles */}
                <style jsx>{`
                    @keyframes swipeRight {
                        0% {
                            transform: translate(30px, 50px);
                            opacity: 0.3;
                        }
                        15% {
                            opacity: 1;
                        }
                        70% {
                            opacity: 1;
                        }
                        85% {
                            transform: translate(90px, 50px);
                            opacity: 0.3;
                        }
                        100% {
                            transform: translate(90px, 50px);
                            opacity: 0;
                        }
                    }
                    @keyframes swipeLeft {
                        0% {
                            transform: translate(90px, 50px);
                            opacity: 0.3;
                        }
                        15% {
                            opacity: 1;
                        }
                        70% {
                            opacity: 1;
                        }
                        85% {
                            transform: translate(30px, 50px);
                            opacity: 0.3;
                        }
                        100% {
                            transform: translate(30px, 50px);
                            opacity: 0;
                        }
                    }
                    :global(.animate-swipe-right) {
                        animation: swipeRight 2s ease-in-out infinite;
                    }
                    :global(.animate-swipe-left) {
                        animation: swipeLeft 2s ease-in-out 0.5s infinite;
                    }
                    @media (prefers-reduced-motion: reduce) {
                        :global(.animate-swipe-right),
                        :global(.animate-swipe-left) {
                            animation: none;
                            transform: translate(60px, 50px);
                        }
                    }
                `}</style>
            </div>
        </dialog>
    );
}

function TipCard({ icon: TipIcon, title, description }: { icon: Icon; title: string; description: string }) {
    return (
        <div className="flex flex-col items-center text-center p-3 rounded-xl bg-gray-50 border border-gray-200">
            <TipIcon className="w-5 h-5 mb-1.5 text-primary" weight="duotone" />
            <h3 className="text-xs font-semibold text-ink mb-0.5">{title}</h3>
            <p className="text-xs text-gray-600 leading-snug">{description}</p>
        </div>
    );
}

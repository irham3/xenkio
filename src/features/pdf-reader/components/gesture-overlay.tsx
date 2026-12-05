'use client';

import { useState } from 'react';
import { CaretLeft, CaretRight, VideoCamera, WifiHigh, Eye, EyeSlash } from '@phosphor-icons/react/dist/ssr';
import type { GestureDirection } from '../types';

interface GestureOverlayProps {
    videoRef: React.RefObject<HTMLVideoElement | null>;
    isActive: boolean;
    isHandDetected: boolean;
    lowLightWarning: boolean;
    isModelLoading: boolean;
    gestureDirection: GestureDirection;
}

export function GestureOverlay({
    videoRef,
    isActive,
    isHandDetected,
    lowLightWarning,
    isModelLoading,
    gestureDirection,
}: GestureOverlayProps) {
    const [showCamera, setShowCamera] = useState(false);

    if (!isActive && !isModelLoading) return null;

    return (
        <>
            {/* Video element — visible when showCamera is true, hidden otherwise */}
            <div
                className={
                    showCamera && isActive
                        ? 'fixed bottom-28 left-6 z-50'
                        : 'fixed opacity-0 pointer-events-none w-0 h-0 overflow-hidden'
                }
            >
                <div className="relative rounded-2xl overflow-hidden shadow-lift border-2 border-white/80 bg-black">
                    {/* Camera Feed */}
                    <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-48 h-36 object-cover rounded-2xl transform scale-x-[-1]"
                    />

                    {/* Hand Detection Overlay on Camera */}
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                        <div
                            className={`
                            flex items-center gap-1.5 px-2 py-1 rounded-xl text-xs font-semibold 
                            ${isHandDetected ? 'bg-primary text-white' : 'bg-black/50 text-white/70'}
                             transition-colors duration-300
                        `}
                        >
                            <span
                                className={`w-1.5 h-1.5 rounded-full ${isHandDetected ? 'bg-surface' : 'bg-surface/40'}`}
                            />
                            {isHandDetected ? 'Detected' : 'No hand'}
                        </div>

                        {/* Hide camera button */}
                        {showCamera && (
                            <button
                                onClick={() => setShowCamera(false)}
                                className="p-2 rounded-full bg-black/50 text-white/70 hover:bg-black/70 hover:text-white transition-colors"
                                aria-label="Hide camera"
                            >
                                <EyeSlash className="w-3 h-3" weight="duotone" />
                            </button>
                        )}
                    </div>

                    {/* Low light warning banner on camera */}
                    {lowLightWarning && !isHandDetected && (
                        <div className="absolute bottom-0 left-0 right-0 px-2 py-1.5 bg-amber-500/90">
                            <p className="text-xs font-semibold text-white text-center">
                                Improve lighting for better detection
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* Status Indicator (Bottom right) */}
            <div className="fixed bottom-24 right-6 z-50 flex flex-col items-end gap-2">
                {/* Low Light Warning */}
                {isActive && lowLightWarning && !isHandDetected && !showCamera && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 rounded-xl border border-amber-100">
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        <span className="text-xs font-semibold text-amber-800">Poor visibility? Check lighting</span>
                    </div>
                )}

                <div className="flex items-center gap-2 px-3 py-2 bg-surface rounded-2xl shadow-lift border border-gray-200 transition-colors duration-300">
                    {isModelLoading ? (
                        <>
                            <div className="w-5 h-5 rounded-xl bg-amber-50 flex items-center justify-center animate-spin">
                                <WifiHigh className="w-3 h-3 text-amber-600" weight="duotone" />
                            </div>
                            <span className="text-xs font-semibold text-amber-800">Loading hand model...</span>
                        </>
                    ) : (
                        <>
                            <div className="relative">
                                <div
                                    className={`w-5 h-5 rounded-xl flex items-center justify-center transition-colors duration-300 ${isHandDetected ? 'bg-primary-100' : 'bg-gray-100'}`}
                                >
                                    <VideoCamera
                                        className={`w-3 h-3 transition-colors ${isHandDetected ? 'text-brand' : 'text-gray-500'}`}
                                        weight="duotone"
                                    />
                                </div>
                                {isHandDetected && (
                                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-primary border-2 border-white" />
                                )}
                            </div>
                            <span
                                className={`text-xs font-semibold transition-colors ${isHandDetected ? 'text-primary-900' : 'text-gray-600'}`}
                            >
                                {isHandDetected ? 'Hand detected' : 'Gesture ready'}
                            </span>

                            {/* Toggle camera preview button */}
                            <button
                                onClick={() => setShowCamera(!showCamera)}
                                className={`
                                    ml-1 flex size-11 items-center justify-center rounded-full transition-colors
                                    ${
                                        showCamera
                                            ? 'bg-solid text-white hover:bg-solid-hover'
                                            : 'bg-washi-deep text-gray-700 hover:text-ink'
                                    }
                                `}
                                aria-label={showCamera ? 'Hide camera preview' : 'Show camera preview'}
                                title={showCamera ? 'Hide camera' : 'Show camera'}
                            >
                                {showCamera ? (
                                    <Eye className="w-3 h-3" weight="duotone" />
                                ) : (
                                    <EyeSlash className="w-3 h-3" weight="duotone" />
                                )}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Fullscreen Swipe Feedback Card (mimics paper flip) */}
            {gestureDirection !== 'none' && (
                <div className="fixed inset-0 z-[100] pointer-events-none flex items-center justify-center overflow-hidden">
                    <div className="relative w-full h-full flex items-center justify-center">
                        <div
                            className={`
                                flex flex-col items-center gap-4 px-12 py-10 rounded-3xl
                                bg-solid/90 text-white shadow-lift
                            `}
                        >
                            <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center mb-2">
                                {gestureDirection === 'next' ? (
                                    <CaretRight className="w-10 h-10 animate-bounce-x" weight="duotone" />
                                ) : (
                                    <CaretLeft className="w-10 h-10 animate-bounce-x-reverse" weight="duotone" />
                                )}
                            </div>
                            <span className="text-2xl font-semibold tracking-tight">
                                {gestureDirection === 'next' ? 'Next page' : 'Previous page'}
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

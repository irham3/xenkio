'use client';

import { useEffect, useRef } from 'react';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import type { AbMode, SeparationResult } from '../types';

interface AbPreviewPlayerProps {
    result: SeparationResult;
    abMode: AbMode;
    onAbModeChange: (mode: AbMode) => void;
    strength: number;
    onStrengthChange: (strength: number) => void;
}

function getAudioContextCtor(): typeof AudioContext {
    const win = window as Window & { webkitAudioContext?: typeof AudioContext };
    return window.AudioContext ?? win.webkitAudioContext!;
}

/**
 * Synced Web Audio GainNode A/B player: blends original and separated speech tracks
 * in real time without restarting playback.
 */
export function AbPreviewPlayer({ result, abMode, onAbModeChange, strength, onStrengthChange }: AbPreviewPlayerProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const origGainRef = useRef<GainNode | null>(null);
    const cleanGainRef = useRef<GainNode | null>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const AudioCtx = getAudioContextCtor();
        const ctx = new AudioCtx();

        const origUrl = URL.createObjectURL(result.originalAudioWavBlob);
        const cleanUrl = URL.createObjectURL(result.cleanAudioWavBlob);
        const videoUrl = result.isVideo && result.cleanVideoBlob ? URL.createObjectURL(result.cleanVideoBlob) : null;

        const mainEl = document.createElement(result.isVideo && videoUrl ? 'video' : 'audio');
        mainEl.controls = true;
        mainEl.className = result.isVideo && videoUrl ? 'w-full max-h-80 rounded-xl bg-black' : 'w-full';
        if (mainEl instanceof HTMLVideoElement) {
            mainEl.playsInline = true;
            mainEl.muted = true; // Video element only provides visuals; audio comes from origAudio + cleanAudio GainNodes.
        }
        mainEl.src = videoUrl ?? origUrl;

        const origAudio = document.createElement('audio');
        origAudio.src = origUrl;
        origAudio.preload = 'auto';

        const cleanAudio = document.createElement('audio');
        cleanAudio.src = cleanUrl;
        cleanAudio.preload = 'auto';

        const origSrc = ctx.createMediaElementSource(origAudio);
        const cleanSrc = ctx.createMediaElementSource(cleanAudio);
        const origGain = ctx.createGain();
        const cleanGain = ctx.createGain();

        origSrc.connect(origGain);
        cleanSrc.connect(cleanGain);
        origGain.connect(ctx.destination);
        cleanGain.connect(ctx.destination);

        origGainRef.current = origGain;
        cleanGainRef.current = cleanGain;

        const syncPlay = () => {
            if (ctx.state === 'suspended') void ctx.resume();
            origAudio.currentTime = mainEl.currentTime;
            cleanAudio.currentTime = mainEl.currentTime;
            void origAudio.play().catch(() => undefined);
            void cleanAudio.play().catch(() => undefined);
        };

        const syncPause = () => {
            origAudio.pause();
            cleanAudio.pause();
        };

        const syncSeek = () => {
            origAudio.currentTime = mainEl.currentTime;
            cleanAudio.currentTime = mainEl.currentTime;
        };

        const syncRate = () => {
            origAudio.playbackRate = mainEl.playbackRate;
            cleanAudio.playbackRate = mainEl.playbackRate;
        };

        mainEl.addEventListener('play', syncPlay);
        mainEl.addEventListener('pause', syncPause);
        mainEl.addEventListener('seeking', syncSeek);
        mainEl.addEventListener('seeked', syncSeek);
        mainEl.addEventListener('ratechange', syncRate);

        container.innerHTML = '';
        container.appendChild(mainEl);

        return () => {
            mainEl.removeEventListener('play', syncPlay);
            mainEl.removeEventListener('pause', syncPause);
            mainEl.removeEventListener('seeking', syncSeek);
            mainEl.removeEventListener('seeked', syncSeek);
            mainEl.removeEventListener('ratechange', syncRate);
            origGainRef.current = null;
            cleanGainRef.current = null;
            void ctx.close().catch(() => undefined);
            URL.revokeObjectURL(origUrl);
            URL.revokeObjectURL(cleanUrl);
            if (videoUrl) URL.revokeObjectURL(videoUrl);
            container.innerHTML = '';
        };
    }, [result]);

    useEffect(() => {
        const s = strength / 100;
        if (origGainRef.current && cleanGainRef.current) {
            if (abMode === 'orig') {
                origGainRef.current.gain.value = 1;
                cleanGainRef.current.gain.value = 0;
            } else {
                origGainRef.current.gain.value = 1 - s;
                cleanGainRef.current.gain.value = s;
            }
        }
    }, [abMode, strength]);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-gray-200 bg-washi-deep p-1">
                    <button
                        type="button"
                        onClick={() => onAbModeChange('clean')}
                        className={cn(
                            'rounded-full px-4 py-1.5 text-xs font-semibold transition',
                            abMode === 'clean' ? 'bg-ink text-white shadow-xs' : 'text-gray-600 hover:text-ink',
                        )}
                    >
                        No Music ({strength}%)
                    </button>
                    <button
                        type="button"
                        onClick={() => onAbModeChange('orig')}
                        className={cn(
                            'rounded-full px-4 py-1.5 text-xs font-semibold transition',
                            abMode === 'orig' ? 'bg-ink text-white shadow-xs' : 'text-gray-600 hover:text-ink',
                        )}
                    >
                        Original
                    </button>
                </div>
                <span className="text-xs text-gray-500">
                    Processed with {result.provider.toUpperCase()} · {result.sampleRate / 1000} kHz
                </span>
            </div>

            <div ref={containerRef} className="rounded-xl border border-gray-200 bg-gray-50 p-3" />

            <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-gray-700">
                    <span>Music removal strength</span>
                    <span className="font-mono text-ink">{strength}%</span>
                </div>
                <Slider
                    value={[strength]}
                    min={0}
                    max={100}
                    step={5}
                    onValueChange={([val]) => onStrengthChange(val)}
                    aria-label="Music removal strength"
                />
                <p className="text-xs text-gray-500">
                    100% removes all detected music. Lower values (70–90%) keep a softer ambient background and sound
                    more natural on heavy mixes.
                </p>
            </div>
        </div>
    );
}

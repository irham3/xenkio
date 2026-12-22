'use client';

import { AnimationConfig } from '../types';

interface LivePreviewProps {
    config: AnimationConfig;
    previewName: string;
    isPlaying: boolean;
    animKey: number;
    togglePlay: () => void;
    handleRestart: () => void;
}

export function LivePreview({
    config,
    previewName,
    isPlaying,
    animKey,
    togglePlay,
    handleRestart,
}: LivePreviewProps): React.ReactElement {
    const previewStyle: React.CSSProperties = {
        animationName: previewName,
        animationDuration: `${config.duration}s`,
        animationTimingFunction: config.easing,
        animationDelay: `${config.delay}s`,
        animationIterationCount: config.iterations,
        animationDirection: config.direction,
        animationFillMode: config.fillMode,
        animationPlayState: isPlaying ? 'running' : 'paused',
    };

    return (
        <div className="flex w-full flex-col">
            <div className="flex min-h-64 flex-1 items-center justify-center overflow-hidden">
                <div
                    key={animKey}
                    className="flex size-28 items-center justify-center rounded-xl bg-solid font-medium text-white select-none"
                    style={previewStyle}
                >
                    Preview
                </div>
            </div>
            {/* The keyframes along the length of the animation. */}
            <div aria-hidden="true" className="relative mx-2 h-4">
                <div className="absolute inset-x-0 top-1/2 h-px bg-gray-400" />
                {config.keyframes.map((kf) => (
                    <span
                        key={kf.id}
                        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-(--color-ink)"
                        style={{ left: `${kf.offset}%` }}
                    />
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-5">
                <button type="button" onClick={togglePlay} className="btn-secondary">
                    {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button type="button" onClick={handleRestart} className="link-action">
                    Restart
                </button>
                <span className="ml-auto text-gray-600 tabular-nums">{config.duration}s</span>
            </div>
        </div>
    );
}

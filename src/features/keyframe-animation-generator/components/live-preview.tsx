'use client';

import { useMemo } from 'react';
import { Play, Pause, ArrowsClockwise } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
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
    const sortedKeyframes = useMemo(
        () => [...config.keyframes].sort((a, b) => a.offset - b.offset),
        [config.keyframes],
    );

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
        <div className="panel overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
                <span className="text-sm font-semibold text-gray-700">Live preview</span>
                <div className="flex items-center gap-2">
                    <button
                        onClick={togglePlay}
                        className={cn(
                            'flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors',
                            isPlaying
                                ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                                : 'bg-solid text-white hover:bg-solid-hover',
                        )}
                    >
                        {isPlaying ? (
                            <Pause className="w-3 h-3" weight="bold" />
                        ) : (
                            <Play className="w-3 h-3" weight="bold" />
                        )}
                        {isPlaying ? 'Pause' : 'Play'}
                    </button>
                    <button
                        onClick={handleRestart}
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 transition-colors"
                    >
                        <ArrowsClockwise className="w-3 h-3" weight="bold" />
                        Restart
                    </button>
                </div>
            </div>

            {/* Preview Canvas */}
            <div className="relative h-56 overflow-hidden flex items-center justify-center bg-[linear-gradient(45deg,#f9fafb_25%,transparent_25%),linear-gradient(-45deg,#f9fafb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#f9fafb_75%),linear-gradient(-45deg,transparent_75%,#f9fafb_75%)] bg-[length:20px_20px] bg-[0_0,0_10px,10px_-10px,-10px_0px]">
                <div
                    key={animKey}
                    className="w-20 h-20 bg-solid rounded-lg flex items-center justify-center text-white text-xs font-medium select-none"
                    style={previewStyle}
                >
                    Preview
                </div>
            </div>

            {/* Timeline indicator */}
            <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-600 flex-shrink-0">Timeline</span>
                    <div className="flex-1 relative h-4">
                        <div className="absolute inset-y-0 left-0 right-0 flex items-center">
                            <div className="w-full h-0.5 bg-gray-200 rounded" />
                        </div>
                        {sortedKeyframes.map((kf) => (
                            <div
                                key={kf.id}
                                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                                style={{ left: `${kf.offset}%` }}
                            >
                                <div className="w-2.5 h-2.5 rounded-full bg-gray-800 border-2 border-white" />
                            </div>
                        ))}
                    </div>
                    <span className="text-xs text-gray-600 flex-shrink-0">{config.duration}s</span>
                </div>
            </div>
        </div>
    );
}

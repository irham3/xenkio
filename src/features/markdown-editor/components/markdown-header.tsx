'use client';

import { Code, Eye, Columns, Sparkle, ArrowsOut, X } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { type ViewMode } from '../types';

interface MarkdownHeaderProps {
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
    formattedWords: string;
    formattedChars: string;
    formattedLines: string;
    onLoadSample: () => void;
    isFullscreen: boolean;
    setIsFullscreen: (val: boolean) => void;
    hideSampleButton?: boolean;
}

export function MarkdownHeader({
    viewMode,
    setViewMode,
    formattedWords,
    formattedChars,
    formattedLines,
    onLoadSample,
    isFullscreen,
    setIsFullscreen,
    hideSampleButton
}: MarkdownHeaderProps) {
    const VIEW_MODES: { id: ViewMode; name: string; icon: React.ElementType }[] = [
        { id: 'editor', name: 'Editor', icon: Code },
        { id: 'split', name: 'Split', icon: Columns },
        { id: 'preview', name: 'Preview', icon: Eye },
    ];

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 border-b border-gray-100 bg-gray-50/50 shrink-0">
            <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 p-1 bg-washi-deep rounded-full">
                    {VIEW_MODES.map(mode => (
                        <button
                            key={mode.id}
                            aria-pressed={viewMode === mode.id}
                            onClick={() => setViewMode(mode.id)}
                            className={cn(
                                "flex min-h-11 items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition cursor-pointer",
                                viewMode === mode.id
                                    ? "bg-ink text-white"
                                    : "text-gray-700 hover:bg-white"
                            )}
                        >
                            <mode.icon className="w-3.5 h-3.5" />
                            {mode.name}
                        </button>
                    ))}
                </div>

                <div className="hidden sm:flex items-center gap-3 px-3 text-xs text-gray-500 font-medium tabular-nums">
                    <span>{formattedWords} words</span>
                    <span className="text-gray-300">•</span>
                    <span>{formattedChars} chars</span>
                    <span className="text-gray-300">•</span>
                    <span>{formattedLines} lines</span>
                </div>
            </div>

            <div className="flex items-center gap-2">
                {!hideSampleButton && (
                    <button
                        onClick={onLoadSample}
                        className="px-3 min-h-11 py-1.5 text-xs font-medium text-primary-600 hover:text-primary-700 rounded-full hover:bg-primary-50 transition flex items-center gap-1 cursor-pointer"
                    >
                        <Sparkle className="w-3 h-3"  weight="duotone"/>
                        Load Sample
                    </button>
                )}
                <button
                    onClick={() => setIsFullscreen(!isFullscreen)}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-gray-700 hover:text-ink hover:bg-washi-deep transition cursor-pointer"
                    title={isFullscreen ? "Exit Fullscreen (Esc)" : "Fullscreen"}
                >
                    {isFullscreen ? <X className="w-4 h-4"  weight="duotone"/> : <ArrowsOut className="w-4 h-4"  weight="duotone"/>}
                </button>
            </div>
        </div>
    );
}

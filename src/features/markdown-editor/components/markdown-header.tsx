'use client';

import { useId } from 'react';
import { Choices } from '@/components/tools/spread';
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

const VIEW_MODES: { value: ViewMode; label: string }[] = [
    { value: 'editor', label: 'Editor' },
    { value: 'split', label: 'Split' },
    { value: 'preview', label: 'Preview' },
];

export function MarkdownHeader({
    viewMode,
    setViewMode,
    formattedWords,
    formattedChars,
    formattedLines,
    onLoadSample,
    isFullscreen,
    setIsFullscreen,
    hideSampleButton,
}: MarkdownHeaderProps) {
    const choiceName = useId();

    return (
        <div className="spread-bar">
            <Choices legend="View" name={choiceName} value={viewMode} options={VIEW_MODES} onChange={setViewMode} />
            <span className="text-gray-600 tabular-nums">
                {formattedWords} words, {formattedChars} chars, {formattedLines} lines
            </span>
            <span className="flex-1" />
            {!hideSampleButton && (
                <button type="button" onClick={onLoadSample} className="link-action">
                    Load sample
                </button>
            )}
            <button
                type="button"
                data-idle=""
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="link-action"
                title={isFullscreen ? 'Exit full screen (Esc)' : undefined}
            >
                {isFullscreen ? 'Close editor view' : 'Fill the screen'}
            </button>
        </div>
    );
}

'use client';

import { useId } from 'react';
import { DownloadRows } from '@/components/tools/download-rows';
import type { LoadingStrategy } from '../types';

interface ConverterChoiceProps {
    strategy: LoadingStrategy;
    onStrategyChange: (strategy: LoadingStrategy) => void;
}

/** Which converter runs, with the download each one needs. */
export function ConverterChoice({ strategy, onStrategyChange }: ConverterChoiceProps) {
    const id = useId();
    return (
        <div className="space-y-3 border-t border-dashed border-gray-300 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <label htmlFor={id} className="text-xl font-semibold text-ink">
                    Converter
                </label>
                <select
                    id={id}
                    value={strategy}
                    onChange={(e) => onStrategyChange(e.target.value === 'lazy' ? 'lazy' : 'preload')}
                    className="field w-full sm:w-auto"
                >
                    <option value="preload">Full: MarkItDown, needed for EPUB and ZIP</option>
                    <option value="lazy">Light: smaller download</option>
                </select>
            </div>
            <DownloadRows ids={['python-markitdown', 'python-documents']} />
        </div>
    );
}

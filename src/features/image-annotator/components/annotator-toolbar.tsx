import React from 'react';
import {
    ArrowCounterClockwise,
    ArrowClockwise,
    MagnifyingGlassPlus,
    MagnifyingGlassMinus,
} from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import type { AnnotationTool } from '../types';
import { TOOLS } from '../constants';

interface AnnotatorToolbarProps {
    activeTool: AnnotationTool;
    onSelectTool: (tool: AnnotationTool) => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
    onZoomIn: () => void;
    onZoomOut: () => void;
}

export function AnnotatorToolbar({
    activeTool,
    onSelectTool,
    onUndo,
    onRedo,
    canUndo,
    canRedo,
    onZoomIn,
    onZoomOut,
}: AnnotatorToolbarProps) {
    return (
        <div className="flex min-[54rem]:flex-col gap-2 flex-wrap min-[54rem]:flex-nowrap">
            {TOOLS.map((t) => (
                <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    aria-pressed={activeTool === t.id}
                    onClick={() => onSelectTool(t.id)}
                    className={cn(
                        'flex size-11 cursor-pointer items-center justify-center rounded-md transition',
                        activeTool === t.id ? 'bg-marker text-[#0a1a2a]' : 'text-ink hover:bg-washi-deep',
                    )}
                >
                    <t.icon weight="bold" className="size-5" />
                </button>
            ))}

            <div className="my-0 min-[54rem]:my-2 hidden w-full border-t border-dashed border-gray-300 min-[54rem]:block" />

            {/* Undo */}
            <button
                type="button"
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                onClick={onUndo}
                disabled={!canUndo}
                className="flex size-11 cursor-pointer items-center justify-center rounded-md text-ink transition hover:bg-washi-deep disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ArrowCounterClockwise className="size-5" weight="bold" />
            </button>

            {/* Redo */}
            <button
                type="button"
                title="Redo (Ctrl+Shift+Z)"
                aria-label="Redo"
                onClick={onRedo}
                disabled={!canRedo}
                className="flex size-11 cursor-pointer items-center justify-center rounded-md text-ink transition hover:bg-washi-deep disabled:cursor-not-allowed disabled:opacity-40"
            >
                <ArrowClockwise className="size-5" weight="bold" />
            </button>

            {/* Zoom In */}
            <button
                type="button"
                title="Zoom in"
                aria-label="Zoom in"
                onClick={onZoomIn}
                className="flex size-11 cursor-pointer items-center justify-center rounded-md text-ink transition hover:bg-washi-deep"
            >
                <MagnifyingGlassPlus className="size-5" weight="bold" />
            </button>

            {/* Zoom Out */}
            <button
                type="button"
                title="Zoom out"
                aria-label="Zoom out"
                onClick={onZoomOut}
                className="flex size-11 cursor-pointer items-center justify-center rounded-md text-ink transition hover:bg-washi-deep"
            >
                <MagnifyingGlassMinus className="size-5" weight="bold" />
            </button>
        </div>
    );
}

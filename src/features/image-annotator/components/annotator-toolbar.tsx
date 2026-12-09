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
        <div className="flex lg:flex-col gap-2 flex-wrap lg:flex-nowrap">
            {TOOLS.map((t) => (
                <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    aria-pressed={activeTool === t.id}
                    onClick={() => onSelectTool(t.id)}
                    className={cn(
                        'w-11 h-11 rounded-xl flex items-center justify-center border transition cursor-pointer',
                        activeTool === t.id
                            ? 'bg-solid border-ink text-white'
                            : 'bg-surface border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300',
                    )}
                >
                    <t.icon weight="bold" className="w-4 h-4" />
                </button>
            ))}

            <div className="my-0 lg:my-2 h-px w-full bg-gray-200 hidden lg:block" />

            {/* Undo */}
            <button
                type="button"
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                onClick={onUndo}
                disabled={!canUndo}
                className="w-11 h-11 rounded-xl flex items-center justify-center border bg-surface border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
            >
                <ArrowCounterClockwise className="w-4 h-4" weight="bold" />
            </button>

            {/* Redo */}
            <button
                type="button"
                title="Redo (Ctrl+Shift+Z)"
                aria-label="Redo"
                onClick={onRedo}
                disabled={!canRedo}
                className="w-11 h-11 rounded-xl flex items-center justify-center border bg-surface border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
            >
                <ArrowClockwise className="w-4 h-4" weight="bold" />
            </button>

            {/* Zoom In */}
            <button
                type="button"
                title="Zoom in"
                aria-label="Zoom in"
                onClick={onZoomIn}
                className="w-11 h-11 rounded-xl flex items-center justify-center border bg-surface border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer transition"
            >
                <MagnifyingGlassPlus className="w-4 h-4" weight="bold" />
            </button>

            {/* Zoom Out */}
            <button
                type="button"
                title="Zoom out"
                aria-label="Zoom out"
                onClick={onZoomOut}
                className="w-11 h-11 rounded-xl flex items-center justify-center border bg-surface border-gray-200 text-gray-600 hover:bg-gray-50 cursor-pointer transition"
            >
                <MagnifyingGlassMinus className="w-4 h-4" weight="bold" />
            </button>
        </div>
    );
}

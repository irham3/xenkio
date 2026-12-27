'use client';

import {
    ArrowClockwise,
    ArrowCounterClockwise,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
} from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import type { useBackgroundEditor } from '../hooks/use-background-editor';

interface EditorHeaderProps {
    editor: ReturnType<typeof useBackgroundEditor>;
    onCancel: () => void;
}

export function EditorHeader({ editor, onCancel }: EditorHeaderProps) {
    const { view, undo, redo, canUndo, canRedo, setComparing, size, save } = editor;
    const compare = {
        onPointerDown: () => setComparing(true),
        onPointerUp: () => setComparing(false),
        onPointerLeave: () => setComparing(false),
        onPointerCancel: () => setComparing(false),
        onBlur: () => setComparing(false),
    };
    return (
        <header className="flex shrink-0 items-center gap-x-1 gap-y-1 border-b border-gray-200 bg-surface px-3 py-2 sm:gap-x-2 sm:px-5">
            <h2 className="mr-auto hidden text-lg font-semibold text-ink md:block">Edit cut-out</h2>
            <div className="mr-auto flex items-center md:mr-4">
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Undo"
                    title="Undo (Ctrl+Z)"
                    onClick={undo}
                    disabled={!canUndo}
                >
                    <ArrowCounterClockwise weight="bold" className="size-5" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Redo"
                    title="Redo (Ctrl+Y)"
                    onClick={redo}
                    disabled={!canRedo}
                >
                    <ArrowClockwise weight="bold" className="size-5" />
                </Button>
            </div>
            <div className="hidden items-center sm:flex">
                <Button variant="ghost" size="icon" aria-label="Zoom out" onClick={() => view.zoomBy(0.8)}>
                    <MagnifyingGlassMinus weight="bold" className="size-5" />
                </Button>
                <button
                    type="button"
                    onClick={view.fit}
                    title="Fit to the screen"
                    className="min-h-11 min-w-14 cursor-pointer rounded-[3px] font-mono text-sm text-ink focus-visible:outline-2 focus-visible:outline-primary-500"
                >
                    {Math.round(view.zoom * 100)}%
                </button>
                <Button variant="ghost" size="icon" aria-label="Zoom in" onClick={() => view.zoomBy(1.25)}>
                    <MagnifyingGlassPlus weight="bold" className="size-5" />
                </Button>
            </div>
            <Button
                variant="outline"
                size="sm"
                aria-label="Hold to compare with the original"
                title="Hold to compare with the original"
                className="h-11 touch-none px-3 select-none sm:mr-4 sm:px-5"
                {...compare}
                onKeyDown={(event) => event.key === 'Enter' && setComparing(true)}
                onKeyUp={() => setComparing(false)}
            >
                <span className="sm:hidden">Compare</span>
                <span className="hidden sm:inline">Hold to compare</span>
            </Button>
            <Button variant="ghost" className="px-3 sm:px-5" onClick={onCancel}>
                Cancel
            </Button>
            <Button className="px-4 sm:px-6" onClick={save} disabled={!size}>
                Done
            </Button>
        </header>
    );
}

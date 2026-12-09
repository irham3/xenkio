'use client';

import type { ReactNode } from 'react';
import {
    ArrowUUpLeft,
    ArrowUUpRight,
    ArrowClockwise,
    ArrowCounterClockwise,
    CopySimple,
    FileArrowDown,
    FilePlus,
    Trash,
} from '@phosphor-icons/react/dist/ssr';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

interface ToolButtonProps {
    icon: Icon;
    label: string;
    /** Shown under the icon on narrow screens, where there is no hover to explain it. */
    short: string;
    /** Shown next to the icon from the `md` breakpoint; the icon alone without it. */
    text?: string;
    shortcut?: string;
    disabled?: boolean;
    danger?: boolean;
    onClick: () => void;
}

function ToolButton({ icon: Glyph, label, short, text, shortcut, disabled, danger, onClick }: ToolButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            aria-keyshortcuts={shortcut}
            title={label}
            className={cn(
                'inline-flex h-12 min-w-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-xs font-medium text-ink transition-colors md:h-11 md:flex-row md:gap-2 md:px-2.5 md:text-sm',
                'hover:bg-washi-deep focus-visible:outline-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40',
                danger && 'hover:text-error-600',
            )}
        >
            <Glyph className="size-4.5 shrink-0" weight="bold" aria-hidden="true" />
            <span className="md:hidden">{short}</span>
            {text && <span className="hidden md:inline">{text}</span>}
        </button>
    );
}

const Divider = () => <span aria-hidden="true" className="mx-1 hidden h-6 w-px shrink-0 bg-gray-200 md:block" />;

interface BoardToolbarProps {
    selectedCount: number;
    canUndo: boolean;
    canRedo: boolean;
    busy: boolean;
    onUndo: () => void;
    onRedo: () => void;
    onRotate: (delta: number) => void;
    onDuplicate: () => void;
    onInsertBlank: () => void;
    onDelete: () => void;
    onExtract: () => void;
    /** The main download action, repeated here for small screens where the sidebar sits below. */
    download: ReactNode;
}

export function BoardToolbar({
    selectedCount,
    canUndo,
    canRedo,
    busy,
    onUndo,
    onRedo,
    onRotate,
    onDuplicate,
    onInsertBlank,
    onDelete,
    onExtract,
    download,
}: BoardToolbarProps) {
    const none = selectedCount === 0;
    const which = none ? 'selected pages' : selectedCount === 1 ? 'selected page' : `${selectedCount} selected pages`;

    return (
        <div
            role="toolbar"
            aria-label="Page actions"
            className="sticky top-24 z-20 grid grid-cols-4 items-center gap-1 rounded-xl border border-gray-200 bg-surface p-1 shadow-soft md:flex md:flex-wrap"
        >
            <ToolButton
                icon={ArrowUUpLeft}
                label="Undo"
                short="Undo"
                shortcut="Control+Z Meta+Z"
                disabled={!canUndo}
                onClick={onUndo}
            />
            <ToolButton
                icon={ArrowUUpRight}
                label="Redo"
                short="Redo"
                shortcut="Control+Shift+Z Meta+Shift+Z"
                disabled={!canRedo}
                onClick={onRedo}
            />
            <Divider />
            <ToolButton
                icon={ArrowCounterClockwise}
                label={`Rotate ${which} left`}
                short="Left"
                disabled={none}
                onClick={() => onRotate(-90)}
            />
            <ToolButton
                icon={ArrowClockwise}
                label={`Rotate ${which} right`}
                short="Right"
                disabled={none}
                onClick={() => onRotate(90)}
            />
            <ToolButton
                icon={CopySimple}
                label={`Duplicate ${which}`}
                short="Copy"
                text="Duplicate"
                disabled={none}
                onClick={onDuplicate}
            />
            <ToolButton
                icon={FilePlus}
                label={none ? 'Insert a blank page at the end' : 'Insert a blank page after the selection'}
                short="Blank"
                text="Blank page"
                onClick={onInsertBlank}
            />
            <ToolButton
                icon={Trash}
                label={`Delete ${which}`}
                short="Delete"
                shortcut="Delete"
                disabled={none}
                danger
                onClick={onDelete}
            />
            <Divider />
            <ToolButton
                icon={FileArrowDown}
                label={`Save ${which} as a new PDF`}
                short="Extract"
                text="Extract"
                disabled={none || busy}
                onClick={onExtract}
            />
            <span className="col-span-4 flex shrink-0 items-center justify-between gap-2 pl-2 md:ml-auto md:justify-end">
                <span className="text-sm whitespace-nowrap text-gray-600">
                    {none ? (
                        <span>Nothing selected</span>
                    ) : (
                        <>
                            <span className="font-mono text-ink tabular-nums">{selectedCount}</span> selected
                        </>
                    )}
                </span>
                <span className="lg:hidden">{download}</span>
            </span>
        </div>
    );
}

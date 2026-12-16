import type { ComponentProps, ReactNode } from 'react';
import { ArrowClockwise, ArrowsDownUp, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { StepHeading } from '@/components/tools/step-heading';
import { cn } from '@/lib/utils';
import type { useBoard } from '../hooks/use-board';
import type { useBoardActions } from '../hooks/use-board-actions';
import { pagesWord } from '../lib/pages-word';
import { OrganizeFile } from '../types';
import { BoardToolbar } from './board-toolbar';
import { PageBoard } from './page-board';

export function ArrangeSection({
    board,
    actions,
    files,
    thumbnail,
    saving,
    scan,
    droppingOnPage,
    dragged,
    onDragStateChange,
    onExtract,
    onFindBlank,
    onStopBlankSearch,
    onAdd,
    download,
}: {
    board: ReturnType<typeof useBoard>;
    actions: ReturnType<typeof useBoardActions>;
    files: OrganizeFile[];
    thumbnail: ComponentProps<typeof PageBoard>['thumbnail'];
    saving: boolean;
    scan: number | null;
    droppingOnPage: boolean;
    dragged: boolean;
    onDragStateChange: (dragged: boolean) => void;
    onExtract: () => void;
    onFindBlank: () => Promise<void>;
    onStopBlankSearch: () => void;
    onAdd: () => void;
    download: ReactNode;
}) {
    const { pages, selected, select } = board;
    const scanning = scan !== null;

    return (
        <section aria-labelledby="organize-arrange" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <StepHeading step={2}>
                    <span id="organize-arrange">Arrange pages</span>
                </StepHeading>
                <p className="text-sm text-gray-600">
                    <span className="font-mono text-ink tabular-nums">{pages.length}</span>{' '}
                    {pages.length === 1 ? 'page' : 'pages'}
                </p>
            </div>

            <BoardToolbar
                selectedCount={selected.size}
                canUndo={board.canUndo}
                canRedo={board.canRedo}
                busy={saving}
                onUndo={board.undo}
                onRedo={board.redo}
                onRotate={(delta) => actions.rotate(selected, delta)}
                onDuplicate={actions.duplicate}
                onInsertBlank={actions.addBlank}
                onDelete={() => actions.remove(selected)}
                onExtract={onExtract}
                download={download}
            />

            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Quick actions">
                <span className="text-sm text-gray-600">Select</span>
                <Chip
                    onClick={() =>
                        select(
                            pages.map((page) => page.id),
                            `Selected all ${pages.length} pages`,
                        )
                    }
                    disabled={pages.length === 0}
                >
                    All
                </Chip>
                <Chip onClick={() => select([], 'Selection cleared')} disabled={selected.size === 0}>
                    None
                </Chip>
                <Chip onClick={() => actions.selectParity('odd')} disabled={pages.length === 0}>
                    Odd
                </Chip>
                <Chip onClick={() => actions.selectParity('even')} disabled={pages.length < 2}>
                    Even
                </Chip>
                {scanning ? (
                    <Chip onClick={onStopBlankSearch}>
                        Stop finding blanks{' '}
                        <span className="font-mono tabular-nums">{Math.round((scan ?? 0) * 100)}%</span>
                    </Chip>
                ) : (
                    <Chip onClick={() => void onFindBlank()} disabled={pages.length === 0}>
                        Blank pages
                    </Chip>
                )}
                <span aria-hidden="true" className="mx-1 h-6 w-px bg-gray-200" />
                <Chip onClick={actions.reverse} disabled={pages.length < 2}>
                    <ArrowsDownUp className="size-4" weight="bold" aria-hidden="true" />
                    {selected.size > 1 ? 'Reverse selected' : 'Reverse all'}
                </Chip>
                {actions.turned.length > 0 && (
                    <Chip onClick={actions.fixRotation} tone="accent">
                        <ArrowClockwise className="size-4" weight="bold" aria-hidden="true" />
                        Turn {pagesWord(actions.turned.length)} upright
                    </Chip>
                )}
            </div>

            <p role="status" className="min-h-5 text-sm text-gray-600">
                {board.status}
            </p>

            <div
                className={cn(
                    'relative min-h-80 rounded-2xl border border-gray-200 bg-washi p-2 sm:p-3',
                    droppingOnPage && 'border-primary',
                )}
            >
                {pages.length > 0 ? (
                    <PageBoard
                        pages={pages}
                        files={files}
                        selected={selected}
                        anchor={board.anchor}
                        focusId={board.focusId}
                        thumbnail={thumbnail}
                        onSelect={(ids, anchor) => {
                            select(ids);
                            board.setAnchor(anchor);
                        }}
                        onToggle={board.toggle}
                        onFocus={board.setFocusId}
                        onMove={actions.move}
                        onRotate={actions.rotate}
                        onDelete={actions.remove}
                        dragged={dragged}
                        onDragStateChange={onDragStateChange}
                    />
                ) : (
                    <div className="grid min-h-72 place-items-center text-center">
                        <div className="space-y-3">
                            <p className="text-gray-600">Every page was deleted.</p>
                            <div className="flex justify-center gap-2">
                                <Button variant="outline" onClick={board.undo} disabled={!board.canUndo}>
                                    Undo
                                </Button>
                                <Button variant="outline" onClick={onAdd}>
                                    <Plus className="mr-2 size-4" weight="bold" aria-hidden="true" />
                                    Add PDF
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <p className="hidden text-sm text-gray-600 sm:block">
                Click to select, <Key>Shift</Key> or <Key>Ctrl</Key> click to select more. Drag to move, or drop PDFs
                anywhere on the page to add them. With the keyboard: arrows move between pages, <Key>Space</Key>{' '}
                selects, <Key>Enter</Key> picks a page up and drops it.
            </p>
        </section>
    );
}

function Key({ children }: { children: string }) {
    return (
        <kbd className="rounded border border-gray-300 bg-surface px-1.5 py-0.5 font-sans text-xs font-medium text-ink">
            {children}
        </kbd>
    );
}

function Chip({
    children,
    onClick,
    disabled,
    tone = 'plain',
}: {
    children: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    tone?: 'plain' | 'accent';
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={cn(
                'inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-40',
                tone === 'accent'
                    ? 'border-primary bg-primary-50 text-brand hover:bg-primary-100'
                    : 'border-gray-300 bg-surface text-ink hover:bg-washi-deep',
            )}
        >
            {children}
        </button>
    );
}

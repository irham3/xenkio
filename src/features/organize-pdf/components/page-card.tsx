'use client';

import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { ArrowClockwise, ArrowCounterClockwise, Check, Trash } from '@phosphor-icons/react/dist/ssr';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion } from 'motion/react';
import { ItemMenu } from '@/components/tools/item-menu';
import { cn } from '@/lib/utils';
import { BoardPage } from '../lib/board';
import { OrganizeFile } from '../types';
import { PageThumbnail } from './page-thumbnail';

export interface PageCardProps {
    page: BoardPage;
    position: number;
    file?: OrganizeFile;
    selected: boolean;
    focusable: boolean;
    thumbnail: (fileId: string, pageIndex: number) => Promise<string>;
    onSelect: (id: string, event: MouseEvent | KeyboardEvent) => void;
    onToggle: (id: string) => void;
    onRotate: (id: string, delta: number) => void;
    onDelete: (id: string) => void;
    onKeyDown: (id: string, event: KeyboardEvent<HTMLDivElement>) => void;
    /** Lets Motion glide the card to a new slot after a button reorder; off while dragging. */
    animateLayout: boolean;
}

export function pageLabel(page: BoardPage, file?: OrganizeFile): string {
    if (page.kind === 'blank') return 'Blank page';
    return file ? `Page ${page.pageIndex + 1} of ${file.name}` : `Page ${page.pageIndex + 1}`;
}

/** Size the page shows at, after its own rotation and before the board's. */
export function visibleSize(page: BoardPage, file?: OrganizeFile) {
    return page.kind === 'blank' ? page : file?.pageSizes[page.pageIndex];
}

export function SortablePageCard(props: PageCardProps) {
    const { page, focusable, onKeyDown } = props;
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id: page.id,
    });

    return (
        // Measured here, as a direct child of the grid, because a drag is held inside the measured element's parent.
        <motion.div
            ref={setNodeRef}
            role="none"
            layout={props.animateLayout ? 'position' : false}
            transition={{ duration: 0.2 }}
        >
            <PageCardBody
                {...props}
                nodeRef={setActivatorNodeRef}
                style={{ transform: CSS.Translate.toString(transform), transition }}
                dimmed={isDragging}
                nodeProps={{
                    ...attributes,
                    ...listeners,
                    role: 'option',
                    'aria-roledescription': undefined,
                    'aria-pressed': undefined,
                    'data-page-id': page.id,
                    tabIndex: focusable ? 0 : -1,
                    onKeyDown: (event: KeyboardEvent<HTMLDivElement>) => {
                        onKeyDown(page.id, event);
                        if (!event.defaultPrevented) listeners?.onKeyDown?.(event);
                    },
                }}
            />
        </motion.div>
    );
}

interface PageCardBodyProps extends PageCardProps {
    nodeRef?: (node: HTMLElement | null) => void;
    style?: CSSProperties;
    dimmed?: boolean;
    nodeProps?: Record<string, unknown>;
    /** Shown on the drag preview when several pages move together. */
    badge?: ReactNode;
}

export function PageCardBody({
    page,
    position,
    file,
    selected,
    thumbnail,
    onSelect,
    onToggle,
    onRotate,
    onDelete,
    nodeRef,
    style,
    dimmed = false,
    nodeProps,
    badge,
}: PageCardBodyProps) {
    const label = pageLabel(page, file);
    // Buttons inside the card act on this page only and never start a drag.
    const stop = (event: { stopPropagation: () => void }) => event.stopPropagation();

    return (
        <div
            ref={nodeRef}
            style={style}
            {...nodeProps}
            data-dragging={dimmed || undefined}
            aria-selected={selected}
            aria-label={`${label}${page.rotation ? `, rotated ${page.rotation}°` : ''}, position ${position}`}
            onClick={(event) => onSelect(page.id, event)}
            className={cn(
                'group relative flex touch-manipulation flex-col gap-2 rounded-xl border p-2 outline-none select-none',
                'transition-[background-color,border-color,opacity] duration-150',
                'focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-washi',
                selected ? 'border-primary bg-primary-50' : 'border-transparent hover:border-gray-200 hover:bg-surface',
                dimmed && 'opacity-30',
                'cursor-grab',
            )}
        >
            <PageThumbnail
                page={page}
                size={visibleSize(page, file)}
                thumbnail={thumbnail}
                eager={badge !== undefined}
            />

            <div className="flex items-center justify-between gap-2 px-1 text-sm">
                <span className="font-mono font-medium text-ink tabular-nums">{position}</span>
                <span className="truncate text-gray-600">
                    {page.kind === 'blank' ? (
                        'Blank'
                    ) : (
                        <>
                            <span className="font-medium text-ink">{file?.label}</span>{' '}
                            <span className="font-mono tabular-nums">p{page.pageIndex + 1}</span>
                        </>
                    )}
                </span>
            </div>

            <button
                type="button"
                tabIndex={-1}
                aria-label={selected ? `Deselect ${label}` : `Select ${label}`}
                onPointerDown={stop}
                onKeyDown={stop}
                onClick={(event) => {
                    stop(event);
                    onToggle(page.id);
                }}
                className={cn(
                    'absolute top-3 left-3 grid size-6 cursor-pointer place-items-center rounded-full border transition-[opacity,background-color] after:absolute after:-inset-2.5',
                    selected
                        ? 'border-transparent bg-solid text-white'
                        : 'border-gray-300 bg-surface text-transparent opacity-0 group-hover:opacity-100 pointer-coarse:hidden',
                )}
            >
                <Check className="size-3.5" weight="bold" aria-hidden="true" />
            </button>

            <ItemMenu
                item={label}
                tabIndex={-1}
                actions={[
                    { label: 'Rotate left', icon: ArrowCounterClockwise, onSelect: () => onRotate(page.id, -90) },
                    { label: 'Rotate right', icon: ArrowClockwise, onSelect: () => onRotate(page.id, 90) },
                    { label: 'Delete', icon: Trash, onSelect: () => onDelete(page.id), danger: true },
                ]}
            />

            {badge}
        </div>
    );
}

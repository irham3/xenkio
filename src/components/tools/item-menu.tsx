'use client';

import { useRef, type SyntheticEvent } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import type { Icon } from '@phosphor-icons/react';
import { DotsThreeVertical } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';

export interface ItemAction {
    label: string;
    icon: Icon;
    onSelect: () => void;
    disabled?: boolean;
    /** Removes the item, so it sits apart from the other actions. */
    danger?: boolean;
}

interface ItemMenuProps {
    /** What the menu acts on, such as a file name or "page 3". */
    item: string;
    actions: ItemAction[];
    /** Set to -1 inside a listbox, where the card itself takes the focus. */
    tabIndex?: number;
    className?: string;
}

const stop = (event: SyntheticEvent) => event.stopPropagation();

/** The three-dot menu in the corner of a card that can be dragged. */
export function ItemMenu({ item, actions, tabIndex, className }: ItemMenuProps) {
    const trigger = useRef<HTMLButtonElement>(null);
    const usedPointer = useRef(false);

    // Focus goes back to the button either way, but only keyboard users need to see where it went.
    const restoreFocus = (event: Event) => {
        event.preventDefault();
        trigger.current?.focus({ preventScroll: true, ...(usedPointer.current && { focusVisible: false }) });
    };

    return (
        // React events also bubble out of the open menu, and the card would take them as a drag or a click.
        <div
            onClick={stop}
            onKeyDown={(event) => {
                stop(event);
                usedPointer.current = false;
            }}
            onMouseDown={stop}
            onPointerDown={(event) => {
                stop(event);
                usedPointer.current = true;
            }}
            onTouchStart={stop}
            className={cn('absolute top-2.5 right-2.5 z-10', className)}
        >
            <DropdownMenu.Root>
                <DropdownMenu.Trigger
                    ref={trigger}
                    aria-label={`Actions for ${item}`}
                    tabIndex={tabIndex}
                    className="relative grid size-9 cursor-pointer place-items-center rounded-full border border-gray-300 bg-surface text-ink shadow-soft transition-[background-color,border-color,scale] duration-150 after:absolute after:-inset-1 hover:border-marker hover:bg-marker hover:text-[#0a1a2a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-95 data-[state=open]:border-marker data-[state=open]:bg-marker data-[state=open]:text-[#0a1a2a] motion-reduce:transition-none"
                >
                    <DotsThreeVertical className="size-5" weight="bold" aria-hidden="true" />
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                    <DropdownMenu.Content
                        align="end"
                        sideOffset={6}
                        collisionPadding={8}
                        onCloseAutoFocus={restoreFocus}
                        className="z-50 min-w-40 origin-(--radix-dropdown-menu-content-transform-origin) border border-gray-200 bg-surface p-1.5 text-ink shadow-lift outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 motion-reduce:animate-none"
                    >
                        {actions.map(({ label, icon: ActionIcon, onSelect, disabled, danger }) => (
                            <DropdownMenu.Item
                                key={label}
                                disabled={disabled}
                                onSelect={onSelect}
                                className={cn(
                                    'flex min-h-11 cursor-pointer items-center gap-3 px-3 outline-none select-none data-disabled:cursor-default data-disabled:opacity-40 data-highlighted:bg-washi-deep',
                                    danger &&
                                        'mt-1.5 text-error-600 not-first:border-t not-first:border-dashed not-first:border-gray-300',
                                )}
                            >
                                <ActionIcon className="size-[1.125rem] shrink-0" weight="bold" aria-hidden="true" />
                                {label}
                            </DropdownMenu.Item>
                        ))}
                    </DropdownMenu.Content>
                </DropdownMenu.Portal>
            </DropdownMenu.Root>
        </div>
    );
}

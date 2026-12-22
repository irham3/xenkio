'use client';

import { useRef, type KeyboardEvent } from 'react';
import { ToolIcon } from '@/components/icons/ki';
import { FolderArt } from '@/components/ui/folder-art';
import { CATEGORIES } from '@/data/categories';
import { SHORT_NAMES } from '@/data/tool-groups';
import { TOOLS } from '@/data/tools';
import { toolSlug } from '@/lib/tool-slug';
import { cn } from '@/lib/utils';

/** Drawn on the top sheet of each folder. */
const FIRST_TOOL = new Map(
    CATEGORIES.map(({ id }) => {
        const first = TOOLS.find((tool) => tool.categoryId === id);
        return [id, first ? toolSlug(first) : ''];
    }),
);

interface FolderTabsProps {
    selected: string;
    onSelect: (categoryId: string) => void;
    /** Id of the tab panel; each tab's own id is `<panelId>-<category>`. */
    panelId: string;
    size?: 'small' | 'large';
    className?: string;
}

/** The eight categories as separate folders. The selected one stands open. */
export function FolderTabs({ selected, onSelect, panelId, size = 'large', className }: FolderTabsProps) {
    const list = useRef<HTMLDivElement>(null);

    function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (index + step + CATEGORIES.length) % CATEGORIES.length;
        onSelect(CATEGORIES[next].id);
        list.current?.querySelectorAll('button')[next]?.focus();
    }

    return (
        <div ref={list} role="tablist" aria-label="Categories" className={cn('grid', className)}>
            {CATEGORIES.map((category, index) => (
                <button
                    key={category.id}
                    type="button"
                    role="tab"
                    id={`${panelId}-${category.id}`}
                    aria-selected={category.id === selected}
                    aria-controls={panelId}
                    tabIndex={category.id === selected ? 0 : -1}
                    onClick={() => onSelect(category.id)}
                    onKeyDown={(event) => move(event, index)}
                    className="folder-link flex flex-col items-center rounded-xl pb-1 text-ink active:scale-100!"
                >
                    <FolderArt
                        categoryId={category.id}
                        className={
                            size === 'large' ? 'h-[4.75rem] w-full max-w-28 md:h-[5.5rem]' : 'h-12 w-full max-w-16'
                        }
                    >
                        {size === 'large' && (
                            <ToolIcon
                                slug={FIRST_TOOL.get(category.id) ?? ''}
                                categoryId={category.id}
                                size={26}
                                className="absolute top-1.5 left-2"
                            />
                        )}
                    </FolderArt>
                    <span className={cn('mt-3 leading-tight', category.id === selected ? 'font-bold' : 'font-medium')}>
                        {SHORT_NAMES[category.id] ?? category.name}
                    </span>
                    <span className="text-sm text-gray-600">{category.toolCount} tools</span>
                </button>
            ))}
        </div>
    );
}

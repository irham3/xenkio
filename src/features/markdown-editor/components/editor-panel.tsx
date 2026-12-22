'use client';

import React from 'react';
import { Leaf } from '@/components/tools/spread';
import { CopyAction } from '@/features/box-shadow/components/css-sheet';
import { cn } from '@/lib/utils';

interface EditorPanelProps {
    markdown: string;
    onUpdate: (val: string) => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
    onDownload: () => void;
    heightClass: string;
    textareaRef: React.RefObject<HTMLTextAreaElement | null>;
    id: string;
}

export function EditorPanel({
    markdown,
    onUpdate,
    onKeyDown,
    onDownload,
    heightClass,
    textareaRef,
    id,
}: EditorPanelProps) {
    return (
        <Leaf
            title="Markdown"
            htmlFor={id}
            actions={
                <>
                    {markdown.trim() && (
                        <button type="button" onClick={onDownload} className="link-action">
                            Download .md
                        </button>
                    )}
                    <CopyAction text={markdown} what="Markdown" />
                </>
            }
        >
            <textarea
                ref={textareaRef}
                id={id}
                value={markdown}
                onChange={(e) => onUpdate(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Write markdown"
                spellCheck={false}
                className={cn('ruled', heightClass)}
            />
        </Leaf>
    );
}

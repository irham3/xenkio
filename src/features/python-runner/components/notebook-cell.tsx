'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
import { Play, Trash } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
import { markdownToSafeHtml } from '@/lib/safe-html';
import { inlineAttachments, newLineAt, type Cell } from '../lib/notebook';
import { CellOutput, RICH_TEXT } from './cell-output';

interface NotebookCellProps {
    cell: Cell;
    label: string;
    running: boolean;
    canRun: boolean;
    onChange: (source: string) => void;
    onRun: () => void;
    onRemove: () => void;
}

export function NotebookCell({ cell, label, running, canRun, onChange, onRun, onRemove }: NotebookCellProps) {
    const [editing, setEditing] = useState(!cell.source);
    // Escape lets the next Tab leave the editor instead of indenting.
    const [leaving, setLeaving] = useState(false);
    const isCode = cell.type === 'code';
    const rendered = cell.type === 'markdown' && !editing;
    const html = useMemo(() => (rendered ? markdownToSafeHtml(inlineAttachments(cell)) : ''), [cell, rendered]);

    const insert = (box: HTMLTextAreaElement, text: string) => {
        box.setRangeText(text, box.selectionStart, box.selectionEnd, 'end');
        onChange(box.value);
    };

    const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        const box = event.currentTarget;
        setLeaving(event.key === 'Escape');
        if (event.key === 'Enter' && (event.shiftKey || event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            if (!isCode) setEditing(false);
            else if (canRun) onRun();
        } else if (isCode && event.key === 'Enter') {
            event.preventDefault();
            insert(box, newLineAt(box.value, box.selectionStart));
        } else if (isCode && event.key === 'Tab' && !event.shiftKey && !leaving) {
            event.preventDefault();
            insert(box, '    ');
        }
    };

    return (
        <li className="panel space-y-3 p-3 sm:p-4">
            <div className="flex items-center gap-2">
                <span className="mr-auto font-mono text-xs text-gray-600">
                    {isCode ? `In [${running ? '*' : (cell.executionCount ?? ' ')}]` : label}
                </span>
                {isCode ? (
                    <Button type="button" variant="outline" className="min-h-11" disabled={!canRun} onClick={onRun}>
                        <Play className="mr-2 size-4" weight="fill" />
                        Run
                    </Button>
                ) : (
                    cell.type === 'markdown' && (
                        <Button type="button" variant="ghost" className="min-h-11" onClick={() => setEditing(!editing)}>
                            {editing ? 'Show' : 'Edit'}
                        </Button>
                    )
                )}
                <Button
                    type="button"
                    variant="ghost"
                    className="size-11 p-0"
                    aria-label={`Delete ${label}`}
                    disabled={running}
                    onClick={onRemove}
                >
                    <Trash className="size-4" />
                </Button>
            </div>
            {rendered ? (
                <div className={RICH_TEXT} dangerouslySetInnerHTML={{ __html: html }} />
            ) : (
                <textarea
                    aria-label={label}
                    value={cell.source}
                    rows={Math.max(cell.source.split('\n').length, 2)}
                    spellCheck={!isCode}
                    autoCapitalize="off"
                    autoComplete="off"
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={onKeyDown}
                    className={`field w-full resize-y p-3 text-sm ${isCode ? 'font-mono whitespace-pre' : ''}`}
                />
            )}
            {cell.outputs.length > 0 && (
                <div className="max-h-[36rem] space-y-2 overflow-auto border-t border-gray-200 pt-3">
                    {cell.outputs.map((output, index) => (
                        <CellOutput key={index} output={output} />
                    ))}
                </div>
            )}
        </li>
    );
}

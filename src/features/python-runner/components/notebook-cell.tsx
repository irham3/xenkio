'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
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
        <li className="grid gap-x-4 gap-y-2 py-4 sm:grid-cols-[5rem_minmax(0,1fr)]">
            <span className="font-mono text-[0.9375rem] leading-6 text-gray-600">
                {isCode ? `In [${running ? '*' : (cell.executionCount ?? ' ')}]` : label}
            </span>
            <div className="min-w-0 space-y-2">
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
                        style={{ minHeight: '3rem' }}
                        className={`ruled ${isCode ? 'whitespace-pre' : ''}`}
                    />
                )}
                <div className="flex flex-wrap items-center gap-x-5">
                    {isCode ? (
                        <button type="button" className="link-action" disabled={!canRun} onClick={onRun}>
                            Run
                        </button>
                    ) : (
                        cell.type === 'markdown' && (
                            <button type="button" className="link-action" onClick={() => setEditing(!editing)}>
                                {editing ? 'Show' : 'Edit'}
                            </button>
                        )
                    )}
                    <button
                        type="button"
                        className="link-action"
                        aria-label={`Delete ${label}`}
                        disabled={running}
                        onClick={onRemove}
                    >
                        Delete
                    </button>
                </div>
                {cell.outputs.length > 0 && (
                    <div className="max-h-[36rem] space-y-2 overflow-auto border-l-2 border-dashed border-gray-300 pl-3">
                        {cell.outputs.map((output, index) => (
                            <CellOutput key={index} output={output} />
                        ))}
                    </div>
                )}
            </div>
        </li>
    );
}

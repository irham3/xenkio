'use client';

import { Play } from '@phosphor-icons/react/dist/ssr';
import { useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SqlOutcome } from '../hooks/use-studio';
import type { SqlProblem } from '../lib/sql-text';
import { exampleQueries, type TableInfo } from '../lib/studio';
import { plural } from '../lib/plural';

const HISTORY_KEY = 'xenkio:csv-editor:sql-history';
const HISTORY_LIMIT = 20;

function readHistory(): string[] {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]');
        return Array.isArray(saved) ? saved.filter((entry): entry is string => typeof entry === 'string') : [];
    } catch {
        return [];
    }
}

const firstLine = (sql: string) =>
    sql
        .split('\n')
        .find((line) => line.trim() !== '' && !line.trim().startsWith('--'))
        ?.trim() ?? sql;

interface SqlPanelProps {
    tables: TableInfo[];
    onRun: (sql: string) => Promise<SqlOutcome>;
    disabled: boolean;
}

/** A SQL editor over every loaded table. The rows of the last query are saved as the table `result`. */
export function SqlPanel({ tables, onRun, disabled }: SqlPanelProps) {
    const id = useId();
    const examples = useMemo(() => exampleQueries(tables), [tables]);
    const [sql, setSql] = useState(() => examples[1]?.sql ?? examples[0]?.sql ?? '');
    const [history, setHistory] = useState<string[]>(readHistory);
    const [problem, setProblem] = useState<SqlProblem | null>(null);
    const [summary, setSummary] = useState('');
    const editorRef = useRef<HTMLTextAreaElement>(null);
    const gutterRef = useRef<HTMLDivElement>(null);

    const lines = sql.split('\n').length;

    const run = async () => {
        if (disabled || sql.trim() === '') return;
        setProblem(null);
        setSummary('');
        const outcome = await onRun(sql);
        if (!outcome.ok) {
            if ('problem' in outcome) {
                setProblem(outcome.problem);
                if (outcome.problem.line) selectLine(outcome.problem.line);
            }
            return;
        }
        const seconds = (outcome.ms / 1000).toFixed(outcome.ms < 100 ? 3 : 2);
        setSummary(
            outcome.rows === null
                ? `Done in ${seconds} s. ${outcome.statements === 1 ? 'The statement' : `${outcome.statements} statements`} ran; undo history was cleared because SQL can change any table.`
                : `${outcome.rows.toLocaleString()} ${plural(outcome.rows, 'row')} in ${seconds} s, saved as the table result. Sort, chart or export it below.`,
        );
        const next = [sql.trim(), ...history.filter((entry) => entry !== sql.trim())].slice(0, HISTORY_LIMIT);
        setHistory(next);
        try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        } catch {
            // Private browsing or a full quota: the history just is not kept.
        }
    };

    const selectLine = (line: number) => {
        const editor = editorRef.current;
        if (!editor) return;
        const start =
            sql
                .split('\n')
                .slice(0, line - 1)
                .join('\n').length + (line > 1 ? 1 : 0);
        const end = start + (sql.split('\n')[line - 1]?.length ?? 0);
        editor.focus();
        editor.setSelectionRange(start, end);
    };

    const format = async () => {
        const { format: formatSql } = await import('sql-formatter');
        try {
            setSql(formatSql(sql, { language: 'duckdb', keywordCase: 'upper' }));
        } catch {
            setProblem({
                message: 'The query could not be formatted.',
                hint: 'Fix the syntax error first, then format.',
            });
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-ink">Examples</span>
                {examples.map((example) => (
                    <button
                        key={example.label}
                        type="button"
                        onClick={() => setSql(example.sql)}
                        className="min-h-11 rounded-full bg-washi-deep px-4 text-sm font-medium text-ink hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-9"
                    >
                        {example.label}
                    </button>
                ))}
            </div>

            <div className="space-y-1.5">
                <label htmlFor={id} className="block text-sm font-medium text-ink">
                    Query{' '}
                    <span className="font-normal text-gray-600">
                        (tables: {tables.map((table) => table.name).join(', ')})
                    </span>
                </label>
                <div className="flex overflow-hidden rounded-lg border border-gray-300 bg-surface focus-within:ring-2 focus-within:ring-primary">
                    <div
                        ref={gutterRef}
                        aria-hidden="true"
                        className="select-none overflow-hidden bg-washi py-3 pl-3 pr-2 text-right font-mono text-sm leading-6 text-gray-600"
                    >
                        {Array.from({ length: lines }, (_, index) => (
                            <div
                                key={index}
                                className={cn(problem?.line === index + 1 && 'font-semibold text-red-700')}
                            >
                                {index + 1}
                            </div>
                        ))}
                    </div>
                    <textarea
                        ref={editorRef}
                        id={id}
                        value={sql}
                        onChange={(event) => setSql(event.target.value)}
                        onScroll={(event) => {
                            if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop;
                        }}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                                event.preventDefault();
                                void run();
                            }
                        }}
                        rows={Math.min(14, Math.max(6, lines + 1))}
                        spellCheck={false}
                        wrap="off"
                        autoCapitalize="off"
                        autoCorrect="off"
                        aria-describedby={`${id}-keys`}
                        aria-invalid={problem ? true : undefined}
                        className="min-w-0 flex-1 resize-y bg-transparent px-3 py-3 font-mono text-sm leading-6 text-ink outline-none"
                    />
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <Button variant="outline" onClick={() => void run()} disabled={disabled}>
                    <Play className="mr-1.5 size-4" weight="bold" aria-hidden="true" />
                    Run
                </Button>
                <Button variant="outline" onClick={() => void format()} disabled={sql.trim() === ''}>
                    Format
                </Button>
                <p id={`${id}-keys`} className="text-sm text-gray-600">
                    <kbd className="rounded border border-gray-300 bg-washi px-1.5 font-mono text-xs">Ctrl</kbd> or{' '}
                    <kbd className="rounded border border-gray-300 bg-washi px-1.5 font-mono text-xs">⌘</kbd> +{' '}
                    <kbd className="rounded border border-gray-300 bg-washi px-1.5 font-mono text-xs">Enter</kbd> runs
                    the query
                </p>
            </div>

            {problem && (
                <div
                    role="alert"
                    className="space-y-1 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
                >
                    <p className="font-medium">
                        {problem.line ? (
                            <button
                                type="button"
                                onClick={() => selectLine(problem.line!)}
                                className="underline underline-offset-2"
                            >
                                Line {problem.line}
                            </button>
                        ) : null}
                        {problem.line ? ': ' : ''}
                        <span className="font-mono">{problem.message}</span>
                    </p>
                    <p className="text-red-800">{problem.hint}</p>
                </div>
            )}
            {summary && (
                <p role="status" className="text-sm text-ink">
                    {summary}
                </p>
            )}

            {history.length > 0 && (
                <details>
                    <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-medium text-primary-800">
                        Recent queries (<span className="font-mono">{history.length}</span>, kept in this browser)
                    </summary>
                    <ul className="mt-1">
                        {history.map((entry) => (
                            <li key={entry} className="border-b border-dashed border-gray-200">
                                <button
                                    type="button"
                                    onClick={() => setSql(entry)}
                                    className="flex min-h-11 w-full items-center truncate px-1 text-left font-mono text-sm text-ink hover:bg-washi"
                                    title={entry}
                                >
                                    <span className="truncate">{firstLine(entry)}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </div>
    );
}

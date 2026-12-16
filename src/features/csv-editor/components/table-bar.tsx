'use client';

import { Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { DELIMITERS } from '../lib/delimiter';
import type { ReadOptions, SourceFile, TableInfo } from '../lib/studio';
import { plural } from '../lib/plural';

interface TableBarProps {
    tables: TableInfo[];
    sources: Record<string, SourceFile>;
    active: string | null;
    onSelect: (name: string) => void;
    onAdd: () => void;
    onRename: (from: string, to: string) => void;
    onRemove: (name: string) => void;
    onReread: (name: string, read: ReadOptions) => void;
    disabled: boolean;
}

const megabytes = (bytes: number) =>
    bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** The loaded tables, and for the active one its name, source file and how it was read. */
export function TableBar({
    tables,
    sources,
    active,
    onSelect,
    onAdd,
    onRename,
    onRemove,
    onReread,
    disabled,
}: TableBarProps) {
    const id = useId();
    const table = tables.find((entry) => entry.name === active);
    const source = active ? sources[active] : undefined;
    // The parent remounts this bar when the active table changes, so these drafts start fresh.
    const [name, setName] = useState(active ?? '');
    const [read, setRead] = useState<ReadOptions | null>(source?.read ?? null);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2" role="list" aria-label="Tables">
                {tables.map((entry) => (
                    <button
                        key={entry.name}
                        type="button"
                        role="listitem"
                        aria-current={entry.name === active ? 'true' : undefined}
                        onClick={() => onSelect(entry.name)}
                        className={cn(
                            'flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                            entry.name === active ? 'bg-solid text-white' : 'bg-washi-deep text-ink hover:bg-gray-200',
                        )}
                    >
                        {entry.name}
                        <span
                            className={cn(
                                'font-mono text-xs tabular-nums',
                                entry.name === active ? 'text-white/80' : 'text-gray-700',
                            )}
                        >
                            {entry.rows.toLocaleString()}
                        </span>
                    </button>
                ))}
                <Button variant="outline" onClick={onAdd} disabled={disabled}>
                    <Plus className="mr-1.5 size-4" weight="bold" aria-hidden="true" />
                    Add files
                </Button>
            </div>

            {table && (
                <div className="grid gap-x-6 gap-y-3 border-t border-dashed border-gray-200 pt-4 lg:grid-cols-[1fr_auto]">
                    <form
                        className="flex flex-wrap items-end gap-3"
                        onSubmit={(event) => {
                            event.preventDefault();
                            onRename(table.name, name);
                        }}
                    >
                        <div className="min-w-48 flex-1 space-y-1.5 sm:max-w-72">
                            <label htmlFor={`${id}-name`} className="text-sm font-medium text-ink">
                                Table name in SQL
                            </label>
                            <input
                                id={`${id}-name`}
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                spellCheck={false}
                                className="field font-mono text-sm"
                            />
                        </div>
                        {name.trim() !== table.name && (
                            <Button type="submit" variant="outline" disabled={disabled || name.trim() === ''}>
                                Rename
                            </Button>
                        )}
                        <p className="w-full text-sm text-gray-600">
                            <span className="font-mono tabular-nums">{table.rows.toLocaleString()}</span>{' '}
                            {plural(table.rows, 'row')},{' '}
                            <span className="font-mono tabular-nums">{table.columns.length}</span>{' '}
                            {plural(table.columns.length, 'column')}
                            {source && (
                                <>
                                    {' · from '}
                                    {source.fileName}
                                    {source.sheet !== undefined && `, sheet ${source.sheet}`} (
                                    <span className="font-mono">{megabytes(source.size)}</span>)
                                    {source.detected && `, ${source.detected}`}
                                </>
                            )}
                        </p>
                    </form>
                    <div className="flex items-start">
                        <Button variant="outline" onClick={() => onRemove(table.name)} disabled={disabled}>
                            <Trash className="mr-1.5 size-4" weight="bold" aria-hidden="true" />
                            Remove table
                        </Button>
                    </div>

                    {source?.format === 'csv' && read && (
                        <details className="lg:col-span-2">
                            <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-medium text-primary-800">
                                Read as: delimiter, header row, encoding
                            </summary>
                            <div className="flex flex-wrap items-end gap-3 pt-2">
                                <SelectField
                                    label="Delimiter"
                                    value={read.delimiter}
                                    onChange={(delimiter) => setRead({ ...read, delimiter })}
                                    options={[
                                        ['', 'Detect'],
                                        ...DELIMITERS.map(({ value, label }) => [value, label] as [string, string]),
                                    ]}
                                />
                                <SelectField
                                    label="Header row"
                                    value={read.header}
                                    onChange={(header) => setRead({ ...read, header: header as ReadOptions['header'] })}
                                    options={[
                                        ['auto', 'Detect'],
                                        ['yes', 'First row is the header'],
                                        ['no', 'No header row'],
                                    ]}
                                />
                                <SelectField
                                    label="Encoding"
                                    value={read.encoding}
                                    onChange={(encoding) =>
                                        setRead({ ...read, encoding: encoding as ReadOptions['encoding'] })
                                    }
                                    options={[
                                        ['utf-8', 'UTF-8'],
                                        ['latin-1', 'Latin-1 (Windows)'],
                                        ['utf-16', 'UTF-16'],
                                    ]}
                                />
                                <Button
                                    variant="outline"
                                    onClick={() => onReread(table.name, read)}
                                    disabled={disabled}
                                >
                                    Read again
                                </Button>
                            </div>
                            <p className="pt-2 text-sm text-gray-600">
                                Reading again replaces the table and its undo steps.
                            </p>
                        </details>
                    )}
                </div>
            )}
        </div>
    );
}

export function SelectField({
    label,
    value,
    onChange,
    options,
    className,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: [string, string][];
    className?: string;
}) {
    const id = useId();
    return (
        <div className={cn('space-y-1.5', className)}>
            <label htmlFor={id} className="block text-sm font-medium text-ink">
                {label}
            </label>
            <select
                id={id}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="field pr-8 text-sm"
            >
                {options.map(([option, text]) => (
                    <option key={option} value={option}>
                        {text}
                    </option>
                ))}
            </select>
        </div>
    );
}

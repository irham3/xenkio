'use client';

import type { ReactNode } from 'react';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Check, Copy, DownloadSimple, GridFour, SlidersHorizontal, Trash } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
    detectDelimiter,
    generateTable,
    parseTable,
    type Alignment,
    type DelimiterOption,
    type TableStyle,
} from '../lib/ascii-table';

const SAMPLE_INPUT = `Name,Role,Status,Notes
Ada Lovelace,Engineer,Active,First programmer
Grace Hopper,Computer scientist,Done,Popularized compiler work
Katherine Johnson,Mathematician,Review,Orbital calculations`;

const DELIMITER_OPTIONS: { value: DelimiterOption; label: string; hint: string }[] = [
    { value: 'auto', label: 'Auto', hint: 'Detect delimiter' },
    { value: ',', label: 'Comma', hint: 'CSV' },
    { value: '\t', label: 'Tab', hint: 'TSV' },
    { value: ';', label: 'Semicolon', hint: 'European CSV' },
    { value: '|', label: 'Pipe', hint: 'Pipe-separated' },
];

const STYLE_OPTIONS: { value: TableStyle; label: string; hint: string }[] = [
    { value: 'ascii', label: 'ASCII', hint: 'Plus, dash and pipe borders' },
    { value: 'unicode', label: 'Box', hint: 'Unicode box-drawing borders' },
    { value: 'markdown', label: 'Markdown', hint: 'GitHub-flavored Markdown table' },
];

const ALIGNMENT_OPTIONS: { value: Alignment; label: string; hint: string }[] = [
    { value: 'auto', label: 'Auto', hint: 'Right-align numeric columns' },
    { value: 'left', label: 'Left', hint: 'Left align every column' },
    { value: 'center', label: 'Center', hint: 'Center align every column' },
    { value: 'right', label: 'Right', hint: 'Right align every column' },
];

export function AsciiTableGeneratorTool() {
    const [input, setInput] = useState<string>(SAMPLE_INPUT);
    const [delimiter, setDelimiter] = useState<DelimiterOption>('auto');
    const [hasHeader, setHasHeader] = useState<boolean>(true);
    const [trimCells, setTrimCells] = useState<boolean>(true);
    const [rowSeparators, setRowSeparators] = useState<boolean>(false);
    const [align, setAlign] = useState<Alignment>('auto');
    const [style, setStyle] = useState<TableStyle>('ascii');
    const [maxColumnWidth, setMaxColumnWidth] = useState<number>(28);
    const [copied, setCopied] = useState<boolean>(false);

    const deferredInput = useDeferredValue(input);

    const detectedDelimiter = useMemo(() => detectDelimiter(deferredInput), [deferredInput]);

    const rows = useMemo(() => parseTable(deferredInput, delimiter, trimCells), [delimiter, deferredInput, trimCells]);

    const tableOutput = useMemo(
        () => generateTable(rows, { style, hasHeader, rowSeparators, align, maxColumnWidth }),
        [align, hasHeader, maxColumnWidth, rowSeparators, rows, style],
    );

    const dataRows = Math.max(0, rows.length - (hasHeader && rows.length > 0 ? 1 : 0));
    const columnCount = rows[0]?.length ?? 0;
    const cellCharacters = useMemo(
        () => rows.reduce((total, row) => row.reduce((sum, cell) => sum + Array.from(cell).length, total), 0),
        [rows],
    );
    const detectedLabel = DELIMITER_OPTIONS.find((option) => option.value === detectedDelimiter)?.label;

    const handleCopy = useCallback(async (): Promise<void> => {
        if (!tableOutput) {
            toast.error('Nothing to copy');
            return;
        }

        try {
            await navigator.clipboard.writeText(tableOutput);
            setCopied(true);
            toast.success('ASCII table copied');
            setTimeout(() => setCopied(false), 2000);
        } catch {
            toast.error('Failed to copy table');
        }
    }, [tableOutput]);

    const handleDownload = useCallback((): void => {
        if (!tableOutput) {
            toast.error('Nothing to download');
            return;
        }

        const blob = new Blob([tableOutput], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'ascii-table.txt';
        anchor.click();
        URL.revokeObjectURL(url);
        toast.success('ASCII table downloaded');
    }, [tableOutput]);

    const handleClear = useCallback((): void => {
        setInput('');
        toast.success('Input cleared');
    }, []);

    return (
        <div className="w-full space-y-6">
            <div className="panel overflow-hidden">
                <div className="space-y-4 border-b border-gray-200 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center gap-2">
                        <SlidersHorizontal className="w-4 h-4 text-gray-500" weight="duotone" />
                        <span className="text-sm font-semibold text-ink">Table options</span>
                        <span className="text-xs text-gray-600">Detected: {detectedLabel}</span>
                    </div>

                    <div className="grid gap-4 lg:grid-cols-2">
                        <ControlGroup label="Table style">
                            {STYLE_OPTIONS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setStyle(option.value)}
                                    title={option.hint}
                                    aria-pressed={style === option.value}
                                    className="inline-flex min-h-11 items-center rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                                >
                                    {option.label}
                                </button>
                            ))}
                        </ControlGroup>

                        <ControlGroup label="Source delimiter">
                            {DELIMITER_OPTIONS.map((option) => (
                                <button
                                    key={option.label}
                                    type="button"
                                    onClick={() => setDelimiter(option.value)}
                                    title={option.hint}
                                    aria-pressed={delimiter === option.value}
                                    className="inline-flex min-h-11 items-center rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                                >
                                    {option.label}
                                </button>
                            ))}
                        </ControlGroup>

                        <ControlGroup label="Alignment">
                            {ALIGNMENT_OPTIONS.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setAlign(option.value)}
                                    title={option.hint}
                                    aria-pressed={align === option.value}
                                    className="inline-flex min-h-11 items-center rounded-full bg-washi-deep px-4 text-sm font-medium text-ink transition-colors aria-pressed:bg-solid aria-pressed:text-white"
                                >
                                    {option.label}
                                </button>
                            ))}
                        </ControlGroup>

                        <div className="space-y-2">
                            <label htmlFor="max-column-width" className="block text-sm font-medium text-ink">
                                Max column width
                            </label>
                            <div className="flex min-h-11 flex-wrap items-center gap-2">
                                <input
                                    id="max-column-width"
                                    type="range"
                                    min={8}
                                    max={100}
                                    value={maxColumnWidth}
                                    disabled={style === 'markdown'}
                                    onChange={(event) => setMaxColumnWidth(Number(event.target.value))}
                                    className="h-11 w-40 accent-primary disabled:opacity-40"
                                />
                                <span className="text-xs text-gray-600 tabular-nums">
                                    {style === 'markdown' ? 'Markdown cells do not wrap' : maxColumnWidth}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-x-6">
                        <CheckboxControl checked={hasHeader} label="First row is header" onChange={setHasHeader} />
                        <CheckboxControl checked={trimCells} label="Trim cell whitespace" onChange={setTrimCells} />
                        <CheckboxControl
                            checked={rowSeparators}
                            label="Separate every row"
                            disabled={style === 'markdown'}
                            onChange={setRowSeparators}
                        />
                    </div>
                </div>

                <div className="grid lg:grid-cols-2">
                    <div className="min-w-0 border-b border-gray-200 p-4 sm:p-5 lg:border-b-0 lg:border-r">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <label htmlFor="ascii-table-input" className="text-sm font-semibold text-ink">
                                Input data
                            </label>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setInput(SAMPLE_INPUT)}
                                    className="btn-secondary px-4 text-sm"
                                >
                                    Sample
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClear}
                                    disabled={!input}
                                    className="btn-secondary gap-1.5 px-4 text-sm"
                                >
                                    <Trash className="w-3.5 h-3.5" weight="duotone" />
                                    Clear
                                </button>
                            </div>
                        </div>
                        <textarea
                            id="ascii-table-input"
                            value={input}
                            onChange={(event) => setInput(event.target.value)}
                            placeholder="Paste CSV, TSV, semicolon-separated, or pipe-separated data..."
                            className="field h-80 resize-y font-mono text-sm leading-relaxed"
                            spellCheck={false}
                        />
                        <p className="mt-2 text-xs text-gray-600">Supports quoted CSV values and multi-line cells</p>
                    </div>

                    <div className="min-w-0 p-4 sm:p-5">
                        <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <GridFour className="w-4 h-4 text-brand" weight="duotone" />
                                <label htmlFor="ascii-table-output" className="text-sm font-semibold text-ink">
                                    Table output
                                </label>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    disabled={!tableOutput}
                                    className="btn-secondary gap-1.5 px-4 text-sm"
                                >
                                    <DownloadSimple className="w-3.5 h-3.5" weight="duotone" />
                                    TXT
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCopy}
                                    disabled={!tableOutput}
                                    className={cn('btn-secondary gap-1.5 px-4 text-sm', copied && 'text-success-700')}
                                >
                                    {copied ? (
                                        <Check className="w-3.5 h-3.5" weight="duotone" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5" weight="duotone" />
                                    )}
                                    {copied ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                        </div>
                        <textarea
                            id="ascii-table-output"
                            value={tableOutput}
                            readOnly
                            wrap="off"
                            placeholder="Your ASCII table will appear here..."
                            className="field h-80 resize-y bg-washi font-mono text-sm leading-relaxed"
                            spellCheck={false}
                        />
                        <p className="mt-2 text-xs text-gray-600">
                            Wide characters and emoji count as two columns; some fonts differ
                        </p>
                    </div>
                </div>
            </div>

            <dl className="panel grid grid-cols-2 gap-px overflow-hidden bg-gray-200 md:grid-cols-4">
                <Stat label="Data rows" value={dataRows} />
                <Stat label="Columns" value={columnCount} />
                <Stat label="Input chars" value={cellCharacters} />
                <Stat label="Output lines" value={tableOutput ? tableOutput.split('\n').length : 0} />
            </dl>
        </div>
    );
}

function Stat({ label, value }: { label: string; value: number }) {
    return (
        <div className="flex flex-col-reverse gap-0.5 bg-surface px-4 py-3">
            <dt className="text-xs text-gray-600">{label}</dt>
            <dd className="text-2xl font-semibold tabular-nums text-ink">{value.toLocaleString('en-US')}</dd>
        </div>
    );
}

function ControlGroup({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="space-y-2" role="group" aria-label={label}>
            <p className="block text-sm font-medium text-ink">{label}</p>
            <div className="flex flex-wrap gap-1.5">{children}</div>
        </div>
    );
}

function CheckboxControl({
    checked,
    label,
    disabled = false,
    onChange,
}: {
    checked: boolean;
    label: string;
    disabled?: boolean;
    onChange: (value: boolean) => void;
}) {
    return (
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink">
            <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={(event) => onChange(event.target.checked)}
                className="h-5 w-5 shrink-0 accent-primary"
            />
            {label}
        </label>
    );
}

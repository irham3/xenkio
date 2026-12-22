'use client';

import { useCallback, useDeferredValue, useId, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Choices, Leaf, Spread } from '@/components/tools/spread';
import { SliderRow } from '@/features/box-shadow/components/css-sheet';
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
    const groupName = useId();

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

    const check = (label: string, checked: boolean, onChange: (value: boolean) => void, disabled = false) => (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink has-disabled:text-gray-500">
            <input
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={(event) => onChange(event.target.checked)}
                className="size-[1.125rem] shrink-0 accent-primary"
            />
            {label}
        </label>
    );

    return (
        <Spread
            toolbar={
                <>
                    <Choices
                        legend="Table style"
                        name={`${groupName}style`}
                        value={style}
                        options={STYLE_OPTIONS}
                        onChange={setStyle}
                    />
                    {check('First row is header', hasHeader, setHasHeader)}
                    {check('Trim cell whitespace', trimCells, setTrimCells)}
                    {check('Separate every row', rowSeparators, setRowSeparators, style === 'markdown')}
                </>
            }
        >
            <Leaf
                title="Input data"
                htmlFor="ascii-table-input"
                actions={
                    <button type="button" onClick={() => setInput(SAMPLE_INPUT)} className="link-action">
                        Use the sample
                    </button>
                }
                foot={
                    <>
                        <p>Supports quoted CSV values and multi-line cells. Detected: {detectedLabel}</p>
                        <p>
                            {dataRows.toLocaleString('en-US')} data rows, {columnCount} columns,{' '}
                            {cellCharacters.toLocaleString('en-US')} characters
                        </p>
                    </>
                }
            >
                <textarea
                    id="ascii-table-input"
                    value={input}
                    onChange={(event) => setInput(event.target.value)}
                    placeholder="Paste CSV, TSV, semicolon-separated or pipe-separated data"
                    className="ruled"
                    spellCheck={false}
                />
                <Choices
                    legend="Source delimiter"
                    showLegend
                    name={`${groupName}delimiter`}
                    value={delimiter}
                    options={DELIMITER_OPTIONS}
                    onChange={setDelimiter}
                />
            </Leaf>

            <Leaf
                title="Table"
                actions={
                    tableOutput ? (
                        <>
                            <button type="button" onClick={handleDownload} className="link-action">
                                Download TXT
                            </button>
                            <button type="button" onClick={handleCopy} className="btn-primary">
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </>
                    ) : null
                }
                foot={
                    <p>
                        {tableOutput ? tableOutput.split('\n').length : 0} lines. Wide characters and emoji count as two
                        columns, so some fonts differ
                    </p>
                }
            >
                <pre id="ascii-table-output" className="ruled whitespace-pre" tabIndex={0} aria-label="Table output">
                    {tableOutput || <span className="text-gray-600">The table appears here as you type</span>}
                </pre>
                <Choices
                    legend="Alignment"
                    showLegend
                    name={`${groupName}align`}
                    value={align}
                    options={ALIGNMENT_OPTIONS}
                    onChange={setAlign}
                />
                {style === 'markdown' ? (
                    <p className="text-gray-600">Markdown cells do not wrap</p>
                ) : (
                    <SliderRow
                        label="Max column width"
                        shown={maxColumnWidth}
                        value={maxColumnWidth}
                        min={8}
                        max={100}
                        onChange={setMaxColumnWidth}
                    />
                )}
            </Leaf>
        </Spread>
    );
}

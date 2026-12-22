'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { toast } from 'sonner';
import { CopyButton } from '@/components/shared';
import { Choices, ErrorSlip, Example, Leaf, Spread } from '@/components/tools/spread';
import { Switch } from '@/components/ui/switch';
import { generateCsvData, toCsv, type ConvertOptions, type CsvTable, type Delimiter } from '../lib/converter';
import { JsonSyntaxError, parseJson, stringifyJson } from '../../json-formatter/lib/json-parse';
import { JsonEditor } from './json-editor';
import { CsvViewer } from './csv-viewer';

const SAMPLE_JSON = [
    {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        roles: ['admin', 'editor'],
        details: {
            age: 30,
            city: 'New York',
        },
    },
    {
        id: 2,
        name: 'Jane Smith',
        email: 'jane@example.com',
        roles: ['user'],
        details: {
            age: 25,
            city: 'London',
        },
    },
];

const DELIMITERS: { id: string; value: Delimiter; label: string }[] = [
    { id: 'comma', value: ',', label: 'Comma (,)' },
    { id: 'semicolon', value: ';', label: 'Semicolon (;)' },
    { id: 'tab', value: '\t', label: 'Tab (\\t)' },
    { id: 'pipe', value: '|', label: 'Pipe (|)' },
];

// The preview renders this many rows; the CSV itself always contains every row.
const PREVIEW_ROW_LIMIT = 500;

const VIEWS = [
    { value: 'csv', label: 'CSV text' },
    { value: 'table', label: 'Table preview' },
] as const;

interface ConversionError {
    message: string;
    position: number | null;
}

function toConversionError(error: unknown): ConversionError {
    return {
        message: error instanceof Error ? error.message : 'Conversion failed',
        position: error instanceof JsonSyntaxError ? error.position : null,
    };
}

export function JsonToCsvTool() {
    const [input, setInput] = useState('');
    const [output, setOutput] = useState('');
    const [tableData, setTableData] = useState<CsvTable | null>(null);
    const [error, setError] = useState<ConversionError | null>(null);
    const [options, setOptions] = useState<ConvertOptions>({
        delimiter: ',',
        flatten: true,
        escapeFormulas: true,
    });
    const [addBom, setAddBom] = useState(true);
    const [view, setView] = useState<'csv' | 'table'>('csv');
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleConvert = useCallback(() => {
        if (!input.trim()) {
            setOutput('');
            setTableData(null);
            setError(null);
            return;
        }

        try {
            const table = generateCsvData(input, options);

            setOutput(toCsv(table, options.delimiter));
            setTableData(table);
            setError(null);
        } catch (err) {
            // Stale output is cleared so an old CSV is never downloaded for new input.
            setOutput('');
            setTableData(null);
            setError(toConversionError(err));
        }
    }, [input, options]);

    // Auto-convert on input change with debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            handleConvert();
        }, 500);
        return () => clearTimeout(timer);
    }, [handleConvert]);

    const handleDownload = () => {
        if (!output) return;
        // The byte order mark makes Excel read the file as UTF-8.
        const blob = new Blob([addBom ? '\uFEFF' : '', output], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'converted_data.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast.success('CSV file downloaded');
    };

    const loadSample = () => {
        const json = JSON.stringify(SAMPLE_JSON, null, 2);
        setInput(json);
    };

    const formatJson = () => {
        try {
            setInput(stringifyJson(parseJson(input), '  '));
            setError(null);
            toast.success('JSON formatted');
        } catch (err) {
            toast.error('Invalid JSON content');
            setError(toConversionError(err));
        }
    };

    // File Upload Handling
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        readFile(file);
    };

    const readFile = (file: File) => {
        if (file.type !== 'application/json' && !file.name.toLowerCase().endsWith('.json')) {
            toast.error('Please upload a valid JSON file');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result !== 'string') return;
            setInput(reader.result);
            toast.success('File loaded');
        };
        reader.onerror = () => toast.error('Could not read the file');
        reader.readAsText(file);
    };

    const onDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const onDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const onDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) readFile(file);
    };

    const example = '[{"name":"Tea","price":3}]';
    const rowCount = tableData?.rows.length ?? 0;

    return (
        <Spread
            toolbar={
                <>
                    <label className="flex min-h-11 items-center gap-2 text-ink">
                        Delimiter
                        <select
                            id="delimiter"
                            value={DELIMITERS.find((d) => d.value === options.delimiter)?.id}
                            onChange={(event) => {
                                const delimiter = DELIMITERS.find((d) => d.id === event.target.value)?.value;
                                if (delimiter) setOptions((prev) => ({ ...prev, delimiter }));
                            }}
                            className="field w-auto"
                        >
                            {DELIMITERS.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-ink">
                        <Switch
                            checked={options.flatten}
                            onCheckedChange={(flatten) => setOptions((prev) => ({ ...prev, flatten }))}
                        />
                        Flatten object
                    </label>
                    <label
                        className="flex min-h-11 cursor-pointer items-center gap-2 text-ink"
                        title="Prefix text starting with =, +, - or @ with an apostrophe so spreadsheets do not run it as a formula"
                    >
                        <Switch
                            checked={options.escapeFormulas}
                            onCheckedChange={(escapeFormulas) => setOptions((prev) => ({ ...prev, escapeFormulas }))}
                        />
                        Escape formulas
                    </label>
                    <label
                        className="flex min-h-11 cursor-pointer items-center gap-2 text-ink"
                        title="Add a UTF-8 byte order mark to the downloaded file so Excel shows accents correctly"
                    >
                        <Switch checked={addBom} onCheckedChange={setAddBom} />
                        Excel BOM
                    </label>
                </>
            }
        >
            <Leaf
                title="JSON"
                htmlFor="json-input"
                actions={
                    <>
                        <button type="button" onClick={loadSample} className="link-action">
                            Use the sample
                        </button>
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="link-action">
                            Open file
                        </button>
                        <button type="button" onClick={formatJson} disabled={!input.trim()} className="link-action">
                            Format JSON
                        </button>
                    </>
                }
                foot={`${input.length.toLocaleString()} characters`}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    accept=".json,application/json"
                    className="hidden"
                />
                {error && <ErrorSlip>{error.message}</ErrorSlip>}
                <div
                    className="relative h-96 border-y border-gray-200"
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                >
                    {isDragging && (
                        <p className="absolute inset-0 z-20 flex items-center justify-center bg-[#ffe08a] text-lg font-semibold text-[#0a1a2a]">
                            Drop JSON file here
                        </p>
                    )}
                    <JsonEditor
                        id="json-input"
                        value={input}
                        onChange={setInput}
                        errorPosition={error?.position ?? null}
                        placeholder="Paste JSON or drop a file"
                    />
                </div>
                {input && <CopyButton value={input} label="Copy JSON" className="self-start" />}
            </Leaf>
            <Leaf
                title="CSV"
                actions={
                    output && (
                        <>
                            <CopyButton value={output} />
                            <button type="button" onClick={handleDownload} className="btn-primary px-4">
                                <DownloadSimple aria-hidden="true" weight="bold" className="size-4" />
                                Download
                            </button>
                        </>
                    )
                }
                foot={
                    tableData &&
                    `${rowCount.toLocaleString()} ${rowCount === 1 ? 'row' : 'rows'}, ${tableData.headers.length} ${tableData.headers.length === 1 ? 'column' : 'columns'}`
                }
            >
                {output && tableData ? (
                    <>
                        <Choices legend="View" name="csv-view" value={view} options={VIEWS} onChange={setView} />
                        {view === 'csv' ? (
                            <div className="h-96 border-y border-gray-200">
                                <CsvViewer value={output} delimiter={options.delimiter} />
                            </div>
                        ) : (
                            <div
                                tabIndex={0}
                                role="region"
                                aria-label="Table preview"
                                className="max-h-96 overflow-auto"
                            >
                                <table className="w-full min-w-max text-left text-sm">
                                    <thead className="sticky top-0 bg-surface">
                                        <tr className="border-b-2 border-gray-300">
                                            {tableData.headers.map((header, i) => (
                                                <th
                                                    key={i}
                                                    className="px-3 py-2 font-semibold whitespace-nowrap text-ink"
                                                >
                                                    {header}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {tableData.rows.slice(0, PREVIEW_ROW_LIMIT).map((row, i) => (
                                            <tr key={i} className="border-b border-gray-200">
                                                {row.map((cell, j) => (
                                                    <td
                                                        key={j}
                                                        title={cell}
                                                        className="max-w-xs truncate px-3 py-2 whitespace-pre text-ink"
                                                    >
                                                        {cell || <span className="text-gray-600">empty</span>}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {rowCount > PREVIEW_ROW_LIMIT && (
                                    <p className="py-3 text-gray-600">
                                        Preview shows the first {PREVIEW_ROW_LIMIT} of {rowCount.toLocaleString()} rows.
                                        Copy and Download include all of them.
                                    </p>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    !error && (
                        <Example
                            from={example}
                            to={toCsv(generateCsvData(example, options), options.delimiter)}
                            onTry={() => setInput(example)}
                        />
                    )
                )}
            </Leaf>
        </Spread>
    );
}

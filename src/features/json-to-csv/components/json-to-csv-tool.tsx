'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
    Copy,
    DownloadSimple,
    Trash,
    FileJs,
    FileXls,
    CaretRight,
    BracketsCurly,
    UploadSimple,
    Table as Table,
    FileText,
    WarningCircle,
} from '@phosphor-icons/react/dist/ssr';
import { EmptyState } from '@/components/shared';
import { generateCsvData, toCsv, type ConvertOptions, type CsvTable, type Delimiter } from '../lib/converter';
import { JsonSyntaxError, parseJson, stringifyJson } from '../../json-formatter/lib/json-parse';
import { toast } from 'sonner';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
    const [activeTab, setActiveTab] = useState<'csv' | 'table'>('csv');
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

    const handleCopy = async (text: string) => {
        if (!text) return;
        try {
            await navigator.clipboard.writeText(text);
            toast.success('Copied to clipboard');
        } catch {
            toast.error('Failed to copy');
        }
    };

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

    const clearAll = () => {
        setInput('');
        setOutput('');
        setTableData(null);
        setError(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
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

    return (
        <div className="flex flex-col gap-6 lg:h-[calc(100vh-140px)] lg:min-h-[600px]">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".json,application/json"
                className="hidden"
            />

            {/* Toolbar */}
            <div className="panel p-4 flex flex-col md:flex-row md:flex-wrap items-center justify-between gap-4 shrink-0">
                <div className="flex flex-wrap items-center gap-6 w-full md:w-auto justify-between md:justify-start">
                    <div className="flex items-center gap-3">
                        <Label htmlFor="delimiter" className="text-sm font-medium text-gray-700 whitespace-nowrap">
                            Delimiter
                        </Label>
                        <Select
                            value={DELIMITERS.find((d) => d.value === options.delimiter)?.id}
                            onValueChange={(id) => {
                                const delimiter = DELIMITERS.find((d) => d.id === id)?.value;
                                if (delimiter) setOptions((prev) => ({ ...prev, delimiter }));
                            }}
                        >
                            <SelectTrigger id="delimiter" className="w-[130px] h-11 text-sm bg-surface border-gray-300">
                                <SelectValue placeholder="Select" />
                            </SelectTrigger>
                            <SelectContent>
                                {DELIMITERS.map((d) => (
                                    <SelectItem key={d.id} value={d.id}>
                                        {d.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="h-6 w-px bg-gray-200 hidden md:block"></div>

                    <div className="flex items-center gap-3">
                        <Label
                            htmlFor="flatten"
                            className="text-sm font-medium text-gray-700 cursor-pointer select-none"
                        >
                            Flatten object
                        </Label>
                        <Switch
                            id="flatten"
                            checked={options.flatten}
                            onCheckedChange={(val) => setOptions((prev) => ({ ...prev, flatten: val }))}
                        />
                    </div>

                    <div
                        className="flex items-center gap-3"
                        title="Prefix text starting with =, +, - or @ with an apostrophe so spreadsheets do not run it as a formula"
                    >
                        <Label
                            htmlFor="escape-formulas"
                            className="text-sm font-medium text-gray-700 cursor-pointer select-none"
                        >
                            Escape formulas
                        </Label>
                        <Switch
                            id="escape-formulas"
                            checked={options.escapeFormulas}
                            onCheckedChange={(val) => setOptions((prev) => ({ ...prev, escapeFormulas: val }))}
                        />
                    </div>

                    <div
                        className="flex items-center gap-3"
                        title="Add a UTF-8 byte order mark to the downloaded file so Excel shows accents correctly"
                    >
                        <Label
                            htmlFor="excel-bom"
                            className="text-sm font-medium text-gray-700 cursor-pointer select-none"
                        >
                            Excel BOM
                        </Label>
                        <Switch id="excel-bom" checked={addBom} onCheckedChange={setAddBom} />
                    </div>
                </div>

                <div className="flex items-center gap-2 self-end md:self-auto w-full md:w-auto justify-end">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={loadSample}
                        className="text-sm h-11 text-primary-600 hover:bg-primary-50 px-3 font-medium"
                    >
                        Load sample
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearAll}
                        className="text-sm h-11 text-error-600 hover:text-red-700 hover:bg-error-50 px-3 font-medium"
                    >
                        <Trash className="w-4 h-4 mr-1.5" weight="duotone" />
                        Clear all
                    </Button>
                </div>
            </div>

            {/* Main Area */}
            <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
                {/* JSON Input Panel */}
                <div className="panel flex-1 flex flex-col min-h-96 lg:min-h-0 overflow-hidden relative group">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
                        <div className="flex items-center gap-2">
                            <FileJs className="w-4 h-4 text-gray-500" />
                            <span className="font-semibold text-gray-700 text-sm">JSON input</span>
                            {error && (
                                <div
                                    role="alert"
                                    title={error.message}
                                    className="flex items-center gap-1.5 ml-3 px-2 py-0.5 bg-error-50 text-error-600 rounded text-xs font-medium"
                                >
                                    <WarningCircle className="w-3 h-3 shrink-0" weight="duotone" />
                                    <span className="line-clamp-2">{error.message}</span>
                                </div>
                            )}
                        </div>
                        <div className="flex gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-11 w-11 hover:bg-washi-deep"
                                onClick={() => fileInputRef.current?.click()}
                                title="Upload JSON file"
                            >
                                <UploadSimple className="w-4 h-4 text-gray-500" weight="duotone" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-11 w-11 hover:bg-washi-deep"
                                onClick={() => handleCopy(input)}
                                title="Copy JSON"
                            >
                                <Copy className="w-4 h-4 text-gray-500" weight="duotone" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-11 w-11 hover:bg-washi-deep"
                                onClick={formatJson}
                                title="Format JSON"
                            >
                                <BracketsCurly className="w-4 h-4 text-gray-500" weight="duotone" />
                            </Button>
                        </div>
                    </div>

                    <div className="flex-1 relative" onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
                        {isDragging && (
                            <div className="absolute inset-0 z-20 bg-primary-50/90 flex flex-col items-center justify-center border-2 border-dashed border-primary-300 m-2 rounded-lg animate-in fade-in zoom-in duration-200">
                                <UploadSimple className="w-12 h-12 text-primary-700 mb-2" weight="duotone" />
                                <p className="text-lg font-semibold text-primary-700">Drop JSON file here</p>
                            </div>
                        )}
                        <JsonEditor
                            value={input}
                            onChange={setInput}
                            errorPosition={error?.position ?? null}
                            placeholder="Paste JSON or drop a file"
                            className="absolute inset-0 border-0"
                        />
                    </div>
                </div>

                {/* Conversion Arrow (Visible on Desktop) */}
                <div className="hidden lg:flex flex-col items-center justify-center text-gray-300 gap-2">
                    <CaretRight className="w-8 h-8 text-gray-300" weight="duotone" />
                </div>

                {/* Output Panel (CSV / Table) */}
                <div className="panel flex-1 flex flex-col min-h-96 lg:min-h-0 overflow-hidden">
                    <Tabs
                        value={activeTab}
                        onValueChange={(v) => setActiveTab(v === 'table' ? 'table' : 'csv')}
                        className="flex flex-1 flex-col"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-gray-100 bg-gray-50 shrink-0">
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-2">
                                    <FileXls className="w-4 h-4 text-gray-500" weight="duotone" />
                                    <span className="font-semibold text-gray-700 text-sm">Output</span>
                                </div>

                                <TabsList>
                                    <TabsTrigger value="csv" className="h-10 text-xs px-3">
                                        <FileText className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                        CSV text
                                    </TabsTrigger>
                                    <TabsTrigger value="table" className="h-10 text-xs px-3">
                                        <Table className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                        Table preview
                                    </TabsTrigger>
                                </TabsList>
                            </div>

                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-11 text-xs"
                                    onClick={() => handleCopy(output)}
                                    disabled={!output}
                                    title="Copy CSV"
                                >
                                    <Copy className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                    Copy
                                </Button>
                                <Button
                                    variant="default"
                                    size="sm"
                                    className="h-11 text-xs"
                                    onClick={handleDownload}
                                    disabled={!output}
                                >
                                    <DownloadSimple className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                                    Download
                                </Button>
                            </div>
                        </div>

                        <div className="flex-1 relative bg-surface overflow-hidden">
                            <TabsContent
                                value="csv"
                                className="absolute inset-0 m-0 p-0 h-full w-full data-[state=inactive]:hidden"
                            >
                                <CsvViewer
                                    value={output}
                                    delimiter={options.delimiter}
                                    placeholder="CSV output appears here"
                                />
                            </TabsContent>

                            <TabsContent
                                value="table"
                                className="absolute inset-0 m-0 p-0 h-full w-full overflow-auto data-[state=inactive]:hidden bg-surface"
                            >
                                {tableData && tableData.headers.length > 0 ? (
                                    <div className="w-full h-full overflow-auto">
                                        <table className="w-full text-sm text-left border-collapse min-w-max">
                                            <thead className="bg-gray-50 sticky top-0 z-10 shadow-sm">
                                                <tr>
                                                    {tableData.headers.map((header, i) => (
                                                        <th
                                                            key={i}
                                                            className="px-4 py-3 font-semibold text-gray-700 border-b border-r border-gray-200 last:border-r-0 whitespace-nowrap bg-gray-50"
                                                        >
                                                            {header}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {tableData.rows.slice(0, PREVIEW_ROW_LIMIT).map((row, i) => (
                                                    <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                                        {row.map((cell, j) => (
                                                            <td
                                                                key={j}
                                                                className="px-4 py-2 text-gray-600 border-r border-gray-100 last:border-r-0 whitespace-pre max-w-xs truncate"
                                                                title={cell}
                                                            >
                                                                {cell || <span className="text-gray-300 ">empty</span>}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {tableData.rows.length > PREVIEW_ROW_LIMIT && (
                                            <p className="px-4 py-3 text-xs text-gray-500">
                                                Preview shows the first {PREVIEW_ROW_LIMIT} of{' '}
                                                {tableData.rows.length.toLocaleString()} rows. Copy and Download include
                                                all of them.
                                            </p>
                                        )}
                                    </div>
                                ) : (
                                    <EmptyState className="h-full">
                                        Enter valid JSON to see the table preview
                                    </EmptyState>
                                )}
                            </TabsContent>
                        </div>
                    </Tabs>
                </div>
            </div>
        </div>
    );
}

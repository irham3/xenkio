'use client';

import { useState } from 'react';
import { Leaf, Spread } from '@/components/tools/spread';
import { FileImport, useFileImport } from '@/features/data-verifier/components/file-import';
import { cn } from '@/lib/utils';
import type { NumberFormat } from '../types';

interface PasteZoneProps {
    text: string;
    onTextChange: (text: string) => void;
    numberFormat: NumberFormat;
    onNumberFormatChange: (format: NumberFormat) => void;
    onSubmit: () => void;
}

const EXAMPLE = [
    { month: 'January', visits: 420 },
    { month: 'February', visits: 610 },
    { month: 'March', visits: 540 },
    { month: 'April', visits: 880 },
];
const EXAMPLE_TEXT = ['Month\tVisits', ...EXAMPLE.map((row) => `${row.month}\t${row.visits}`)].join('\n');
const TALLEST = Math.max(...EXAMPLE.map((row) => row.visits));

export function PasteZone({ text, onTextChange, numberFormat, onNumberFormatChange, onSubmit }: PasteZoneProps) {
    const [dragOver, setDragOver] = useState(false);
    const fileImport = useFileImport(onTextChange);
    const lines = text.split(/\r\n|\r|\n/).filter((line) => line.trim()).length;

    return (
        <div
            onDragOver={(event) => {
                event.preventDefault();
                setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(event) => {
                event.preventDefault();
                setDragOver(false);
                const file = event.dataTransfer.files[0];
                if (file) void fileImport.importFile(file);
            }}
        >
            <Spread>
                <Leaf
                    title="Paste your table"
                    htmlFor="table-data"
                    className={cn('transition-colors', dragOver && 'bg-primary-50')}
                    foot={lines > 0 ? `${lines.toLocaleString()} ${lines === 1 ? 'line' : 'lines'}` : null}
                >
                    <textarea
                        id="table-data"
                        value={text}
                        onChange={(event) => onTextChange(event.target.value)}
                        placeholder="Copy cells from Excel or Google Sheets, or drop a CSV or Excel file here"
                        spellCheck={false}
                        className="ruled"
                    />
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
                        <FileImport controller={fileImport} />
                        <label className="flex items-center gap-2 text-ink">
                            Numbers look like
                            <select
                                value={numberFormat}
                                onChange={(event) =>
                                    onNumberFormatChange(
                                        event.target.value === '.' ? '.' : event.target.value === ',' ? ',' : 'auto',
                                    )
                                }
                                className="field w-auto"
                            >
                                <option value="auto">Detect</option>
                                <option value=".">1,234.56</option>
                                <option value=",">1.234,56</option>
                            </select>
                        </label>
                    </div>
                    <button
                        type="button"
                        onClick={onSubmit}
                        disabled={!text.trim()}
                        className="btn-primary self-start max-sm:w-full"
                    >
                        Draw the charts
                    </button>
                </Leaf>

                <Leaf title="Charts and totals">
                    <div className="flex flex-1 flex-col items-start justify-center gap-4 py-4">
                        <p className="text-gray-600">For example, four rows become this</p>
                        <div
                            aria-hidden="true"
                            className="theme-fixed w-full max-w-md rotate-[0.6deg] bg-white p-5 text-[#0a1a2a] shadow-[0_8px_18px_var(--color-shade)]"
                        >
                            <p className="font-semibold">Visits by month</p>
                            <div className="mt-3 flex h-40 items-end gap-3">
                                {EXAMPLE.map((row) => (
                                    <div key={row.month} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                                        <span className="text-center font-mono text-[0.9375rem]">{row.visits}</span>
                                        <span
                                            className="bg-[#0272ad]"
                                            style={{ height: `${(row.visits / TALLEST) * 72}%` }}
                                        />
                                        <span className="mt-1.5 text-center text-[0.9375rem]">
                                            {row.month.slice(0, 3)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <button type="button" onClick={() => onTextChange(EXAMPLE_TEXT)} className="link-action">
                            Try this example
                        </button>
                    </div>
                </Leaf>
            </Spread>
        </div>
    );
}

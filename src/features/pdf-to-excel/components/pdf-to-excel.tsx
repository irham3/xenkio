'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import Link from 'next/link';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ErrorSlip } from '@/components/tools/spread';
import { save } from '@/lib/batch-download';
import { useDropzone } from '@/lib/file-drop';
import { toCsv, toXlsx } from '../lib/export';
import { openDocument, readPages } from '../lib/read';
import { findTables, toGrid, type Table } from '../lib/tables';
import { PdfToExcelScene } from './pdf-to-excel-scene';
import { SplitEditor } from './split-editor';

const PREVIEW_ROWS = 100;

interface Source {
    name: string;
    document: PDFDocumentProxy;
    tables: Table[];
    textless: number;
}

/** A split in the middle of the widest column, for the person to drag into place. */
function withExtraSplit(splits: number[], table: Table): number[] {
    const items = table.parts.flatMap((part) => part.lines.flatMap((line) => line.items));
    const edges = [
        Math.min(...items.map((item) => item.x)),
        ...splits,
        Math.max(...items.map((item) => item.x + item.width)),
    ];
    let widest = 0;
    for (let i = 1; i < edges.length - 1; i++) {
        if (edges[i + 1] - edges[i] > edges[widest + 1] - edges[widest]) widest = i;
    }
    return [...splits, (edges[widest] + edges[widest + 1]) / 2].sort((a, b) => a - b);
}

export function PdfToExcel() {
    const [source, setSource] = useState<Source | null>(null);
    const [splits, setSplits] = useState<number[][]>([]);
    const [selected, setSelected] = useState(0);
    const [partIndex, setPartIndex] = useState(0);
    const [reading, setReading] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const job = useRef<AbortController | null>(null);

    useEffect(() => () => job.current?.abort(), []);
    useEffect(() => () => void source?.document.loadingTask.destroy(), [source]);

    const open = async (file: File) => {
        job.current?.abort();
        const controller = new AbortController();
        job.current = controller;
        setSource(null);
        setError(null);
        setReading(file.name);
        try {
            const document = await openDocument(file);
            const pages = await readPages(document, controller.signal);
            const tables = findTables(pages);
            setSplits(tables.map((table) => table.splits));
            setSelected(0);
            setPartIndex(0);
            const textless = pages.filter((page) => page.items.length === 0).length;
            setSource({ name: file.name.replace(/\.pdf$/i, ''), document, tables, textless });
        } catch (failure) {
            if (controller.signal.aborted) return;
            setError(
                failure instanceof Error && failure.name === 'PasswordException'
                    ? 'This PDF is password-protected. Remove the password with Protect/Unlock PDF first.'
                    : 'This file could not be read as a PDF.',
            );
        } finally {
            if (job.current === controller) setReading(null);
        }
    };

    const grids = useMemo(
        () => source?.tables.map((table, index) => toGrid(table, splits[index])) ?? [],
        [source, splits],
    );
    const table = source?.tables[selected];
    const grid = grids[selected];
    const current = splits[selected];
    const part = table?.parts[partIndex];

    const setCurrent = (next: number[]) => setSplits(splits.map((value, i) => (i === selected ? next : value)));

    const dropzone = useDropzone({
        onDrop: ([file]) => file && void open(file),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
    });

    const scanned = source && source.textless > 0;

    const notes = (
        <>
            {error && <ErrorSlip>{error}</ErrorSlip>}
            {reading && (
                <p role="status" className="break-all text-gray-600">
                    Reading {reading}…
                </p>
            )}
            {scanned && (
                <p role="status" className="text-ink">
                    {source.textless === 1 ? '1 page has' : `${source.textless} pages have`} no text, probably a scan,
                    and cannot be read here.{' '}
                    <Link href="/tools/searchable-pdf" className="font-semibold text-brand underline">
                        Searchable PDF
                    </Link>{' '}
                    adds a text layer with OCR; open its result here.
                </p>
            )}
            {source && source.tables.length === 0 && (
                <p role="status" className="text-ink">
                    No table was found. A table needs at least two lines with text in two or more columns.
                </p>
            )}
        </>
    );

    if (!source) {
        return (
            <div className="w-full space-y-4">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a PDF here"
                    hint="Tables with selectable text become Excel or CSV"
                    action={reading ? 'Reading the PDF' : 'Choose a PDF'}
                    disabled={reading !== null}
                    onFiles={([file]) => file && void open(file)}
                    scene={<PdfToExcelScene />}
                />
                {notes}
            </div>
        );
    }

    return (
        <div className="w-full space-y-5">
            <p className="text-xl font-semibold break-all text-ink">{source.name}.pdf</p>
            {notes}

            {table && grid && current && part ? (
                <>
                    <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                        <div className="tool-stage min-w-0 space-y-3">
                            <SplitEditor
                                document={source.document}
                                part={part}
                                splits={current}
                                onChange={setCurrent}
                            />
                            <p className="text-gray-600">
                                Drag a line to move a column split, double-click the page to add one, or press Delete on
                                a focused line.
                            </p>
                        </div>

                        <div className="tool-side space-y-5">
                            <label className="block space-y-2 font-medium text-ink">
                                <span className="block">Table</span>
                                <select
                                    value={selected}
                                    onChange={(event) => {
                                        setSelected(Number(event.target.value));
                                        setPartIndex(0);
                                    }}
                                    className="field w-full font-normal"
                                >
                                    {source.tables.map((entry, index) => (
                                        <option key={index} value={index}>
                                            {index + 1} of {source.tables.length}, page {entry.parts[0].page}
                                            {entry.parts.length > 1 && ` to ${entry.parts.at(-1)?.page}`}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            {table.parts.length > 1 && (
                                <label className="block space-y-2 font-medium text-ink">
                                    <span className="block">Show page</span>
                                    <select
                                        value={partIndex}
                                        onChange={(event) => setPartIndex(Number(event.target.value))}
                                        className="field w-full font-normal"
                                    >
                                        {table.parts.map((entry, index) => (
                                            <option key={entry.page} value={index}>
                                                {entry.page}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    onClick={() => setCurrent(withExtraSplit(current, table))}
                                    className="btn-secondary"
                                >
                                    Add split
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCurrent(current.slice(0, -1))}
                                    disabled={current.length === 0}
                                    className="btn-secondary"
                                >
                                    Remove last
                                </button>
                            </div>
                            <div className="tool-action space-y-3 border-t border-dashed border-gray-300 pt-4">
                                <button
                                    type="button"
                                    onClick={() => void toXlsx(grids).then((blob) => save(blob, `${source.name}.xlsx`))}
                                    className="btn-primary min-h-12 w-full"
                                >
                                    <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                                    {grids.length > 1 ? `Excel file, ${grids.length} sheets` : 'Excel file'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        void toCsv(grid).then((blob) =>
                                            save(blob, `${source.name}-table-${selected + 1}.csv`),
                                        )
                                    }
                                    className="btn-secondary w-full"
                                >
                                    This table as CSV
                                </button>
                                <AddFiles dropzone={dropzone} label="Choose another PDF" />
                            </div>
                        </div>
                    </div>

                    <div className="max-h-[28rem] overflow-auto">
                        <table className="w-full border-collapse text-[0.9375rem] text-ink">
                            <tbody>
                                {grid.rows.slice(0, PREVIEW_ROWS).map((row, r) => (
                                    <tr key={r} className="border-b border-dashed border-gray-300">
                                        {row.map((cell, c) => {
                                            const merge = grid.merges.find((m) => m.row === r && m.from === c);
                                            const covered = grid.merges.some(
                                                (m) => m.row === r && c > m.from && c <= m.to,
                                            );
                                            return covered ? null : (
                                                <td
                                                    key={c}
                                                    colSpan={merge ? merge.to - merge.from + 1 : 1}
                                                    className="px-3 py-2"
                                                >
                                                    {cell}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {grid.rows.length > PREVIEW_ROWS && (
                        <p className="text-gray-600">
                            Showing {PREVIEW_ROWS} of {grid.rows.length} rows. The files have them all.
                        </p>
                    )}
                </>
            ) : (
                <AddFiles dropzone={dropzone} label="Choose another PDF" />
            )}
        </div>
    );
}

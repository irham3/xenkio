'use client';

import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { saveAs } from 'file-saver';
import { useState } from 'react';
import { Choice } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { DELIMITERS } from '../lib/delimiter';
import { EXPORT_FORMATS, MARKDOWN_ROW_LIMIT, type ExportFormat, type ExportSettings } from '../lib/export';
import { viewClauses, type TableInfo, type ViewState } from '../lib/studio';
import type { SqlDialect } from '../lib/writers';
import { SelectField } from './table-bar';
import { plural } from '../lib/plural';

interface ExportPanelProps {
    table: TableInfo;
    view: ViewState;
    onExport: (format: ExportFormat, settings: ExportSettings) => Promise<{ blob: Blob; ms: number } | undefined>;
    disabled: boolean;
}

const sizeText = (bytes: number) =>
    bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function Check({
    label,
    checked,
    onChange,
}: {
    label: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
            <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
                className="size-4 accent-[var(--color-solid)]"
            />
            {label}
        </label>
    );
}

/** Step 3: the one main action. Exports the active table, or only the rows the grid shows. */
export function ExportPanel({ table, view, onExport, disabled }: ExportPanelProps) {
    const [format, setFormat] = useState<ExportFormat>('csv');
    const [csv, setCsv] = useState<ExportSettings['csv']>({
        delimiter: ',',
        quote: 'minimal',
        lineEnding: '\r\n',
        guardFormulas: true,
        bom: false,
    });
    const [sql, setSql] = useState<ExportSettings['sql']>({ dialect: 'postgres', createTable: true });
    const [onlyView, setOnlyView] = useState(true);
    const [saved, setSaved] = useState('');

    const filtered = view.search.trim() !== '' || Object.values(view.filters).some((value) => value.trim() !== '');
    const narrowed = filtered || view.sort !== null;
    const meta = EXPORT_FORMATS.find((entry) => entry.value === format) ?? EXPORT_FORMATS[0];

    const run = async () => {
        setSaved('');
        const settings: ExportSettings = { csv, sql, view: narrowed && onlyView ? viewClauses(table, view) : null };
        const result = await onExport(format, settings);
        if (!result) return;
        const fileName = `${table.name}.${meta.extension}`;
        saveAs(result.blob, fileName);
        setSaved(`Saved ${fileName}, ${sizeText(result.blob.size)}, in ${(result.ms / 1000).toFixed(2)} s.`);
    };

    return (
        <div className="space-y-5">
            <Choice
                legend="Format"
                name="csv-editor-export-format"
                options={EXPORT_FORMATS.map((entry) => [entry.value, entry.label])}
                value={format}
                onChange={setFormat}
            />

            {format === 'csv' && (
                <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                    <SelectField
                        label="Delimiter"
                        value={csv.delimiter}
                        onChange={(delimiter) => setCsv({ ...csv, delimiter })}
                        options={DELIMITERS.map(({ value, label }) => [value, label])}
                    />
                    <SelectField
                        label="Quotes"
                        value={csv.quote}
                        onChange={(quote) => setCsv({ ...csv, quote: quote as 'minimal' | 'all' })}
                        options={[
                            ['minimal', 'Only where needed'],
                            ['all', 'Around every value'],
                        ]}
                    />
                    <SelectField
                        label="Line endings"
                        value={csv.lineEnding}
                        onChange={(lineEnding) => setCsv({ ...csv, lineEnding: lineEnding as '\n' | '\r\n' })}
                        options={[
                            ['\r\n', 'CRLF (Windows, Excel)'],
                            ['\n', 'LF (Mac, Linux)'],
                        ]}
                    />
                    <Check
                        label="Add a BOM so Excel reads accents and emoji"
                        checked={csv.bom}
                        onChange={(bom) => setCsv({ ...csv, bom })}
                    />
                </div>
            )}
            {(format === 'csv' || format === 'tsv') && (
                <Check
                    label="Protect against spreadsheet formulas (adds ' before cells starting with = + - @)"
                    checked={csv.guardFormulas}
                    onChange={(guardFormulas) => setCsv({ ...csv, guardFormulas })}
                />
            )}
            {format === 'sql' && (
                <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                    <SelectField
                        label="Database"
                        value={sql.dialect}
                        onChange={(dialect) => setSql({ ...sql, dialect: dialect as SqlDialect })}
                        options={[
                            ['postgres', 'PostgreSQL'],
                            ['mysql', 'MySQL, MariaDB'],
                            ['sqlite', 'SQLite'],
                        ]}
                    />
                    <Check
                        label="Start with CREATE TABLE"
                        checked={sql.createTable}
                        onChange={(createTable) => setSql({ ...sql, createTable })}
                    />
                </div>
            )}
            {format === 'markdown' && table.rows > MARKDOWN_ROW_LIMIT && (
                <p className="text-sm text-gray-600">
                    Markdown tables are for reading, so only the first{' '}
                    <span className="font-mono">{MARKDOWN_ROW_LIMIT.toLocaleString()}</span> rows are written.
                </p>
            )}
            {narrowed && (
                <Check
                    label={filtered ? 'Only the rows that match the filters, in the grid order' : 'In the grid order'}
                    checked={onlyView}
                    onChange={setOnlyView}
                />
            )}

            <div className="flex flex-wrap items-center gap-4 border-t border-dashed border-gray-200 pt-5">
                <Button size="lg" onClick={() => void run()} disabled={disabled}>
                    <DownloadSimple className="mr-2 size-5" weight="bold" aria-hidden="true" />
                    Export {table.name}.{meta.extension}
                </Button>
                <p className="text-sm text-gray-600" role="status">
                    {saved || (
                        <>
                            <span className="font-mono tabular-nums">{table.rows.toLocaleString()}</span>{' '}
                            {plural(table.rows, 'row')} ·{' '}
                            <span className="font-mono tabular-nums">{table.columns.length}</span>{' '}
                            {plural(table.columns.length, 'column')}
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}

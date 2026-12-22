'use client';

import { useEffect, useRef, useState } from 'react';
import { DownloadSimple } from '@phosphor-icons/react/dist/ssr';
import { Fold } from '@/components/shared/fold';
import { ErrorSlip } from '@/components/tools/spread';
import { DownloadRows } from '@/components/tools/download-rows';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { downloadAll } from '@/lib/batch-download';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { createDatabase, type Database, type Entity, type Page } from '../lib/client';
import { toCsv } from '../lib/csv';
import { SqliteScene } from './sqlite-scene';

const PAGE_SIZE = 100;
/** The whole file is held in memory. */
const MAX_BYTES = 1024 * 1024 * 1024;

const quote = (name: string) => `"${name.replaceAll('"', '""')}"`;
const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

interface Result extends Page {
    sql: string;
    offset: number;
}

export function SqliteViewer() {
    const ready = useDownloaded('sqlite');
    const database = useRef<Database | null>(null);
    const [file, setFile] = useState<File | null>(null);
    const [entities, setEntities] = useState<Entity[]>([]);
    const [selected, setSelected] = useState<string | null>(null);
    const [sql, setSql] = useState('');
    const [result, setResult] = useState<Result | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => () => database.current?.dispose(), []);

    /** A fresh worker with the file in it; also what brings it back after a query was stopped. */
    const load = async (source: File) => {
        database.current?.dispose();
        const next = createDatabase();
        database.current = next;
        const found = await next.open(await source.arrayBuffer());
        return { db: next, found };
    };

    const attempt = async (work: () => Promise<void>) => {
        setBusy(true);
        setError(null);
        try {
            await work();
        } catch (failure) {
            setError(message(failure));
        } finally {
            setBusy(false);
        }
    };

    const show = async (query: string, offset: number) => {
        const page = await database.current?.page(query, offset, PAGE_SIZE);
        if (page) setResult({ ...page, sql: query, offset });
    };

    const run = (query: string, offset = 0) => void attempt(() => show(query, offset));

    const open = (source: File) => {
        setFile(source);
        setEntities([]);
        setResult(null);
        setSql('');
        setSelected(null);
        void attempt(async () => {
            if (source.size > MAX_BYTES) throw new Error('This database is over 1 GB, too large to hold in a tab.');
            const { found } = await load(source);
            setEntities(found);
            const first = found[0];
            if (!first) return;
            const query = `SELECT * FROM ${quote(first.name)}`;
            setSql(query);
            setSelected(first.name);
            await show(query, 0);
        });
    };

    const stop = () => {
        database.current?.dispose();
        if (file) void attempt(async () => void (await load(file)));
    };

    const exportCsv = (query: string) =>
        void attempt(async () => {
            const rows = await database.current?.all(query);
            if (!rows) return;
            const blob = new Blob([toCsv(rows)], { type: 'text/csv' });
            await downloadAll([{ name: 'query.csv', blob }], 'query.csv');
        });

    const dropzone = useDropzone({
        onDrop: (files: File[]) => files[0] && open(files[0]),
        multiple: false,
        disabled: !ready,
    });
    const entity = entities.find((item) => item.name === selected);

    if (!file) {
        return (
            <div className="w-full space-y-5">
                <DownloadRows ids={['sqlite']} />
                <StartSheet
                    dropzone={dropzone}
                    title={ready ? 'Drop a SQLite database here' : 'Download the engine first'}
                    hint=".db, .sqlite or .sqlite3, up to 1 GB. It is only read, never changed"
                    action="Choose a database"
                    disabled={!ready}
                    drive={ready ? {} : false}
                    inputId="sqlite-file"
                    inputLabel="Choose a SQLite database"
                    onFiles={([source]) => source && open(source)}
                    scene={<SqliteScene />}
                />
            </div>
        );
    }

    return (
        <div className="w-full space-y-6">
            <DownloadRows ids={['sqlite']} />
            <p className="text-xl font-semibold break-all text-ink">{file.name}</p>
            {error && <ErrorSlip>{error}</ErrorSlip>}

            <div className="grid items-start gap-8 min-[54rem]:grid-cols-[16rem_minmax(0,1fr)]">
                <div className="min-w-0 space-y-4">
                    <nav aria-label="Tables and views" className="max-h-[32rem] overflow-auto">
                        {entities.length === 0 && <p className="text-gray-600">{busy ? 'Opening…' : 'No tables'}</p>}
                        <ul className="divide-y divide-dashed divide-gray-300">
                            {entities.map((item) => (
                                <li key={item.name}>
                                    <button
                                        type="button"
                                        aria-current={item.name === selected}
                                        disabled={busy}
                                        className={cn(
                                            'flex min-h-11 w-full items-center gap-2 text-left text-ink',
                                            item.name === selected && 'font-semibold',
                                        )}
                                        onClick={() => {
                                            const query = `SELECT * FROM ${quote(item.name)}`;
                                            setSelected(item.name);
                                            setSql(query);
                                            run(query);
                                        }}
                                    >
                                        <span className="truncate">{item.name}</span>
                                        {item.type === 'view' && (
                                            <span className="ml-auto font-normal text-gray-600">view</span>
                                        )}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </nav>
                    <AddFiles
                        dropzone={dropzone}
                        label="Choose another database"
                        disabled={!ready}
                        inputId="sqlite-file"
                    />
                </div>

                <div className="min-w-0 space-y-6">
                    {result && (
                        <div className="space-y-3">
                            <div
                                className="max-h-[32rem] overflow-auto bg-surface shadow-soft"
                                tabIndex={0}
                                role="region"
                                aria-label="Query result"
                            >
                                <table className="w-full text-left text-[0.9375rem]">
                                    <thead className="sticky top-0 bg-surface">
                                        <tr>
                                            {result.columns.map((column, i) => (
                                                <th key={i} scope="col" className="px-3 py-2 font-semibold text-ink">
                                                    {column}
                                                </th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {result.rows.map((row, i) => (
                                            <tr key={i} className="border-t border-dashed border-gray-300">
                                                {row.map((value, j) => (
                                                    <td
                                                        key={j}
                                                        title={value ?? 'NULL'}
                                                        className={cn(
                                                            'max-w-80 truncate px-3 py-2',
                                                            value === null ? 'text-gray-600 italic' : 'text-ink',
                                                        )}
                                                    >
                                                        {value ?? 'NULL'}
                                                    </td>
                                                ))}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="flex flex-wrap items-center gap-3">
                                <p role="status" className="mr-auto text-gray-600">
                                    {result.rows.length
                                        ? `Rows ${result.offset + 1} to ${result.offset + result.rows.length}`
                                        : 'No rows'}
                                </p>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={busy || result.offset === 0}
                                    onClick={() => run(result.sql, result.offset - PAGE_SIZE)}
                                >
                                    Previous
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={busy || !result.more}
                                    onClick={() => run(result.sql, result.offset + PAGE_SIZE)}
                                >
                                    Next
                                </button>
                                <button
                                    type="button"
                                    className="btn-secondary"
                                    disabled={busy}
                                    onClick={() => exportCsv(result.sql)}
                                >
                                    <DownloadSimple className="size-4" weight="bold" aria-hidden="true" />
                                    Export all as CSV
                                </button>
                            </div>
                        </div>
                    )}

                    <form
                        className="space-y-3"
                        onSubmit={(event) => {
                            event.preventDefault();
                            run(sql);
                        }}
                    >
                        <label htmlFor="sqlite-query" className="block text-xl font-semibold text-ink">
                            Read-only query
                        </label>
                        <textarea
                            id="sqlite-query"
                            className="field h-28 w-full p-3 font-mono text-[0.9375rem]"
                            spellCheck={false}
                            value={sql}
                            onChange={(event) => setSql(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                                    event.preventDefault();
                                    event.currentTarget.form?.requestSubmit();
                                }
                            }}
                        />
                        <div className="flex flex-wrap items-center gap-3">
                            <button type="submit" className="btn-primary" disabled={busy || !sql.trim()}>
                                Run
                            </button>
                            {busy && (
                                <button type="button" className="btn-secondary" onClick={stop}>
                                    Stop
                                </button>
                            )}
                            <span className="text-gray-600">
                                Ctrl or ⌘ + Enter runs it. Only the first statement runs.
                            </span>
                        </div>
                    </form>

                    {entity?.sql && (
                        <Fold key={entity.name} label={`Schema of ${entity.name}`}>
                            <pre className="overflow-auto pb-3 font-mono text-sm text-gray-700">{entity.sql}</pre>
                        </Fold>
                    )}
                </div>
            </div>
        </div>
    );
}

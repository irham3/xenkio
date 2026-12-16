'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLeaveGuard } from '@/lib/leave-guard';
import { detectDelimiter } from '../lib/delimiter';
import { CancelledError, Engine, type EngineProgress } from '../lib/engine';
import { exportTable, type ExportFormat, type ExportSettings } from '../lib/export';
import { History } from '../lib/history';
import { castLossQuery, opLabel, opQuery, type TableOp } from '../lib/operations';
import { sampleFiles } from '../lib/sample-data';
import {
    describeSqlError,
    ident,
    returnsRows,
    splitStatements,
    str,
    stripLeadingComments,
    tableNameFor,
    type SqlProblem,
} from '../lib/sql-text';
import {
    DEFAULT_READ,
    readOptionsFor,
    sheetNames,
    describeCsv,
    formatOf,
    listTables,
    loadTable,
    type ReadOptions,
    type SourceFile,
    type TableInfo,
} from '../lib/studio';
import { plural } from '../lib/plural';

export type EngineState =
    | { status: 'idle' }
    | { status: 'loading'; progress: EngineProgress }
    | { status: 'ready' }
    | { status: 'error'; message: string };

export interface Busy {
    label: string;
    started: number;
    /** Rows written so far, for exports. */
    rows?: number;
}

export interface Notice {
    tone: 'info' | 'error';
    text: string;
    hint?: string;
}

export type SqlOutcome =
    | { ok: true; ms: number; rows: number | null; table: string | null; statements: number }
    | { ok: false; problem: SqlProblem }
    | { ok: false; cancelled: true };

/** Name the last query's rows are saved under, so they can be sorted, charted and exported. */
export const RESULT_TABLE = 'result';

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Turns an engine error from loading or editing into a message that says what to do. */
function explain(error: unknown, fileName?: string): Notice {
    const message = errorText(error);
    if (/Invalid unicode|UTF-8|encoding/i.test(message)) {
        return {
            tone: 'error',
            text: `${fileName ?? 'This file'} is not UTF-8 text.`,
            hint: 'Open Read as and pick Latin-1 or UTF-16, or save the file as UTF-8.',
        };
    }
    if (/Could not convert|Conversion Error/i.test(message)) {
        return {
            tone: 'error',
            text: 'A value does not fit the column type.',
            hint: 'Change the column to text first.',
        };
    }
    if (/Out of Memory|memory/i.test(message)) {
        return {
            tone: 'error',
            text: 'The browser ran out of memory for this data.',
            hint: 'Close other tables, or filter the rows with SQL and work on the result.',
        };
    }
    if (/extension/i.test(message)) {
        return {
            tone: 'error',
            text: 'The reader for this format did not load.',
            hint: 'Reload the page. If it happens again, remove the table engine download and add it again.',
        };
    }
    return {
        tone: 'error',
        text: message.split('\n')[0],
        hint: fileName ? `Check that ${fileName} is a valid file.` : undefined,
    };
}

const UNSAVED_COPY = {
    title: 'Leave without exporting?',
    description: 'Changes to your tables are kept only on this page.',
    leave: 'Leave',
    stay: 'Stay',
};

export function useStudio() {
    const engineRef = useRef<Engine | null>(null);
    const startRef = useRef<Promise<Engine> | null>(null);
    const historyRef = useRef<History | null>(null);
    const queueRef = useRef<Promise<unknown>>(Promise.resolve());
    const [engineState, setEngineState] = useState<EngineState>({ status: 'idle' });
    const [busy, setBusy] = useState<Busy | null>(null);
    const [notice, setNotice] = useState<Notice | null>(null);
    const [tables, setTables] = useState<TableInfo[]>([]);
    const [sources, setSources] = useState<Record<string, SourceFile>>({});
    const [active, setActive] = useState<string | null>(null);
    const [version, setVersion] = useState(0);
    const [historyState, setHistoryState] = useState({
        undo: undefined as string | undefined,
        redo: undefined as string | undefined,
    });
    // Tables with changes that have not been exported yet.
    const [unsaved, setUnsaved] = useState<readonly string[]>([]);
    const dirty = unsaved.length > 0;
    const markUnsaved = useCallback(
        (table: string) => setUnsaved((names) => (names.includes(table) ? names : [...names, table])),
        [],
    );

    const cancel = useCallback(() => {
        void engineRef.current?.cancel();
    }, []);
    useLeaveGuard(busy !== null || dirty, cancel, busy ? undefined : UNSAVED_COPY);

    // Free the worker and its tables when the page is left.
    useEffect(
        () => () => {
            void startRef.current?.then((engine) => engine.close()).catch(() => undefined);
        },
        [],
    );

    useEffect(() => {
        if (!dirty) return;
        const warn = (event: BeforeUnloadEvent) => event.preventDefault();
        window.addEventListener('beforeunload', warn);
        return () => window.removeEventListener('beforeunload', warn);
    }, [dirty]);

    const ensureEngine = useCallback(async () => {
        if (engineRef.current) return engineRef.current;
        if (!startRef.current) {
            setEngineState({ status: 'loading', progress: { loaded: 0, total: null } });
            startRef.current = Engine.start((progress) => setEngineState({ status: 'loading', progress }))
                .then((engine) => {
                    engineRef.current = engine;
                    historyRef.current = new History((sql) => engine.run(sql));
                    setEngineState({ status: 'ready' });
                    return engine;
                })
                .catch((error: unknown) => {
                    startRef.current = null;
                    const message =
                        typeof WebAssembly === 'undefined' || /WebAssembly|exception/i.test(errorText(error))
                            ? 'This browser cannot run the data engine. Update it, or use a recent Chrome, Edge, Firefox or Safari.'
                            : errorText(error);
                    setEngineState({ status: 'error', message });
                    throw error;
                });
        }
        return startRef.current;
    }, []);

    const syncHistory = useCallback(() => {
        const history = historyRef.current;
        setHistoryState({ undo: history?.nextUndo, redo: history?.nextRedo });
    }, []);

    const refresh = useCallback(async (engine: Engine, select?: string) => {
        const next = await listTables(engine);
        setTables(next);
        setActive((current) => {
            if (select && next.some((table) => table.name === select)) return select;
            if (current && next.some((table) => table.name === current)) return current;
            return next[0]?.name ?? null;
        });
        setVersion((value) => value + 1);
    }, []);

    /** Runs one piece of work at a time, with a busy label, and turns errors into a notice. */
    const work = useCallback(
        <T>(label: string, task: (engine: Engine) => Promise<T>): Promise<T | undefined> => {
            const next = queueRef.current.then(async () => {
                let engine: Engine;
                try {
                    engine = await ensureEngine();
                } catch {
                    return undefined;
                }
                setBusy({ label, started: performance.now() });
                try {
                    return await task(engine);
                } catch (error) {
                    if (error instanceof CancelledError) setNotice({ tone: 'info', text: `${label} was cancelled.` });
                    else setNotice(explain(error));
                    return undefined;
                } finally {
                    setBusy(null);
                    syncHistory();
                }
            });
            queueRef.current = next.catch(() => undefined);
            return next;
        },
        [ensureEngine, syncHistory],
    );

    const importSource = useCallback(async (engine: Engine, source: SourceFile, name: string) => {
        const note = await loadTable(engine, source, name);
        const detected = source.format === 'csv' ? await describeCsv(engine, source) : undefined;
        setSources((current) => ({ ...current, [name]: { ...source, detected } }));
        return note;
    }, []);

    const addFiles = useCallback(
        async (files: File[]) => {
            setNotice(null);
            const accepted = files.filter((file) => formatOf(file.name));
            const rejected = files.filter((file) => !formatOf(file.name));
            if (rejected.length > 0) {
                setNotice({
                    tone: 'error',
                    text: `${rejected.map((file) => file.name).join(', ')} is not a data file this tool reads.`,
                    hint: 'Use CSV, TSV, TXT, JSON, JSON Lines, Parquet or XLSX. For an older .xls file, save it as .xlsx first.',
                });
            }
            let last: string | undefined;
            for (const file of accepted) {
                await work(`Loading ${file.name}`, async (engine) => {
                    const path = `input/${Date.now()}/${file.name}`;
                    await engine.registerFile(path, file);
                    const format = formatOf(file.name) ?? 'csv';
                    const source: SourceFile = {
                        path,
                        fileName: file.name,
                        size: file.size,
                        format,
                        read: readOptionsFor(file.name),
                    };
                    // One table per worksheet. A workbook that cannot be listed is left to DuckDB to explain.
                    const sheets = format === 'xlsx' ? await sheetNames(file).catch(() => []) : [];
                    const several = sheets.length > 1;
                    const failed: Notice[] = [];
                    let loaded = 0;
                    for (const sheet of several ? sheets : [undefined]) {
                        const taken = (await listTables(engine)).map((table) => table.name);
                        const stem = file.name.replace(/\.[^.]*$/, '');
                        const label = sheet === undefined ? file.name : `${stem} ${sheet}.xlsx`;
                        const name = tableNameFor(label, [...taken, RESULT_TABLE]);
                        try {
                            const note = await importSource(engine, { ...source, sheet }, name);
                            if (note) setNotice({ tone: 'info', text: note });
                            last = name;
                            loaded++;
                        } catch (error) {
                            failed.push(explain(error, sheet === undefined ? file.name : `${file.name} (${sheet})`));
                        }
                    }
                    if (failed.length > 0) setNotice(failed[0]);
                    // The engine may still hold a file it failed to read; that must not hide the reason.
                    if (loaded === 0) await engine.dropFile(path).catch(() => undefined);
                });
            }
            if (last) await work('Reading tables', (engine) => refresh(engine, last));
        },
        [importSource, refresh, work],
    );

    const addText = useCallback(
        async (text: string, fileName = 'pasted.csv') => {
            if (text.trim() === '') return;
            await work('Reading pasted data', async (engine) => {
                const taken = (await listTables(engine)).map((table) => table.name);
                const name = tableNameFor(fileName, [...taken, RESULT_TABLE]);
                const path = `input/${Date.now()}/${fileName}`;
                await engine.registerBuffer(path, new TextEncoder().encode(text));
                const read: ReadOptions = { ...DEFAULT_READ, delimiter: detectDelimiter(text.slice(0, 65536)) };
                const source: SourceFile = { path, fileName, size: text.length, format: 'csv', read };
                const note = await importSource(engine, source, name);
                if (note) setNotice({ tone: 'info', text: note });
                await refresh(engine, name);
            });
        },
        [importSource, refresh, work],
    );

    const addSample = useCallback(async () => {
        for (const sample of sampleFiles()) await addText(sample.text, sample.name);
    }, [addText]);

    const reread = useCallback(
        async (table: string, read: ReadOptions) => {
            const source = sources[table];
            if (!source) return;
            await work(`Reading ${source.fileName} again`, async (engine) => {
                await historyRef.current?.forget(table);
                const note = await importSource(engine, { ...source, read }, table);
                setNotice(note ? { tone: 'info', text: note } : null);
                await refresh(engine, table);
            });
        },
        [importSource, refresh, sources, work],
    );

    const removeTable = useCallback(
        async (table: string) => {
            await work(`Removing ${table}`, async (engine) => {
                await historyRef.current?.forget(table);
                await engine.run(`DROP TABLE IF EXISTS ${ident(table)}`);
                const source = sources[table];
                // Worksheets of one workbook share its file.
                const shared = Object.entries(sources).some(([n, s]) => n !== table && s.path === source?.path);
                if (source && !shared) await engine.dropFile(source.path);
                setSources((current) => Object.fromEntries(Object.entries(current).filter(([name]) => name !== table)));
                setUnsaved((names) => names.filter((name) => name !== table));
                await refresh(engine);
            });
        },
        [refresh, sources, work],
    );

    const renameTable = useCallback(
        async (from: string, to: string) => {
            const name = to.trim();
            if (name === '' || name === from) return;
            if (name.startsWith('__')) {
                setNotice({ tone: 'error', text: 'Table names cannot start with two underscores.' });
                return;
            }
            await work(`Renaming ${from}`, async (engine) => {
                await engine.run(`ALTER TABLE ${ident(from)} RENAME TO ${ident(name)}`);
                historyRef.current?.rename(from, name);
                setUnsaved((names) => names.map((entry) => (entry === from ? name : entry)));
                setSources(({ [from]: source, ...rest }) => (source ? { ...rest, [name]: source } : rest));
                await refresh(engine, name);
            });
        },
        [refresh, work],
    );

    const applyOp = useCallback(
        async (table: TableInfo, op: TableOp) => {
            setNotice(null);
            const label = opLabel(op);
            return work(label, async (engine) => {
                const history = historyRef.current;
                if (!history) return false;
                let lossNote: string | null = null;
                if (op.kind === 'cast') {
                    const source = table.columns.find((column) => column.name === op.column);
                    const [{ lost }] = await engine.rows<{ lost: number }>(
                        castLossQuery(table.name, op.column, op.type, source?.type ?? 'VARCHAR'),
                        'main',
                    );
                    if (lost > 0)
                        lossNote = `${lost.toLocaleString()} values could not be read as ${op.type} and are now empty. Undo brings them back.`;
                }
                const copy = history.newName();
                await engine.run(`CREATE TABLE ${ident(copy)} AS ${opQuery(op, table.columns, table.name)}`);
                const [{ after }] = await engine.rows<{ after: number }>(
                    `SELECT count(*)::DOUBLE AS after FROM ${ident(copy)}`,
                    'main',
                );
                const before = table.rows;
                await history.commitSwap(label, table.name, copy);
                markUnsaved(table.name);
                const removed = before - after;
                if (lossNote) setNotice({ tone: 'info', text: lossNote });
                else if (removed > 0 && op.kind !== 'delete-rows') {
                    setNotice({
                        tone: 'info',
                        text: `${label}: ${removed.toLocaleString()} ${plural(removed, 'row')} removed.`,
                    });
                } else if (removed === 0 && (op.kind === 'dedupe' || op.kind === 'remove-empty')) {
                    setNotice({ tone: 'info', text: `${label}: no rows matched, nothing changed.` });
                }
                await refresh(engine, table.name);
                return true;
            });
        },
        [markUnsaved, refresh, work],
    );

    const editCell = useCallback(
        async (table: TableInfo, column: string, rowid: number, before: string | null, after: string) => {
            const type = table.columns.find((entry) => entry.name === column)?.type ?? 'VARCHAR';
            const literal = (value: string | null) => {
                if (value === null || (value === '' && type !== 'VARCHAR')) return 'NULL';
                return type === 'VARCHAR' ? str(value) : `CAST(${str(value.trim())} AS ${type})`;
            };
            // An untouched empty cell stays NULL.
            if ((before ?? '') === after) return true;
            const update = (value: string | null) =>
                `UPDATE ${ident(table.name)} SET ${ident(column)} = ${literal(value)} WHERE rowid = ${Math.trunc(rowid)}`;
            const ok = await work('Saving the cell', async () => {
                try {
                    await historyRef.current?.commitSql(`Edit ${column}`, table.name, update(after), update(before));
                } catch (error) {
                    if (/Could not convert|Conversion Error/i.test(errorText(error))) {
                        setNotice({
                            tone: 'error',
                            text: `“${after}” is not a valid ${type} value for ${column}.`,
                            hint: 'Change the column type to VARCHAR in Clean, then edit it.',
                        });
                        return false;
                    }
                    throw error;
                }
                markUnsaved(table.name);
                setVersion((value) => value + 1);
                return true;
            });
            return ok === true;
        },
        [markUnsaved, work],
    );

    const undo = useCallback(async () => {
        setNotice(null);
        await work('Undo', async (engine) => {
            const entry = await historyRef.current?.undo();
            if (!entry) return;
            markUnsaved(entry.table);
            await refresh(engine, entry.table);
        });
    }, [markUnsaved, refresh, work]);

    const redo = useCallback(async () => {
        setNotice(null);
        await work('Redo', async (engine) => {
            const entry = await historyRef.current?.redo();
            if (!entry) return;
            markUnsaved(entry.table);
            await refresh(engine, entry.table);
        });
    }, [markUnsaved, refresh, work]);

    const runSql = useCallback(
        async (script: string): Promise<SqlOutcome> => {
            const statements = splitStatements(script);
            if (statements.length === 0) return { ok: true, ms: 0, rows: null, table: null, statements: 0 };
            setNotice(null);
            let outcome: SqlOutcome = { ok: false, cancelled: true };
            await work('Running the query', async (engine) => {
                const started = performance.now();
                let savedRows: number | null = null;
                let changedData = false;
                try {
                    for (const [index, statement] of statements.entries()) {
                        const last = index === statements.length - 1;
                        try {
                            if (last && returnsRows(statement.text)) {
                                await historyRef.current?.forget(RESULT_TABLE);
                                await engine.run(`CREATE OR REPLACE TABLE ${ident(RESULT_TABLE)} AS ${statement.text}`);
                                const [{ n }] = await engine.rows<{ n: number }>(
                                    `SELECT count(*)::DOUBLE AS n FROM ${ident(RESULT_TABLE)}`,
                                    'main',
                                );
                                savedRows = n;
                            } else if (
                                last &&
                                /^(describe|summarize|show)\b/i.test(stripLeadingComments(statement.text))
                            ) {
                                await historyRef.current?.forget(RESULT_TABLE);
                                await engine.run(
                                    `CREATE OR REPLACE TABLE ${ident(RESULT_TABLE)} AS FROM (${statement.text})`,
                                );
                                const [{ n }] = await engine.rows<{ n: number }>(
                                    `SELECT count(*)::DOUBLE AS n FROM ${ident(RESULT_TABLE)}`,
                                    'main',
                                );
                                savedRows = n;
                            } else {
                                await engine.run(statement.text);
                                if (!returnsRows(statement.text)) changedData = true;
                            }
                        } catch (error) {
                            if (error instanceof CancelledError) throw error;
                            outcome = { ok: false, problem: describeSqlError(errorText(error), statement.line) };
                            await refresh(engine);
                            return;
                        }
                    }
                } finally {
                    // Also after a failed or cancelled script: a statement written by hand can change any
                    // table, so earlier undo steps may no longer apply.
                    if (changedData) {
                        await historyRef.current?.clear();
                        const names = (await listTables(engine)).map((table) => table.name);
                        setUnsaved(names.filter((name) => name !== RESULT_TABLE));
                    }
                }
                outcome = {
                    ok: true,
                    ms: performance.now() - started,
                    rows: savedRows,
                    table: savedRows === null ? null : RESULT_TABLE,
                    statements: statements.length,
                };
                await refresh(engine, savedRows === null ? undefined : RESULT_TABLE);
            });
            return outcome;
        },
        [refresh, work],
    );

    const exportData = useCallback(
        async (table: TableInfo, format: ExportFormat, settings: ExportSettings) => {
            setNotice(null);
            return work(`Exporting ${table.name}`, async (engine) => {
                const started = performance.now();
                const blob = await exportTable(engine, table, format, settings, (rows) =>
                    setBusy((current) => (current ? { ...current, rows } : current)),
                );
                setUnsaved((names) => names.filter((name) => name !== table.name));
                return { blob, ms: performance.now() - started };
            });
        },
        [work],
    );

    return {
        engine: engineRef,
        engineState,
        busy,
        notice,
        setNotice,
        tables,
        sources,
        active,
        setActive,
        version,
        undoLabel: historyState.undo,
        redoLabel: historyState.redo,
        addFiles,
        addText,
        addSample,
        reread,
        removeTable,
        renameTable,
        applyOp,
        editCell,
        undo,
        redo,
        cancel,
        runSql,
        exportData,
    };
}

export type Studio = ReturnType<typeof useStudio>;

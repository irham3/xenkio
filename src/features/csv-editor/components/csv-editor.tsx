'use client';

import { ArrowArcLeft, ArrowArcRight, MagnifyingGlass, Plus, Trash } from '@phosphor-icons/react/dist/ssr';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDropzone } from '@/lib/file-drop';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RESULT_TABLE, useStudio } from '../hooks/use-studio';
import { ACCEPTED_EXTENSIONS, EMPTY_VIEW, type TableInfo, type ViewState } from '../lib/studio';
import { useDownloaded } from '@/lib/downloads/use-downloads';
import { AddData } from './add-data';
import { ChartPanel } from './chart-panel';
import { CleanPanel } from './clean-panel';
import { DataGrid } from './data-grid';
import { ExportPanel } from './export-panel';
import { ProfileView } from './profile-view';
import { SqlPanel } from './sql-panel';
import { BusyLine, EngineProgressLine, NoticeLine } from './status';
import { TableBar } from './table-bar';

type Tab = 'table' | 'profile' | 'clean' | 'sql' | 'chart';
const VIEWS: [Tab, string][] = [
    ['table', 'Table'],
    ['profile', 'Profile'],
    ['clean', 'Clean'],
    ['sql', 'SQL'],
    ['chart', 'Chart'],
];

const NO_ROWS = new Set<number>();

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

export function CsvEditor() {
    const studio = useStudio();
    const [tab, setTab] = useState<Tab>('table');
    const [views, setViews] = useState<Record<string, ViewState>>({});
    const [selected, setSelected] = useState({ key: '', ids: new Set<number>() });
    const [searchDraft, setSearchDraft] = useState({ source: '', text: '' });
    const table = studio.tables.find((entry) => entry.name === studio.active) ?? null;
    const view = (table && views[table.name]) || EMPTY_VIEW;
    const engine = studio.engine.current;
    const disabled = studio.busy !== null || studio.engineState.status === 'loading';
    const { addFiles, undo, redo, undoLabel, redoLabel, version } = studio;

    // Files added before the engine is downloaded wait here, and open once it is.
    const engineSaved = useDownloaded('duckdb');
    const [held, setHeld] = useState<File[]>([]);
    const openedRef = useRef<File[]>(null);
    const addWhenReady = useCallback(
        (files: File[]) => {
            if (engineSaved) void addFiles(files);
            else setHeld((waiting) => [...waiting, ...files]);
        },
        [engineSaved, addFiles],
    );
    useEffect(() => {
        if (!engineSaved || held.length === 0 || openedRef.current === held) return;
        openedRef.current = held;
        void addFiles(held);
    }, [engineSaved, held, addFiles]);

    const dropzone = useDropzone({
        // Rejected files are passed on too, so the person is told why nothing opened.
        onDrop: (files, rejected) => addWhenReady([...files, ...rejected.map(({ file }) => file)]),
        noClick: true,
        noKeyboard: true,
        multiple: true,
        accept: { 'text/plain': ACCEPTED_EXTENSIONS, 'application/octet-stream': ['.parquet', '.xlsx'] },
    });

    const { getRootProps, getInputProps, isDragActive, open } = dropzone;
    const hasTables = studio.tables.length > 0;

    const setView = useCallback(
        (next: ViewState) => {
            if (table) setViews((current) => ({ ...current, [table.name]: next }));
        },
        [table],
    );

    // Row selection belongs to one table at one version: any change to the rows clears it.
    const selectionKey = `${studio.active}|${version}`;
    const selection = selected.key === selectionKey ? selected.ids : NO_ROWS;
    const setSelection = (ids: Set<number>) => setSelected({ key: selectionKey, ids });
    const searchSource = `${studio.active}|${view.search}`;
    const search = searchDraft.source === searchSource ? searchDraft.text : view.search;
    const setSearch = (text: string) => setSearchDraft({ source: searchSource, text });

    // The search box filters 250 ms after the last key.
    useEffect(() => {
        if (!table || search === view.search) return;
        const timer = window.setTimeout(() => setView({ ...view, search }), 250);
        return () => window.clearTimeout(timer);
    }, [search, setView, table, view]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || isTyping(event.target)) return;
            const key = event.key.toLowerCase();
            if (key === 'z' && !event.shiftKey && undoLabel) {
                event.preventDefault();
                void undo();
            } else if (((key === 'z' && event.shiftKey) || key === 'y') && redoLabel) {
                event.preventDefault();
                void redo();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [redo, redoLabel, undo, undoLabel]);

    const applyCast = (column: string, type: string) => {
        if (table) void studio.applyOp(table, { kind: 'cast', column, type });
    };

    const grid = (target: TableInfo, editable: boolean) =>
        engine && (
            <DataGrid
                engine={engine}
                table={target}
                version={version}
                view={views[target.name] ?? EMPTY_VIEW}
                onViewChange={(next) => setViews((current) => ({ ...current, [target.name]: next }))}
                onEdit={
                    editable
                        ? (column, rowid, before, after) => studio.editCell(target, column, rowid, before, after)
                        : undefined
                }
                selection={editable ? selection : undefined}
                onSelectionChange={editable ? setSelection : undefined}
                label={`Rows of ${target.name}`}
            />
        );

    return (
        // With no table the start sheet is the drop area; with tables the whole tool is.
        <div
            {...(hasTables
                ? getRootProps({ className: 'relative space-y-6 outline-none' })
                : { className: 'relative space-y-6' })}
        >
            {hasTables && <input {...getInputProps()} aria-label="Choose data files" />}
            {isDragActive && hasTables && (
                <div className="pointer-events-none absolute inset-0 z-40 grid place-items-center bg-primary-50/80 ring-2 ring-primary">
                    <p className="bg-surface px-4 py-2 font-medium text-ink shadow-soft">Drop to add as tables</p>
                </div>
            )}

            <EngineProgressLine state={studio.engineState} />
            {studio.engineState.status === 'error' && (
                <NoticeLine notice={{ tone: 'error', text: studio.engineState.message }} onDismiss={() => undefined} />
            )}
            <NoticeLine notice={studio.notice} onDismiss={() => studio.setNotice(null)} />

            {studio.tables.length === 0 ? (
                <>
                    <BusyLine busy={studio.busy} onCancel={studio.cancel} />
                    <AddData
                        dropzone={dropzone}
                        onFiles={addWhenReady}
                        engineSaved={engineSaved}
                        waiting={engineSaved ? [] : held}
                        onPaste={(text) => void studio.addText(text)}
                        onSample={() => void studio.addSample()}
                        disabled={disabled}
                    />
                </>
            ) : (
                <>
                    <section aria-labelledby="csv-tables" className="space-y-4">
                        <h2 id="csv-tables" className="text-xl font-semibold text-ink">
                            Tables
                        </h2>
                        <TableBar
                            key={studio.active ?? ''}
                            tables={studio.tables}
                            sources={studio.sources}
                            active={studio.active}
                            onSelect={studio.setActive}
                            onAdd={open}
                            onRename={(from, to) => void studio.renameTable(from, to)}
                            onRemove={(name) => void studio.removeTable(name)}
                            onReread={(name, read) => void studio.reread(name, read)}
                            disabled={disabled}
                        />
                    </section>

                    {table && engine && (
                        <section
                            aria-labelledby="csv-explore"
                            className="space-y-4 border-t border-dashed border-gray-300 pt-6"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <h2 id="csv-explore" className="text-xl font-semibold text-ink">
                                    Explore and clean
                                </h2>
                                <div className="flex gap-2">
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        onClick={() => void undo()}
                                        disabled={!undoLabel || disabled}
                                        aria-label={undoLabel ? `Undo ${undoLabel}` : 'Undo'}
                                        title={undoLabel ? `Undo: ${undoLabel} (Ctrl+Z)` : 'Nothing to undo'}
                                    >
                                        <ArrowArcLeft className="size-5" weight="bold" aria-hidden="true" />
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        onClick={() => void redo()}
                                        disabled={!redoLabel || disabled}
                                        aria-label={redoLabel ? `Redo ${redoLabel}` : 'Redo'}
                                        title={redoLabel ? `Redo: ${redoLabel} (Ctrl+Shift+Z)` : 'Nothing to redo'}
                                    >
                                        <ArrowArcRight className="size-5" weight="bold" aria-hidden="true" />
                                    </Button>
                                </div>
                            </div>
                            <BusyLine busy={studio.busy} onCancel={studio.cancel} />

                            <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
                                <div className="-mx-1 overflow-x-auto px-1 pb-1">
                                    <TabsList className="grid w-full grid-cols-5 sm:inline-flex sm:w-auto">
                                        {VIEWS.map(([value, label]) => (
                                            <TabsTrigger key={value} value={value} className="px-2 sm:px-4">
                                                {label}
                                            </TabsTrigger>
                                        ))}
                                    </TabsList>
                                </div>

                                <TabsContent value="table" className="mt-4 space-y-3">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <div className="relative min-w-56 flex-1 sm:max-w-80">
                                            <MagnifyingGlass
                                                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-600"
                                                weight="bold"
                                                aria-hidden="true"
                                            />
                                            <input
                                                type="search"
                                                value={search}
                                                onChange={(event) => setSearch(event.target.value)}
                                                placeholder="Search all columns"
                                                aria-label={`Search ${table.name}`}
                                                className="field pl-9"
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={() => void studio.applyOp(table, { kind: 'add-row' })}
                                            disabled={disabled}
                                        >
                                            <Plus className="size-4" weight="bold" aria-hidden="true" />
                                            Add row
                                        </button>
                                        {selection.size > 0 && (
                                            <button
                                                type="button"
                                                className="btn-secondary"
                                                onClick={() =>
                                                    void studio.applyOp(table, {
                                                        kind: 'delete-rows',
                                                        rowids: [...selection],
                                                    })
                                                }
                                                disabled={disabled}
                                            >
                                                <Trash className="size-4" weight="bold" aria-hidden="true" />
                                                Delete{' '}
                                                {selection.size === 1
                                                    ? 'row'
                                                    : `${selection.size.toLocaleString()} rows`}
                                            </button>
                                        )}
                                    </div>
                                    {grid(table, true)}
                                    <p className="text-gray-600">
                                        Double-click a cell or press Enter to edit it. Arrow keys move, Shift+Space
                                        selects a row, a column name sorts. Filters take text, or
                                        <span className="font-mono"> &gt;10</span>,{' '}
                                        <span className="font-mono">&lt;=5</span>,{' '}
                                        <span className="font-mono">=exact</span>,{' '}
                                        <span className="font-mono">empty</span>.
                                    </p>
                                </TabsContent>

                                <TabsContent value="profile" className="mt-4">
                                    {tab === 'profile' && (
                                        <ProfileView
                                            engine={engine}
                                            table={table}
                                            version={version}
                                            onCast={applyCast}
                                        />
                                    )}
                                </TabsContent>

                                <TabsContent value="clean" className="mt-4">
                                    <div className="grid gap-6 min-[54rem]:grid-cols-[20rem_1fr]">
                                        <CleanPanel
                                            key={table.name}
                                            engine={engine}
                                            table={table}
                                            onApply={(op) => studio.applyOp(table, op)}
                                            disabled={disabled}
                                        />
                                        <div className="min-w-0">{tab === 'clean' && grid(table, true)}</div>
                                    </div>
                                </TabsContent>

                                {/* Kept mounted so the typed query survives a tab change. */}
                                <TabsContent
                                    value="sql"
                                    forceMount
                                    className="mt-4 space-y-4 data-[state=inactive]:hidden"
                                >
                                    <SqlPanel tables={studio.tables} onRun={studio.runSql} disabled={disabled} />
                                    {tab === 'sql' &&
                                        (() => {
                                            const result = studio.tables.find((entry) => entry.name === RESULT_TABLE);
                                            return result ? grid(result, false) : null;
                                        })()}
                                </TabsContent>

                                <TabsContent value="chart" className="mt-4">
                                    {tab === 'chart' && <ChartPanel engine={engine} table={table} version={version} />}
                                </TabsContent>
                            </Tabs>
                        </section>
                    )}

                    {table && (
                        <section
                            aria-labelledby="csv-export"
                            className="space-y-4 border-t border-dashed border-gray-300 pt-6"
                        >
                            <h2 id="csv-export" className="text-xl font-semibold text-ink">
                                Export
                            </h2>
                            <ExportPanel
                                table={table}
                                view={view}
                                onExport={(format, settings) => studio.exportData(table, format, settings)}
                                disabled={disabled}
                            />
                        </section>
                    )}
                </>
            )}
        </div>
    );
}

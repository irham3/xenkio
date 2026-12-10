'use client';

import { DriveLinkImport } from '@/components/shared';
import { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle, UploadSimple, WarningCircle } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BatchList } from '@/components/tools/batch-list';
import { useBatch } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { downloadBlob, EncryptedFileError } from '@/features/merge-pdf/lib/pdf-utils';
import type { DocumentMetadata, MetadataValues } from '../lib/fields';
import { cleanFile, detectFormat, type CleanedFile } from '../lib/clean';
import { stripJpeg } from '../lib/jpeg';
import { SystemCommands } from './system-commands';
import { useLeaveGuard } from '@/lib/leave-guard';

type Content =
    | { kind: 'reading' }
    | { kind: 'document'; format: 'pdf' | 'office'; bytes: Uint8Array; meta: DocumentMetadata }
    | { kind: 'jpeg'; cleaned: Uint8Array<ArrayBuffer>; removed: string[] }
    | { kind: 'other' }
    | { kind: 'failed'; message: string };

// The libraries load only once a file of that type is chosen.
const FORMATS = {
    pdf: async () => {
        const { readPdf, editPdf, cleanPdf } = await import('../lib/pdf');
        return { read: readPdf, edit: editPdf, clean: cleanPdf };
    },
    office: async () => {
        const { readOffice, editOffice, cleanOffice } = await import('../lib/office');
        return { read: readOffice, edit: editOffice, clean: cleanOffice };
    },
};

const LEFT_BEHIND = {
    pdf: 'Names on comments, attached files and data inside embedded images stay in the file.',
    office: 'Comments, tracked changes and data inside embedded images stay in the file.',
};

const pad = (n: number) => String(n).padStart(2, '0');

/** An ISO date as the local wall clock a datetime-local input expects. */
function toInput(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

const toDraft = ({ fields, values }: DocumentMetadata): MetadataValues =>
    Object.fromEntries(fields.map(({ key, type }) => [key, type === 'date' ? toInput(values[key]) : values[key]]));

async function readContent(file: File): Promise<Content> {
    const format = detectFormat(new Uint8Array(await file.slice(0, 1024).arrayBuffer()));
    if (!format) return { kind: 'other' };

    const bytes = new Uint8Array(await file.arrayBuffer());
    if (format === 'jpeg') {
        const { bytes: cleaned, removed } = stripJpeg(bytes);
        return { kind: 'jpeg', cleaned, removed };
    }
    const { read } = await FORMATS[format]();
    return { kind: 'document', format, bytes, meta: await read(bytes) };
}

function describeFailure(error: unknown, file: File): string {
    if (error instanceof EncryptedFileError) return error.message;
    if (/\.pdf$/i.test(file.name)) return 'This PDF could not be processed. It may be damaged.';
    return error instanceof Error ? error.message : 'This file could not be processed.';
}

export function MetadataEditor() {
    const [loaded, setLoaded] = useState<{ file: File; content: Content } | null>(null);
    const [draft, setDraft] = useState<MetadataValues>({});
    const [filename, setFilename] = useState('');
    const [isDragOver, setIsDragOver] = useState(false);
    const [saving, setSaving] = useState(false);
    useLeaveGuard(saving);
    const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const latestFile = useRef<File | null>(null);
    // Several files at once: no fields to edit, so every file just gets its metadata removed
    const batch = useBatch<CleanedFile>(cleanFile, { concurrency: 2 });
    useLeaveGuard(batch.isBusy, batch.cancelAll);

    const processFile = async (file: File) => {
        latestFile.current = file;
        setResult(null);
        setFilename(file.name);
        setLoaded({ file, content: { kind: 'reading' } });
        const content = await readContent(file).catch((error: unknown): Content => ({
            kind: 'failed',
            message: describeFailure(error, file),
        }));
        if (latestFile.current !== file) return;
        setDraft(content.kind === 'document' ? toDraft(content.meta) : {});
        setLoaded({ file, content });
    };

    /** One file opens the editor; several, or more added to a list, go to the remove-everything list. */
    const takeFiles = (files: File[]) => {
        if (files.length === 1 && batch.items.length === 0) {
            void processFile(files[0]);
            return;
        }
        if (files.length === 0) return;
        latestFile.current = null;
        setLoaded(null);
        setResult(null);
        setFilename('');
        batch.add(files);
    };

    const clear = () => {
        latestFile.current = null;
        setLoaded(null);
        setResult(null);
        setFilename('');
    };

    const save = async (file: File, make: () => Promise<Uint8Array<ArrayBuffer>>) => {
        setSaving(true);
        setResult(null);
        try {
            downloadBlob(new Blob([await make()], { type: file.type }), file.name);
            setResult({
                ok: true,
                message:
                    'Copy downloaded. Your original is unchanged. The copy gets new file dates, and your browser may record this site as where it came from.',
            });
        } catch (error) {
            setResult({ ok: false, message: describeFailure(error, file) });
        } finally {
            setSaving(false);
        }
    };

    const content = loaded?.content;
    const initial = content?.kind === 'document' ? toDraft(content.meta) : {};
    const changedKeys = Object.keys(initial).filter((key) => draft[key] !== initial[key]);

    const saveChanges = (file: File, { format, bytes, meta }: Extract<Content, { kind: 'document' }>) =>
        save(file, async () => {
            const changes = Object.fromEntries(
                changedKeys.map((key) => {
                    const isDate = meta.fields.find((field) => field.key === key)?.type === 'date';
                    return [key, isDate && draft[key] ? new Date(draft[key]).toISOString() : draft[key]];
                }),
            );
            return (await FORMATS[format]()).edit(bytes, changes);
        });

    return (
        <div
            className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5"
            onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
            }}
            onDragLeave={(e) => {
                if (!(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)))
                    setIsDragOver(false);
            }}
            onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                takeFiles(Array.from(e.dataTransfer.files));
            }}
        >
            <input
                ref={inputRef}
                type="file"
                className="hidden"
                multiple
                onChange={(e) => {
                    takeFiles(Array.from(e.target.files ?? []));
                    e.target.value = '';
                }}
            />

            <div className={cn('min-w-0 space-y-4', batch.items.length === 0 ? 'lg:col-span-3' : 'lg:col-span-5')}>
                {batch.items.length > 0 ? (
                    <div className="space-y-4">
                        <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
                            <p className="text-sm text-gray-600">
                                Removing all metadata from each file. Your originals are not changed.
                            </p>
                            <Button variant="outline" onClick={() => inputRef.current?.click()}>
                                Add more files
                            </Button>
                        </div>
                        <BatchList
                            items={batch.items}
                            renderDone={(item) =>
                                item.result && (
                                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                                        <p className="min-w-0 flex-1 basis-40 text-xs text-gray-600">
                                            {item.result.removed === null
                                                ? 'All metadata removed'
                                                : item.result.removed.length === 0
                                                  ? 'No metadata found'
                                                  : `Removed ${item.result.removed.join(', ')}`}
                                        </p>
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                void downloadAll(
                                                    [{ name: item.file.name, blob: item.result!.blob }],
                                                    item.file.name,
                                                )
                                            }
                                        >
                                            Download copy
                                        </Button>
                                    </div>
                                )
                            }
                            onRemove={batch.remove}
                            onRetry={batch.retry}
                            onCancel={batch.cancelOne}
                            onClear={batch.clear}
                            onDownloadAll={() =>
                                void downloadAll(
                                    batch.done.flatMap((item) =>
                                        item.result ? [{ name: item.file.name, blob: item.result.blob }] : [],
                                    ),
                                    'files-without-metadata.zip',
                                )
                            }
                        />
                    </div>
                ) : !loaded ? (
                    <>
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className={cn(
                                'dropzone flex w-full cursor-pointer flex-col items-center gap-4 p-8 text-center sm:p-16',
                                isDragOver && 'border-primary bg-primary-50',
                            )}
                        >
                            <UploadSimple weight="bold" className="h-8 w-8 text-brand" aria-hidden />
                            <span className="space-y-1.5">
                                <span className="block text-xl font-semibold text-ink">
                                    {isDragOver ? 'Drop files here' : 'Click to choose or drag and drop'}
                                </span>
                                <span className="block text-sm text-gray-600">
                                    Edit PDF, DOCX, XLSX and PPTX. Clean JPEG. Choose several files to remove all their
                                    metadata at once.
                                </span>
                            </span>
                        </button>
                        <DriveLinkImport onFile={(file) => takeFiles([file])} />
                    </>
                ) : (
                    <>
                        <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
                            <p className="min-w-0 truncate text-sm font-semibold text-ink" title={loaded.file.name}>
                                {loaded.file.name}
                            </p>
                            <div className="flex gap-2">
                                <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={saving}>
                                    Choose another
                                </Button>
                                <Button variant="outline" onClick={clear} disabled={saving}>
                                    Clear
                                </Button>
                            </div>
                        </div>

                        <motion.div
                            key={content?.kind}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            aria-live="polite"
                        >
                            {content?.kind === 'reading' && (
                                <p className="py-16 text-center text-sm text-gray-600">Reading file…</p>
                            )}

                            {content?.kind === 'failed' && (
                                <p
                                    role="alert"
                                    className="flex items-center gap-3 rounded-xl border border-red-200 bg-error-50 p-4 text-sm text-error-600"
                                >
                                    <WarningCircle weight="bold" className="h-4 w-4 shrink-0" aria-hidden />
                                    {content.message}
                                </p>
                            )}

                            {content?.kind === 'other' && (
                                <p className="panel p-5 text-sm text-gray-600">
                                    The metadata inside this type of file cannot be edited here. You can still get a
                                    command for its dates and origin.
                                </p>
                            )}

                            {content?.kind === 'jpeg' && (
                                <div className="panel space-y-4 p-5">
                                    <h2 className="text-lg font-semibold text-ink">Photo metadata</h2>
                                    {content.removed.length === 0 ? (
                                        <p className="text-sm text-gray-600">
                                            No EXIF, XMP, IPTC or comment data found.
                                        </p>
                                    ) : (
                                        <>
                                            <p className="text-sm text-gray-600">
                                                Found: {content.removed.join(', ')}. Removing keeps the picture quality,
                                                its rotation and its colour profile. Extra images such as an HDR gain
                                                map or a motion photo are removed too.
                                            </p>
                                            <Button
                                                onClick={() => void save(loaded.file, async () => content.cleaned)}
                                                disabled={saving}
                                            >
                                                Remove all metadata
                                            </Button>
                                        </>
                                    )}
                                </div>
                            )}

                            {content?.kind === 'document' && (
                                <form
                                    className="panel space-y-4 p-5"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        void saveChanges(loaded.file, content);
                                    }}
                                >
                                    <h2 className="text-lg font-semibold text-ink">Document metadata</h2>
                                    {content.meta.signed && (
                                        <p className="flex items-start gap-3 rounded-xl border border-warning-500 p-4 text-sm text-ink">
                                            <WarningCircle
                                                weight="bold"
                                                className="mt-0.5 h-4 w-4 shrink-0"
                                                aria-hidden
                                            />
                                            This file is digitally signed. A saved copy will no longer pass the
                                            signature check.
                                        </p>
                                    )}
                                    {content.meta.fields.length === 0 && (
                                        <p className="text-sm text-gray-600">
                                            This file has no document properties to edit.
                                        </p>
                                    )}
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        {content.meta.fields.map(({ key, label, type }) => (
                                            <label
                                                key={key}
                                                className="block min-w-0 space-y-1.5 text-sm font-medium text-ink"
                                            >
                                                {label}
                                                <input
                                                    type={type === 'date' ? 'datetime-local' : 'text'}
                                                    step={type === 'date' ? 1 : undefined}
                                                    className="field w-full"
                                                    value={draft[key] ?? ''}
                                                    onChange={(e) =>
                                                        setDraft((current) => ({ ...current, [key]: e.target.value }))
                                                    }
                                                    autoComplete="off"
                                                />
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-sm text-gray-600">
                                        Empty a field to delete it. {LEFT_BEHIND[content.format]}
                                        {content.format === 'pdf' &&
                                            ' Saving also removes the hidden XMP copy of these fields.'}
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        <Button type="submit" disabled={saving || changedKeys.length === 0}>
                                            Save a copy
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={saving}
                                            onClick={() =>
                                                void save(loaded.file, async () =>
                                                    (await FORMATS[content.format]()).clean(content.bytes),
                                                )
                                            }
                                        >
                                            Remove all metadata
                                        </Button>
                                    </div>
                                </form>
                            )}
                        </motion.div>
                    </>
                )}

                {result && (
                    <motion.p
                        role={result.ok ? 'status' : 'alert'}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn(
                            'flex items-start gap-3 rounded-xl border p-4 text-sm',
                            result.ok
                                ? 'border-primary-200 bg-primary-50 text-primary-700'
                                : 'border-red-200 bg-error-50 text-error-600',
                        )}
                    >
                        {result.ok ? (
                            <CheckCircle weight="bold" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        ) : (
                            <WarningCircle weight="bold" className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        )}
                        {result.message}
                    </motion.p>
                )}
            </div>

            {batch.items.length === 0 && (
                <div className="min-w-0 lg:col-span-2">
                    <SystemCommands filename={filename} onFilenameChange={setFilename} />
                </div>
            )}
        </div>
    );
}

'use client';

import { useRef, useState } from 'react';
import { BatchList } from '@/components/tools/batch-list';
import { useBatch } from '@/hooks/use-batch';
import { downloadAll } from '@/lib/batch-download';
import { downloadBlob, EncryptedFileError } from '@/features/merge-pdf/lib/pdf-utils';
import type { DocumentMetadata, MetadataValues } from '../lib/fields';
import { cleanFile, detectFormat, type CleanedFile } from '../lib/clean';
import { stripJpeg } from '../lib/jpeg';
import { MetadataScene } from './metadata-scene';
import { SystemCommands } from './system-commands';
import { useLeaveGuard } from '@/lib/leave-guard';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { ErrorSlip, NoteSlip } from '@/components/tools/spread';
import { FirstPage, NameSheet, PicturePrint } from '@/components/tools/first-page';
import { useDropzone } from '@/lib/file-drop';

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
    const [saving, setSaving] = useState(false);
    useLeaveGuard(saving);
    const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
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

    const dropzone = useDropzone({ onDrop: takeFiles, multiple: true, noClick: true, noKeyboard: true });
    const { getRootProps, getInputProps } = dropzone;
    const adder = useDropzone({ onDrop: takeFiles, multiple: true });
    const start = !loaded && batch.items.length === 0;
    const shell = 'w-full space-y-10';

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

    const feedback =
        result &&
        (result.ok ? (
            <p role="status" className="text-ink">
                {result.message}
            </p>
        ) : (
            <ErrorSlip>{result.message}</ErrorSlip>
        ));

    return (
        // Before any file the start sheet is the drop area; afterwards the whole tool is.
        <div {...(start ? { className: shell } : getRootProps({ className: shell }))}>
            {!start && <input {...getInputProps()} />}

            <div className="min-w-0 space-y-5">
                {batch.items.length > 0 ? (
                    <>
                        <p className="text-ink">
                            Removing all metadata from each file. Your originals are not changed.
                        </p>
                        <BatchList
                            items={batch.items}
                            renderDone={(item) =>
                                item.result && (
                                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                                        <p className="min-w-0 flex-1 basis-40 text-gray-600">
                                            {item.result.removed === null
                                                ? 'All metadata removed'
                                                : item.result.removed.length === 0
                                                  ? 'No metadata found'
                                                  : `Removed ${item.result.removed.join(', ')}`}
                                        </p>
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            onClick={() =>
                                                void downloadAll(
                                                    [{ name: item.file.name, blob: item.result!.blob }],
                                                    item.file.name,
                                                )
                                            }
                                        >
                                            Download copy
                                        </button>
                                    </div>
                                )
                            }
                            onRemove={batch.remove}
                            onRetry={batch.retry}
                            onCancel={batch.cancelOne}
                            onDownloadAll={() =>
                                void downloadAll(
                                    batch.done.flatMap((item) =>
                                        item.result ? [{ name: item.file.name, blob: item.result.blob }] : [],
                                    ),
                                    'files-without-metadata.zip',
                                )
                            }
                        />
                        <AddFiles dropzone={adder} label="Add more files" drive={{ onFiles: takeFiles }} />
                        {feedback}
                    </>
                ) : !loaded ? (
                    <StartSheet
                        dropzone={dropzone}
                        title="Drop a file here"
                        hint="Edit PDF, DOCX, XLSX and PPTX, or clean a JPEG. Several files are cleared at once"
                        action="Choose files"
                        onFiles={takeFiles}
                        sample={{ label: 'Try a sample contract', files: ['contract'] }}
                        scene={<MetadataScene />}
                    />
                ) : (
                    <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
                        <div className="tool-stage min-w-0 space-y-4">
                            {content?.kind === 'jpeg' ? (
                                <PicturePrint file={loaded.file} />
                            ) : /\.pdf$/i.test(loaded.file.name) ? (
                                <FirstPage file={loaded.file} className="mx-auto" />
                            ) : (
                                <NameSheet name={loaded.file.name} />
                            )}
                        </div>

                        <div className="tool-side min-w-0 space-y-5" aria-live="polite">
                            <h2 className="text-xl font-semibold break-all text-ink">{loaded.file.name}</h2>

                            {content?.kind === 'reading' && <p className="text-gray-600">Reading file…</p>}

                            {content?.kind === 'failed' && <ErrorSlip>{content.message}</ErrorSlip>}

                            {content?.kind === 'other' && (
                                <p className="text-ink">
                                    The metadata inside this type of file cannot be edited here. You can still get a
                                    command for its dates and origin.
                                </p>
                            )}

                            {content?.kind === 'jpeg' && (
                                <div className="space-y-4">
                                    {content.removed.length === 0 ? (
                                        <p className="text-ink">No EXIF, XMP, IPTC or comment data found.</p>
                                    ) : (
                                        <>
                                            <p className="text-ink">
                                                Found: {content.removed.join(', ')}. Removing keeps the picture quality,
                                                its rotation and its colour profile. Extra images such as an HDR gain
                                                map or a motion photo are removed too.
                                            </p>
                                            <button
                                                type="button"
                                                className="btn-primary min-h-12 w-full"
                                                onClick={() => void save(loaded.file, async () => content.cleaned)}
                                                disabled={saving}
                                            >
                                                Remove all metadata
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}

                            {content?.kind === 'document' && (
                                <form
                                    className="space-y-4"
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        void saveChanges(loaded.file, content);
                                    }}
                                >
                                    {content.meta.signed && (
                                        <NoteSlip>
                                            This file is digitally signed. A saved copy will no longer pass the
                                            signature check.
                                        </NoteSlip>
                                    )}
                                    {content.meta.fields.length === 0 && (
                                        <p className="text-gray-600">This file has no document properties to edit.</p>
                                    )}
                                    <div className="grid gap-4">
                                        {content.meta.fields.map(({ key, label, type }) => (
                                            <label key={key} className="block min-w-0 space-y-1.5 font-medium text-ink">
                                                {label}
                                                <input
                                                    type={type === 'date' ? 'datetime-local' : 'text'}
                                                    step={type === 'date' ? 1 : undefined}
                                                    className="field w-full font-normal"
                                                    value={draft[key] ?? ''}
                                                    onChange={(e) =>
                                                        setDraft((current) => ({ ...current, [key]: e.target.value }))
                                                    }
                                                    autoComplete="off"
                                                />
                                            </label>
                                        ))}
                                    </div>
                                    <p className="text-gray-600">
                                        Empty a field to delete it. {LEFT_BEHIND[content.format]}
                                        {content.format === 'pdf' &&
                                            ' Saving also removes the hidden XMP copy of these fields.'}
                                    </p>
                                    <div className="flex flex-wrap gap-3">
                                        <button
                                            type="submit"
                                            className="btn-primary min-h-12"
                                            disabled={saving || changedKeys.length === 0}
                                        >
                                            Save a copy
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-secondary"
                                            disabled={saving}
                                            onClick={() =>
                                                void save(loaded.file, async () =>
                                                    (await FORMATS[content.format]()).clean(content.bytes),
                                                )
                                            }
                                        >
                                            Remove all metadata
                                        </button>
                                    </div>
                                </form>
                            )}

                            {feedback}
                            <div className="border-t border-dashed border-gray-300 pt-4">
                                <AddFiles
                                    dropzone={adder}
                                    label="Choose another"
                                    disabled={saving}
                                    drive={{ onFiles: takeFiles }}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {batch.items.length === 0 && <SystemCommands filename={filename} onFilenameChange={setFilename} />}
        </div>
    );
}

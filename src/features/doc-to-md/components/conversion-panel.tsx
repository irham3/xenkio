'use client';

import { useState, useCallback, useDeferredValue, useMemo } from 'react';
import { DownloadSimple, CircleNotch } from '@phosphor-icons/react';
import { DocFileState, EngineStatus } from '../types';
import { toast } from 'sonner';
import { MarkdownPreview } from '@/features/markdown-editor/components/markdown-preview';
import { formatSize } from '@/features/merge-pdf/lib/pdf-utils';
import { ErrorSlip } from '@/components/tools/spread';
import { AddFiles } from '@/components/tools/start-sheet';
import { markdownFileNames } from '../lib/formats';
import { markdownToSafeHtml } from '@/lib/safe-html';
import type { useDropzone } from '@/lib/file-drop';
import JSZip from 'jszip';
import { cn } from '@/lib/utils';
import { runPool } from '@/lib/pool';
import { useLeaveGuard } from '@/lib/leave-guard';

const STATUS_LABELS: Record<DocFileState['status'], string> = {
    pending: 'ready',
    converting: 'converting',
    success: 'converted',
    error: 'failed',
};

interface ConversionPanelProps {
    files: DocFileState[];
    setFiles: React.Dispatch<React.SetStateAction<DocFileState[]>>;
    engineStatus: EngineStatus;
    engineError: string | null;
    convertFile: (file: File) => Promise<string>;
    adder: ReturnType<typeof useDropzone>;
    onAddFromDrive: (files: File[]) => void;
}

function downloadBlob(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function MarkdownResult({ markdown, onChange }: { markdown: string; onChange: (value: string) => void }) {
    const deferred = useDeferredValue(markdown);
    const html = useMemo(() => markdownToSafeHtml(deferred), [deferred]);

    return (
        <div className="absolute inset-0 grid grid-rows-2 min-[54rem]:grid-rows-1 min-[54rem]:grid-cols-2">
            <textarea
                value={markdown}
                onChange={(e) => onChange(e.target.value)}
                aria-label="Markdown source"
                spellCheck={false}
                dir="auto"
                className="w-full h-full min-h-0 resize-none p-4 font-mono text-sm text-ink outline-none focus:ring-2 focus:ring-inset focus:ring-primary border-b border-dashed min-[54rem]:border-b-0 min-[54rem]:border-r border-gray-300"
            />
            <MarkdownPreview
                html={html}
                isEmpty={!markdown.trim()}
                className="h-full border-0 rounded-none shadow-none"
            />
        </div>
    );
}

export function ConversionPanel({
    files,
    setFiles,
    engineStatus,
    engineError,
    convertFile,
    adder,
    onAddFromDrive,
}: ConversionPanelProps) {
    const [activeFileId, setActiveFileId] = useState<string>(files[0]?.id || '');
    const [isConvertingAll, setIsConvertingAll] = useState(false);
    useLeaveGuard(isConvertingAll || files.some((file) => file.status === 'converting'));
    // After a failed load, converting again retries the download.
    const isReady = engineStatus === 'ready' || engineStatus === 'error';

    const activeFile = files.find((f) => f.id === activeFileId) ?? files[0];
    const canConvertActive = activeFile?.status === 'pending' || activeFile?.status === 'error';

    const handleDownloadSingle = () => {
        if (!activeFile?.markdown) return;
        const blob = new Blob([activeFile.markdown], { type: 'text/markdown' });
        downloadBlob(blob, markdownFileNames([activeFile.name])[0]);
    };

    const handleCopy = async () => {
        if (!activeFile?.markdown) return;
        try {
            await navigator.clipboard.writeText(activeFile.markdown);
            toast.success('Copied to clipboard');
        } catch {
            toast.error('Could not copy to the clipboard');
        }
    };

    const handleDownloadZip = async () => {
        const successfulFiles = files.filter((f) => f.status === 'success');
        if (successfulFiles.length === 0) {
            toast.error('No converted files to download.');
            return;
        }

        try {
            const zip = new JSZip();
            const names = markdownFileNames(successfulFiles.map((f) => f.name));
            successfulFiles.forEach((f, i) => {
                zip.file(names[i], f.markdown ?? '');
            });
            const content = await zip.generateAsync({ type: 'blob' });
            downloadBlob(content, 'converted-documents.zip');
            toast.success(`Downloaded ${successfulFiles.length} files as ZIP`);
        } catch (error) {
            console.error('ZIP creation failed', error);
            toast.error('Failed to create ZIP file');
        }
    };

    const runConversion = useCallback(
        async (fileToConvert: DocFileState) => {
            setFiles((prev) =>
                prev.map((f) => (f.id === fileToConvert.id ? { ...f, status: 'converting', error: undefined } : f)),
            );

            try {
                const result = await convertFile(fileToConvert.file);
                setFiles((prev) =>
                    prev.map((f) => (f.id === fileToConvert.id ? { ...f, status: 'success', markdown: result } : f)),
                );
            } catch (err) {
                setFiles((prev) =>
                    prev.map((f) =>
                        f.id === fileToConvert.id
                            ? { ...f, status: 'error', error: err instanceof Error ? err.message : 'Unknown error' }
                            : f,
                    ),
                );
            }
        },
        [convertFile, setFiles],
    );

    const handleConvertAll = async () => {
        if (!isReady) return;
        setIsConvertingAll(true);

        const pendingFiles = files.filter((f) => f.status === 'pending');
        await runPool(pendingFiles, 2, async (file) => {
            setActiveFileId(file.id);
            await runConversion(file);
        });

        setIsConvertingAll(false);
    };

    const handleConvertSingle = async () => {
        if (!activeFile || !canConvertActive || !isReady) return;
        setIsConvertingAll(true);
        await runConversion(activeFile);
        setIsConvertingAll(false);
    };

    const handleEdit = (id: string, markdown: string) => {
        setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, markdown } : f)));
    };

    const handleRemoveFile = (id: string) => {
        setFiles((prev) => prev.filter((f) => f.id !== id));
    };

    const totalFiles = files.length;
    const completedFiles = files.filter((f) => f.status === 'success').length;
    const pendingFiles = files.filter((f) => f.status === 'pending').length;

    const primary = pendingFiles > 1 ? 'all' : activeFile?.status === 'success' ? 'download' : 'one';
    const look = (button: typeof primary) => (primary === button ? 'btn-primary' : 'btn-secondary');

    return (
        <div className="grid items-start gap-8 min-[54rem]:grid-cols-[18rem_minmax(0,1fr)]">
            <div className="min-w-0 space-y-4">
                <p className="text-xl font-semibold text-ink">
                    {completedFiles} of {totalFiles} converted
                </p>
                {!isReady && (
                    <p role="status" className="flex items-center gap-2 text-gray-600">
                        <CircleNotch weight="bold" className="size-4 animate-spin" aria-hidden="true" />
                        Loading environment...
                    </p>
                )}

                <ul className="max-h-[50vh] divide-y divide-dashed divide-gray-300 overflow-y-auto">
                    {files.map((f) => (
                        <li key={f.id} className="flex items-center justify-between gap-2">
                            <button
                                type="button"
                                aria-pressed={activeFile?.id === f.id}
                                onClick={() => setActiveFileId(f.id)}
                                className="min-h-11 min-w-0 flex-1 py-2 text-left"
                            >
                                <span
                                    className={cn(
                                        'block truncate text-ink',
                                        activeFile?.id === f.id && 'font-semibold',
                                    )}
                                >
                                    {f.name}
                                </span>
                                <span className="block text-[0.9375rem] text-gray-600">
                                    {formatSize(f.size)}, {STATUS_LABELS[f.status]}
                                </span>
                            </button>
                            <button
                                type="button"
                                className="link-action"
                                aria-label={`Remove ${f.name}`}
                                onClick={() => handleRemoveFile(f.id)}
                            >
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>

                <AddFiles dropzone={adder} label="Add files" drive={{ onFiles: onAddFromDrive }} />

                <div className="flex flex-col gap-2 border-t border-dashed border-gray-300 pt-4">
                    {pendingFiles > 0 && (
                        <button
                            type="button"
                            className={cn(look('all'), 'min-h-12')}
                            onClick={handleConvertAll}
                            disabled={!isReady || isConvertingAll}
                        >
                            {isConvertingAll ? 'Processing' : 'Convert all'}
                        </button>
                    )}
                    {completedFiles > 1 && (
                        <button type="button" className="btn-secondary" onClick={handleDownloadZip}>
                            Download ZIP
                        </button>
                    )}
                </div>
            </div>

            <div className="min-w-0 space-y-3">
                {engineError && <ErrorSlip>{engineError}</ErrorSlip>}

                {activeFile && (
                    <>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className="min-w-0 truncate text-xl font-semibold text-ink">{activeFile.name}</h2>
                            <div className="flex items-center gap-3">
                                {activeFile.status === 'success' && (
                                    <>
                                        <button type="button" className="link-action" onClick={handleCopy}>
                                            Copy
                                        </button>
                                        <button
                                            type="button"
                                            className={look('download')}
                                            onClick={handleDownloadSingle}
                                            aria-label="Download Markdown"
                                        >
                                            <DownloadSimple weight="bold" className="size-4" aria-hidden="true" />
                                            Download
                                        </button>
                                    </>
                                )}
                                {canConvertActive && (
                                    <button
                                        type="button"
                                        className={look('one')}
                                        onClick={handleConvertSingle}
                                        disabled={!isReady || isConvertingAll}
                                        aria-label="Convert"
                                    >
                                        {activeFile.status === 'error' ? 'Retry' : 'Convert'}
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="relative h-[70vh] min-h-[480px] overflow-auto bg-surface shadow-soft">
                            {activeFile.status === 'success' && (
                                <MarkdownResult
                                    markdown={activeFile.markdown ?? ''}
                                    onChange={(markdown) => handleEdit(activeFile.id, markdown)}
                                />
                            )}
                            {activeFile.status === 'converting' && (
                                <div
                                    role="status"
                                    className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-gray-600"
                                >
                                    <CircleNotch weight="bold" className="size-8 animate-spin text-brand" />
                                    <p>Converting document...</p>
                                </div>
                            )}
                            {activeFile.status === 'error' && (
                                <div className="p-6">
                                    <ErrorSlip>Conversion failed. {activeFile.error}</ErrorSlip>
                                </div>
                            )}
                            {activeFile.status === 'pending' && (
                                <p className="absolute inset-0 flex items-center justify-center text-gray-600">
                                    Ready to convert
                                </p>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

'use client';

import { useState, useCallback, useDeferredValue, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
    CheckCircle,
    DownloadSimple,
    ArrowsClockwise,
    WarningCircle,
    CircleNotch,
    Copy,
    FileText,
    Archive,
    Play,
    Clock,
    Plus,
    Trash,
} from '@phosphor-icons/react';
import { DocFileState, EngineStatus } from '../types';
import { toast } from 'sonner';
import { MarkdownPreview } from '@/features/markdown-editor/components/markdown-preview';
import { markdownFileNames } from '../lib/formats';
import { markdownToSafeHtml } from '../lib/safe-html';
import JSZip from 'jszip';
import { cn } from '@/lib/utils';
import { EmptyState } from '@/components/shared';
import { runPool } from '@/lib/pool';
import { useLeaveGuard } from '@/lib/leave-guard';

interface ConversionPanelProps {
    files: DocFileState[];
    setFiles: React.Dispatch<React.SetStateAction<DocFileState[]>>;
    engineStatus: EngineStatus;
    engineError: string | null;
    convertFile: (file: File) => Promise<string>;
    onReset: () => void;
    onAddFiles: () => void;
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
        <div className="absolute inset-0 grid grid-rows-2 lg:grid-rows-1 lg:grid-cols-2">
            <textarea
                value={markdown}
                onChange={(e) => onChange(e.target.value)}
                aria-label="Markdown source"
                spellCheck={false}
                dir="auto"
                className="w-full h-full min-h-0 resize-none p-4 font-mono text-sm text-ink outline-none focus:ring-2 focus:ring-inset focus:ring-primary border-b lg:border-b-0 lg:border-r border-gray-200"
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
    onReset,
    onAddFiles,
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

    return (
        <div className="panel flex h-[75vh] min-h-[560px] w-full flex-col overflow-hidden sm:min-h-[400px]">
            {/* Global Header */}
            <div className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-1.5">
                <div className="flex items-center gap-4">
                    <span className="font-semibold text-ink text-sm flex items-center">
                        <FileText weight="bold" className="w-4 h-4 mr-2 text-brand" />
                        {completedFiles} / {totalFiles} converted
                    </span>
                    {!isReady && (
                        <span role="status" className="text-xs text-gray-600 flex items-center">
                            <CircleNotch weight="bold" className="w-3 h-3 mr-1.5 animate-spin" />
                            Loading environment...
                        </span>
                    )}
                </div>

                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
                    {completedFiles > 1 && (
                        <Button variant="outline" size="sm" onClick={handleDownloadZip} className="shrink-0">
                            <Archive weight="bold" className="w-4 h-4 mr-2" />
                            Download ZIP
                        </Button>
                    )}
                    {pendingFiles > 0 && (
                        <Button
                            size="sm"
                            onClick={handleConvertAll}
                            disabled={!isReady || isConvertingAll}
                            className="shrink-0"
                        >
                            {isConvertingAll ? (
                                <>
                                    <CircleNotch weight="bold" className="w-4 h-4 mr-2 animate-spin" /> Processing...
                                </>
                            ) : (
                                <>
                                    <Play weight="bold" className="w-4 h-4 mr-2" /> Convert all
                                </>
                            )}
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onReset}
                        className="text-gray-600 hover:text-error-600 hover:bg-error-50 shrink-0"
                        disabled={isConvertingAll}
                    >
                        <ArrowsClockwise weight="bold" className="w-4 h-4 mr-2" />
                        Start over
                    </Button>
                </div>
            </div>

            {engineError && (
                <div
                    role="alert"
                    className="p-3 bg-error-50 border-b border-red-100 text-red-800 text-sm flex items-center shrink-0"
                >
                    <WarningCircle weight="bold" className="w-4 h-4 mr-2 shrink-0" />
                    <span>{engineError}</span>
                </div>
            )}

            {/* Main Content Area */}
            <div className="flex flex-1 flex-col overflow-hidden sm:flex-row">
                {/* Left Sidebar - File List */}
                <div className="relative flex max-h-52 w-full shrink-0 flex-col overflow-y-auto border-b border-gray-200 bg-washi sm:max-h-none sm:w-64 sm:border-b-0 sm:border-r">
                    <div className="sticky top-0 z-10 border-b border-gray-200 bg-washi p-3">
                        <Button variant="outline" size="sm" onClick={onAddFiles} className="w-full">
                            <Plus weight="bold" className="w-4 h-4 mr-2" />
                            Add files
                        </Button>
                    </div>
                    {files.map((f) => (
                        <div
                            key={f.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setActiveFileId(f.id)}
                            onKeyDown={(e) => {
                                // Keys pressed on the nested remove button belong to that button.
                                if (e.target !== e.currentTarget) return;
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setActiveFileId(f.id);
                                }
                            }}
                            className={cn(
                                'text-left px-3 sm:px-4 py-3 border-b border-gray-200 hover:bg-washi-deep transition-colors flex items-start gap-3 w-full group cursor-pointer',
                                activeFile?.id === f.id
                                    ? 'border-l-2 border-l-primary bg-surface'
                                    : 'border-l-2 border-l-transparent',
                            )}
                        >
                            <div className="mt-0.5 shrink-0">
                                {f.status === 'pending' && <Clock weight="bold" className="w-4 h-4 text-gray-500" />}
                                {f.status === 'converting' && (
                                    <CircleNotch weight="bold" className="w-4 h-4 text-brand animate-spin" />
                                )}
                                {f.status === 'success' && (
                                    <CheckCircle weight="bold" className="w-4 h-4 text-success-600" />
                                )}
                                {f.status === 'error' && (
                                    <WarningCircle weight="bold" className="w-4 h-4 text-error-600" />
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p
                                    className={cn(
                                        'text-sm font-medium truncate',
                                        activeFile?.id === f.id ? 'text-ink' : 'text-gray-600',
                                    )}
                                >
                                    {f.name}
                                </p>
                                <p className="mt-0.5 font-mono text-xs text-gray-600">
                                    {(f.size / 1024 / 1024).toFixed(2)} MB
                                </p>
                            </div>
                            <div className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-9 text-gray-500 hover:text-error-600 hover:bg-error-50"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveFile(f.id);
                                    }}
                                    title="Remove file"
                                    aria-label={`Remove ${f.name}`}
                                >
                                    <Trash weight="bold" className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Right Area - Active File Content */}
                <div className="flex-1 flex flex-col bg-surface overflow-hidden relative">
                    {activeFile ? (
                        <>
                            {/* Active File Header */}
                            <div className="min-h-14 border-b border-gray-200 flex items-center justify-between px-4 shrink-0">
                                <h2 className="truncate pr-4 text-sm font-semibold text-ink">{activeFile.name}</h2>

                                <div className="flex items-center gap-2 shrink-0">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => handleRemoveFile(activeFile.id)}
                                        className="size-11 text-gray-500 hover:text-error-600 hover:bg-error-50"
                                        title="Remove file"
                                        aria-label="Remove file"
                                    >
                                        <Trash weight="bold" className="w-4 h-4" />
                                    </Button>
                                    <div className="w-px h-4 bg-gray-200 mx-1"></div>

                                    {activeFile.status === 'success' && (
                                        <>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={handleCopy}
                                                className="hidden text-gray-600 sm:flex"
                                            >
                                                <Copy weight="bold" className="w-3.5 h-3.5 mr-1.5" />
                                                Copy
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={handleDownloadSingle}
                                                aria-label="Download Markdown"
                                            >
                                                <DownloadSimple weight="bold" className="w-3.5 h-3.5 sm:mr-1.5" />
                                                <span className="hidden sm:inline">Download</span>
                                            </Button>
                                        </>
                                    )}
                                    {canConvertActive && (
                                        <Button
                                            size="sm"
                                            onClick={handleConvertSingle}
                                            disabled={!isReady || isConvertingAll}
                                            aria-label="Convert"
                                        >
                                            <Play weight="bold" className="w-3.5 h-3.5 sm:mr-1.5" />
                                            <span className="hidden sm:inline">
                                                {activeFile.status === 'error' ? 'Retry' : 'Convert'}
                                            </span>
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {/* Active File Body */}
                            <div className="flex-1 overflow-auto relative">
                                {activeFile.status === 'success' && (
                                    <MarkdownResult
                                        markdown={activeFile.markdown ?? ''}
                                        onChange={(markdown) => handleEdit(activeFile.id, markdown)}
                                    />
                                )}

                                {activeFile.status === 'converting' && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-600">
                                        <CircleNotch weight="bold" className="w-8 h-8 animate-spin text-brand mb-4" />
                                        <p>Converting document...</p>
                                    </div>
                                )}

                                {activeFile.status === 'error' && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                                        <WarningCircle weight="bold" className="mb-4 size-10 text-error-600" />
                                        <h3 className="mb-2 text-lg font-semibold text-ink">Conversion failed</h3>
                                        <p role="alert" className="text-error-600 max-w-md">
                                            {activeFile.error}
                                        </p>
                                    </div>
                                )}

                                {activeFile.status === 'pending' && (
                                    <EmptyState className="h-full">Ready to convert</EmptyState>
                                )}
                            </div>
                        </>
                    ) : (
                        <EmptyState>Select a file to view</EmptyState>
                    )}
                </div>
            </div>
        </div>
    );
}

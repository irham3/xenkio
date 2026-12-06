'use client';

import React from 'react';
import { toast } from 'sonner';
import { keepOnPage } from '../../sign-pdf/placement';
import { useStampPdf } from '../hooks/use-stamp-pdf';
import { StampPicker } from './stamp-picker';
import { StampAppearance, StampContentEditor } from './stamp-content-editor';
import { PdfViewer } from './pdf-viewer';
import { Button } from '@/components/ui/button';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';
import { DriveLinkImport } from '@/components/shared';
import {
    UploadSimple,
    DownloadSimple,
    ArrowCounterClockwise,
    CircleNotch,
    FileText,
    ArrowsClockwise,
    WarningCircle,
} from '@phosphor-icons/react/dist/ssr';

export function StampPdfTool() {
    const {
        pdf,
        error,
        isLoading,
        isSaving,
        stamps,
        selectedId,
        editingId,
        pageIndex,
        openFile,
        reset,
        addStamp,
        updateStamp,
        removeStamp,
        copyToAllPages,
        selectStamp,
        setEditingStamp,
        changePage,
        download,
    } = useStampPdf();

    const {
        getRootProps,
        getInputProps,
        isDragActive,
        open: openFilePicker,
    } = useDropzone({
        onDrop: (acceptedFiles: File[]) => {
            if (acceptedFiles[0]) openFile(acceptedFiles[0]);
        },
        onDropRejected: () => toast.error('Choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        noClick: !!pdf,
        noKeyboard: !!pdf,
    });

    const handleEditStamp = (id: string) => {
        if (editingId === id) {
            setEditingStamp(null);
        } else {
            setEditingStamp(id);
            selectStamp(id);
        }
    };

    const editingStamp = stamps.find((s) => s.id === editingId);

    // No file loaded — show upload
    if (!pdf) {
        return (
            <div className="space-y-4">
                <div
                    {...getRootProps()}
                    className={cn(
                        'dropzone cursor-pointer px-6 py-12 text-center',
                        isDragActive && 'border-primary bg-primary-50',
                    )}
                >
                    <input {...getInputProps()} />
                    <div className="flex flex-col items-center gap-4">
                        <UploadSimple className="size-10 text-brand" weight="duotone" />
                        <div>
                            <p className="text-lg font-semibold text-ink">
                                {isDragActive ? 'Drop your PDF here' : 'Upload PDF to stamp'}
                            </p>
                            <p className="text-sm text-gray-600 mt-1">Drop or click to browse</p>
                        </div>
                    </div>
                    {isLoading && (
                        <div className="mt-4 flex items-center justify-center gap-2 text-brand">
                            <CircleNotch className="w-4 h-4 animate-spin" weight="duotone" />
                            <span className="text-sm font-medium">Loading PDF...</span>
                        </div>
                    )}
                    {error && (
                        <div role="alert" className="mt-4 flex items-center justify-center gap-2 text-error-600">
                            <WarningCircle className="w-4 h-4" weight="duotone" />
                            <span className="text-sm">{error}</span>
                        </div>
                    )}
                </div>
                <DriveLinkImport onFile={openFile} disabled={isLoading} />
            </div>
        );
    }

    return (
        <div className="space-y-4" {...getRootProps()}>
            <input {...getInputProps()} />

            {/* Toolbar */}
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" weight="duotone" />
                    <span className="max-w-[200px] truncate text-sm font-medium text-ink">{pdf.file.name}</span>
                    <span className="font-mono text-xs text-gray-600">
                        ({pdf.pages.length} {pdf.pages.length === 1 ? 'page' : 'pages'})
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" onClick={openFilePicker} disabled={isLoading}>
                        <ArrowsClockwise className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                        Switch PDF
                    </Button>
                    <Button variant="outline" onClick={reset}>
                        <ArrowCounterClockwise className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                        Reset
                    </Button>
                    <Button onClick={download} disabled={stamps.length === 0 || isSaving || isLoading}>
                        {isSaving || isLoading ? (
                            <CircleNotch className="w-3.5 h-3.5 mr-1.5 animate-spin" weight="duotone" />
                        ) : (
                            <DownloadSimple className="w-3.5 h-3.5 mr-1.5" weight="duotone" />
                        )}
                        Download
                    </Button>
                </div>
            </div>

            {error && (
                <div role="alert" className="flex items-center gap-2 text-error-600 bg-error-50 rounded-xl p-3 text-sm">
                    <WarningCircle className="w-4 h-4 flex-shrink-0" weight="duotone" />
                    {error}
                </div>
            )}

            {/* Main layout: sidebar + PDF viewer */}
            <div className="flex gap-4 flex-col lg:flex-row">
                {/* Left sidebar — stamp picker & editor */}
                <div className="w-full lg:w-72 flex-shrink-0 space-y-4 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
                    <StampPicker onSelect={addStamp} />

                    {/* Stamp editor panel */}
                    {editingStamp && (
                        <div className="panel p-3">
                            <StampContentEditor stamp={editingStamp} onUpdate={updateStamp} />
                            <StampAppearance
                                stamp={editingStamp}
                                pageCount={pdf.pages.length}
                                onRotate={(rotation) =>
                                    updateStamp(
                                        editingStamp.id,
                                        keepOnPage(pdf.pages[editingStamp.pageIndex], { ...editingStamp, rotation }),
                                    )
                                }
                                onOpacity={(opacity) => updateStamp(editingStamp.id, { opacity })}
                                onCopyToAllPages={() => copyToAllPages(editingStamp.id)}
                            />
                        </div>
                    )}

                    {/* Stamps list */}
                    {stamps.length > 0 && (
                        <div className="space-y-2">
                            <h2 className="text-sm font-semibold text-ink">Placed stamps ({stamps.length})</h2>
                            <div className="space-y-1">
                                {stamps.map((stamp) => (
                                    <button
                                        type="button"
                                        key={stamp.id}
                                        aria-pressed={selectedId === stamp.id}
                                        className={cn(
                                            'flex min-h-11 w-full cursor-pointer items-center justify-between rounded-xl border px-3 text-left text-sm transition-colors',
                                            selectedId === stamp.id
                                                ? 'border-primary bg-primary-50'
                                                : 'border-gray-200 bg-surface hover:bg-washi-deep',
                                        )}
                                        onClick={() => {
                                            changePage(stamp.pageIndex);
                                            selectStamp(stamp.id);
                                            setEditingStamp(stamp.id);
                                        }}
                                    >
                                        <span className="text-gray-700 truncate capitalize text-xs">
                                            {stamp.type}
                                            {stamp.label ? `: ${stamp.label}` : ''}
                                            {stamp.type === 'date' ? `: ${stamp.date}` : ''}
                                        </span>
                                        <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                                            p.{stamp.pageIndex + 1}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* PDF viewer */}
                <div className="flex-1 min-w-0">
                    <PdfViewer
                        pdf={pdf}
                        stamps={stamps}
                        currentPageIndex={pageIndex}
                        selectedStampId={selectedId}
                        editingStampId={editingId}
                        onUpdateStamp={updateStamp}
                        onRemoveStamp={removeStamp}
                        onSelectStamp={selectStamp}
                        onEditStamp={handleEditStamp}
                        onPageChange={changePage}
                    />
                </div>
            </div>
        </div>
    );
}

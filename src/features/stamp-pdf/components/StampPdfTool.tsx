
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
import { UploadSimple, DownloadSimple, ArrowCounterClockwise, CircleNotch, FileText, ArrowsClockwise, WarningCircle } from '@phosphor-icons/react/dist/ssr';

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

    const { getRootProps, getInputProps, isDragActive, open: openFilePicker } = useDropzone({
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
            <div
                {...getRootProps()}
                className={cn(
                    'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all',
                    isDragActive
                        ? 'border-primary-500 bg-primary-50/50'
                        : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
                )}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
                        <UploadSimple className="w-7 h-7 text-gray-400"  weight="duotone"/>
                    </div>
                    <div>
                        <p className="text-lg font-semibold text-gray-700">
                            {isDragActive ? 'Drop your PDF here' : 'Upload PDF to stamp'}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                            Drag & drop or click to browse · Max 20MB
                        </p>
                    </div>
                </div>
                {isLoading && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-primary-600">
                        <CircleNotch className="w-4 h-4 animate-spin"  weight="duotone"/>
                        <span className="text-sm font-medium">Loading PDF...</span>
                    </div>
                )}
                {error && (
                    <div role="alert" className="mt-4 flex items-center justify-center gap-2 text-red-600">
                        <WarningCircle className="w-4 h-4"  weight="duotone"/>
                        <span className="text-sm">{error}</span>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-4" {...getRootProps()}>
            <input {...getInputProps()} />

            {/* Toolbar */}
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-gray-400 flex-shrink-0"  weight="duotone"/>
                    <span className="text-sm font-medium text-gray-700 truncate max-w-[200px]">
                        {pdf.file.name}
                    </span>
                    <span className="text-xs text-gray-400">
                        ({pdf.pages.length} {pdf.pages.length === 1 ? 'page' : 'pages'})
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={openFilePicker}
                        disabled={isLoading}
                        className="text-xs h-8"
                    >
                        <ArrowsClockwise className="w-3.5 h-3.5 mr-1.5"  weight="duotone"/>
                        Switch PDF
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={reset}
                        className="text-xs h-8"
                    >
                        <ArrowCounterClockwise className="w-3.5 h-3.5 mr-1.5"  weight="duotone"/>
                        Reset
                    </Button>
                    <Button
                        size="sm"
                        onClick={download}
                        disabled={stamps.length === 0 || isSaving || isLoading}
                        className="text-xs h-8"
                    >
                        {isSaving || isLoading ? (
                            <CircleNotch className="w-3.5 h-3.5 mr-1.5 animate-spin"  weight="duotone"/>
                        ) : (
                            <DownloadSimple className="w-3.5 h-3.5 mr-1.5"  weight="duotone"/>
                        )}
                        Download
                    </Button>
                </div>
            </div>

            {error && (
                <div role="alert" className="flex items-center gap-2 text-red-600 bg-red-50 rounded-lg p-3 text-sm">
                    <WarningCircle className="w-4 h-4 flex-shrink-0"  weight="duotone"/>
                    {error}
                </div>
            )}

            {/* Main layout: sidebar + PDF viewer */}
            <div className="flex gap-4 flex-col lg:flex-row">

                {/* Left sidebar — stamp picker & editor */}
                <div className="w-full lg:w-72 flex-shrink-0 space-y-4">
                    <StampPicker onSelect={addStamp} />

                    {/* Stamp editor panel */}
                    {editingStamp && (
                        <div className="border border-gray-200 rounded-lg p-3 bg-white shadow-sm">
                            <StampContentEditor
                                stamp={editingStamp}
                                onUpdate={updateStamp}
                            />
                            <StampAppearance
                                stamp={editingStamp}
                                pageCount={pdf.pages.length}
                                onRotate={(rotation) =>
                                    updateStamp(editingStamp.id, keepOnPage(pdf.pages[editingStamp.pageIndex], { ...editingStamp, rotation }))
                                }
                                onOpacity={(opacity) => updateStamp(editingStamp.id, { opacity })}
                                onCopyToAllPages={() => copyToAllPages(editingStamp.id)}
                            />
                        </div>
                    )}

                    {/* Stamps list */}
                    {stamps.length > 0 && (
                        <div className="space-y-2">
                            <h3 className="text-sm font-semibold text-gray-700">
                                Placed Stamps ({stamps.length})
                            </h3>
                            <div className="space-y-1">
                                {stamps.map((stamp) => (
                                    <button
                                        type="button"
                                        key={stamp.id}
                                        aria-pressed={selectedId === stamp.id}
                                        className={cn(
                                            'flex w-full items-center justify-between px-2.5 py-1.5 rounded-md text-left text-sm cursor-pointer transition-colors',
                                            selectedId === stamp.id
                                                ? 'bg-primary-50 border border-primary-200'
                                                : 'bg-gray-50 border border-transparent hover:bg-gray-100'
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
                                        <span className="text-[10px] text-gray-400 flex-shrink-0 ml-2">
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

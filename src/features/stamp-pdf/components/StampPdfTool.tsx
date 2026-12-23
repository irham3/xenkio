'use client';

import React from 'react';
import { toast } from 'sonner';
import { keepOnPage } from '../../sign-pdf/placement';
import { useStampPdf } from '../hooks/use-stamp-pdf';
import { StampPicker } from './stamp-picker';
import { StampAppearance, StampContentEditor } from './stamp-content-editor';
import { PdfViewer } from './pdf-viewer';
import { useDropzone } from '@/lib/file-drop';
import { cn } from '@/lib/utils';
import { ErrorSlip } from '@/components/tools/spread';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { StampScene } from './stamp-scene';
import { DownloadSimple, CircleNotch } from '@phosphor-icons/react/dist/ssr';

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
        addStamp,
        updateStamp,
        removeStamp,
        copyToAllPages,
        selectStamp,
        setEditingStamp,
        changePage,
        download,
    } = useStampPdf();

    const dropzone = useDropzone({
        onDrop: (acceptedFiles: File[]) => {
            if (acceptedFiles[0]) openFile(acceptedFiles[0]);
        },
        onDropRejected: () => toast.error('Choose a single PDF file.'),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
        noClick: !!pdf,
        noKeyboard: !!pdf,
    });
    const { getRootProps, getInputProps } = dropzone;
    const adder = useDropzone({
        onDrop: ([file]: File[]) => file && openFile(file),
        accept: { 'application/pdf': ['.pdf'] },
        multiple: false,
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
                <StartSheet
                    dropzone={dropzone}
                    title="Drop a PDF here"
                    hint="Put stamps, dates and labels on any page"
                    action={isLoading ? 'Opening the PDF' : 'Choose a PDF'}
                    disabled={isLoading}
                    onFiles={([file]) => file && openFile(file)}
                    sample={{ label: 'Try a sample invoice', files: ['invoice'] }}
                    scene={<StampScene />}
                />
                {error && <ErrorSlip>{error}</ErrorSlip>}
            </div>
        );
    }

    return (
        <div className="space-y-4" {...getRootProps()}>
            <input {...getInputProps()} />

            {error && <ErrorSlip>{error}</ErrorSlip>}

            <div className="grid items-start gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="tool-stage min-w-0 space-y-3">
                    <p className="break-words text-ink">
                        <span className="text-xl font-semibold">{pdf.file.name}</span>{' '}
                        <span className="text-gray-600">
                            {pdf.pages.length} {pdf.pages.length === 1 ? 'page' : 'pages'}
                        </span>
                    </p>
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
                    <AddFiles dropzone={adder} label="Choose another PDF" disabled={isLoading || isSaving} />
                </div>

                <div className="tool-side space-y-5">
                    <StampPicker onSelect={addStamp} />

                    {editingStamp && (
                        <div className="border-t border-dashed border-gray-300 pt-4">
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

                    {stamps.length > 0 && (
                        <div className="border-t border-dashed border-gray-300 pt-4">
                            <h2 className="text-xl font-semibold text-ink">Placed stamps ({stamps.length})</h2>
                            <div className="divide-y divide-dashed divide-gray-300">
                                {stamps.map((stamp) => (
                                    <button
                                        type="button"
                                        key={stamp.id}
                                        aria-pressed={selectedId === stamp.id}
                                        className={cn(
                                            'flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 text-left text-ink',
                                            selectedId === stamp.id && 'font-semibold',
                                        )}
                                        onClick={() => {
                                            changePage(stamp.pageIndex);
                                            selectStamp(stamp.id);
                                            setEditingStamp(stamp.id);
                                        }}
                                    >
                                        <span className="truncate capitalize">
                                            {stamp.type}
                                            {stamp.label ? `: ${stamp.label}` : ''}
                                            {stamp.type === 'date' ? `: ${stamp.date}` : ''}
                                        </span>
                                        <span className="shrink-0 text-gray-600">p.{stamp.pageIndex + 1}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="tool-action">
                        <button
                            type="button"
                            className="btn-primary min-h-12 w-full"
                            onClick={download}
                            disabled={stamps.length === 0 || isSaving || isLoading}
                        >
                            {isSaving || isLoading ? (
                                <CircleNotch className="size-5 animate-spin" weight="bold" aria-hidden="true" />
                            ) : (
                                <DownloadSimple className="size-5" weight="bold" aria-hidden="true" />
                            )}
                            Download
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

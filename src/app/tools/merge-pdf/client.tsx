'use client';

import { useState, useCallback } from 'react';
import { useDropzone, FileRejection } from '@/lib/file-drop';
import { LIST_DRAG } from '@/lib/list-drag';
import { cn } from '@/lib/utils';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
    DragEndEvent,
    DragStartEvent,
    DragOverlay,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, rectSortingStrategy } from '@dnd-kit/sortable';
import { PageSizeMode, PdfFile, StandardPageSize } from '@/features/merge-pdf/types';
import { AddFiles, StartSheet } from '@/components/tools/start-sheet';
import { MergeScene } from '@/features/merge-pdf/components/merge-scene';
import { PdfCard } from '@/features/merge-pdf/components/pdf-card';
import { SortablePdfCard } from '@/features/merge-pdf/components/sortable-pdf-card';
import { MergeSettings } from '@/features/merge-pdf/components/merge-settings';
import { mergePdfFiles } from '@/features/merge-pdf/lib/merge';
import {
    describeLoadError,
    downloadBlob,
    formatSize,
    loadPdfDocument,
    pdfBlob,
} from '@/features/merge-pdf/lib/pdf-utils';
import { ErrorSlip } from '@/components/tools/spread';
import { useLeaveGuard } from '@/lib/leave-guard';

export function MergePdfClient() {
    const [pdfFiles, setPdfFiles] = useState<PdfFile[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    useLeaveGuard(isProcessing);
    const [pageMode, setPageMode] = useState<PageSizeMode>('default');
    const [standardSize, setStandardSize] = useState<StandardPageSize>('A4');
    const [error, setError] = useState<string | null>(null);
    const [outputFilename, setOutputFilename] = useState('merged');
    const [activeId, setActiveId] = useState<string | null>(null);
    const [activeDragWidth, setActiveDragWidth] = useState<number | undefined>(undefined);
    const [pendingLoads, setPendingLoads] = useState(0);
    const sensors = useSensors(
        useSensor(MouseSensor, {
            activationConstraint: {
                distance: 4,
            },
        }),
        // Press and hold, so a swipe still scrolls the page.
        useSensor(TouchSensor, {
            activationConstraint: { delay: 200, tolerance: 8 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    const updateThumbnail = useCallback((id: string, rotation: number, thumbnailUrl: string) => {
        setPdfFiles((prev) =>
            prev.map((pdf) => (pdf.id === id && pdf.rotation === rotation ? { ...pdf, thumbnailUrl } : pdf)),
        );
    }, []);

    const rotatePdf = useCallback((id: string) => {
        setPdfFiles((prev) =>
            prev.map((pdf) =>
                pdf.id === id
                    ? {
                          ...pdf,
                          rotation: (pdf.rotation + 90) % 360,
                          thumbnailUrl: undefined,
                      }
                    : pdf,
            ),
        );
    }, []);

    const onDrop = useCallback(async (acceptedFiles: File[], rejections: FileRejection[]) => {
        const failures = rejections.map(({ file }) => `${file.name} (not a PDF)`);
        setError(null);
        setPendingLoads((count) => count + 1);

        const loaded: PdfFile[] = [];
        for (const file of acceptedFiles) {
            try {
                const pdf = await loadPdfDocument(await file.arrayBuffer());
                const pageCount = pdf.getPageCount();
                if (pageCount === 0) throw new Error('PDF has no pages');
                loaded.push({
                    id: crypto.randomUUID(),
                    file,
                    name: file.name,
                    pageCount,
                    size: file.size,
                    rotation: 0,
                });
            } catch (error) {
                failures.push(`${file.name} (${describeLoadError(error)})`);
            }
            await new Promise((resolve) => setTimeout(resolve));
        }

        setPendingLoads((count) => count - 1);
        if (failures.length > 0) setError(`Failed to load: ${failures.join(', ')}`);
        if (loaded.length > 0) setPdfFiles((prev) => [...prev, ...loaded]);
    }, []);

    const dropzone = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
        },
        noClick: pdfFiles.length > 0,
        noKeyboard: pdfFiles.length > 0,
    });
    const { getRootProps, getInputProps, isDragActive } = dropzone;
    const adder = useDropzone({ onDrop, accept: { 'application/pdf': ['.pdf'] } });

    const removePdf = (id: string) => {
        setPdfFiles((prev) => prev.filter((pdf) => pdf.id !== id));
        setError(null);
    };

    const handleDragStart = (event: DragStartEvent) => {
        const { activatorEvent } = event;
        const card =
            activatorEvent.target instanceof Element ? activatorEvent.target.closest('[aria-roledescription]') : null;
        setActiveDragWidth(card?.getBoundingClientRect().width);
        setActiveId(String(event.active.id));
    };

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            setPdfFiles((items) => {
                const oldIndex = items.findIndex((item) => item.id === active.id);
                const newIndex = items.findIndex((item) => item.id === over.id);
                return arrayMove(items, oldIndex, newIndex);
            });
        }
        setActiveId(null);
        setActiveDragWidth(undefined);
    };

    const mergePdfs = async () => {
        if (pdfFiles.length === 0) return;
        setIsProcessing(true);
        setError(null);

        try {
            const bytes = await mergePdfFiles(pdfFiles, pageMode, standardSize);
            const baseName = outputFilename.trim().replace(/\.pdf$/i, '') || 'merged';
            downloadBlob(pdfBlob(bytes), `${baseName}.pdf`);
        } catch (error) {
            console.error('Merge failed:', error);
            setError(error instanceof Error ? error.message : 'Failed to merge PDFs.');
        } finally {
            setIsProcessing(false);
        }
    };

    const totalPages = pdfFiles.reduce((sum, pdf) => sum + pdf.pageCount, 0);
    const totalSize = pdfFiles.reduce((sum, pdf) => sum + pdf.size, 0);
    const activePdf = activeId ? pdfFiles.find((p) => p.id === activeId) : null;

    if (pdfFiles.length === 0) {
        return (
            <div className="space-y-3">
                <StartSheet
                    dropzone={dropzone}
                    title="Drop PDF files here"
                    hint="Two or more, then drag them into order"
                    action="Choose PDF files"
                    disabled={pendingLoads > 0}
                    onFiles={(files) => void onDrop(files, [])}
                    sample={{ label: 'Try two sample files', files: ['contract', 'invoice'] }}
                    scene={<MergeScene />}
                />
                <p role="status" className="text-gray-600">
                    {pendingLoads > 0 ? 'Reading files...' : ''}
                </p>
                {error && <ErrorSlip>{error}</ErrorSlip>}
            </div>
        );
    }

    return (
        <DndContext
            {...LIST_DRAG}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="grid gap-8 min-[54rem]:grid-cols-[minmax(0,1fr)_19rem]">
                <div className="min-w-0 space-y-5">
                    <p className="text-gray-700 tabular-nums">
                        {pdfFiles.length} {pdfFiles.length === 1 ? 'file' : 'files'}, {totalPages}{' '}
                        {totalPages === 1 ? 'page' : 'pages'}, {formatSize(totalSize)}. Drag to set the order
                    </p>
                    <div
                        {...getRootProps()}
                        className={cn(
                            'relative rounded-xl outline-2 outline-offset-8 outline-transparent outline-dashed',
                            isDragActive && 'bg-primary-50 outline-primary',
                        )}
                    >
                        <input {...getInputProps()} />

                        <SortableContext items={pdfFiles.map((p) => p.id)} strategy={rectSortingStrategy}>
                            <div className="flex flex-wrap gap-5 pt-3">
                                {pdfFiles.map((pdf, index) => (
                                    <SortablePdfCard
                                        key={pdf.id}
                                        pdf={pdf}
                                        index={index}
                                        onRotate={rotatePdf}
                                        onRemove={removePdf}
                                        updateThumbnail={updateThumbnail}
                                    />
                                ))}
                            </div>
                        </SortableContext>

                        {/* Overlay for smoother drag */}
                        <DragOverlay dropAnimation={null}>
                            {activePdf ? (
                                <PdfCard
                                    pdf={activePdf}
                                    index={pdfFiles.findIndex((p) => p.id === activePdf.id)}
                                    updateThumbnail={updateThumbnail}
                                    isOverlay
                                    dragWidth={activeDragWidth}
                                />
                            ) : null}
                        </DragOverlay>
                    </div>
                    <AddFiles
                        dropzone={adder}
                        label="Add more PDFs"
                        drive={{ onFiles: (files) => void onDrop(files, []) }}
                    />
                </div>

                <MergeSettings
                    outputFilename={outputFilename}
                    setOutputFilename={setOutputFilename}
                    pageMode={pageMode}
                    setPageMode={setPageMode}
                    standardSize={standardSize}
                    setStandardSize={setStandardSize}
                    error={error}
                    pdfFilesCount={pdfFiles.length}
                    isProcessing={isProcessing}
                    isLoading={pendingLoads > 0}
                    onMerge={mergePdfs}
                />
            </div>
        </DndContext>
    );
}

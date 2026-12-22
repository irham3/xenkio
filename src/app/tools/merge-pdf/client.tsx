'use client';

import { useState, useCallback, useRef } from 'react';
import { useDropzone, FileRejection } from '@/lib/file-drop';
import { motion } from 'motion/react';
import { Trash, Plus } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/components/ui/button';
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
import { StartSheet } from '@/components/tools/start-sheet';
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
import { useLeaveGuard } from '@/lib/leave-guard';
import { StepHeading } from '@/components/tools/step-heading';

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
    // Bumped by "Clear all" so files still being read are not added afterwards.
    const listVersion = useRef(0);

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
        const version = listVersion.current;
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
        if (version !== listVersion.current) return;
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
    const { getRootProps, getInputProps, isDragActive, open } = dropzone;

    const removePdf = (id: string) => {
        setPdfFiles((prev) => prev.filter((pdf) => pdf.id !== id));
        setError(null);
    };

    const clearAll = () => {
        listVersion.current += 1;
        setPdfFiles([]);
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
                <p role="status" className="text-center text-sm text-gray-600">
                    {pendingLoads > 0 ? 'Reading files...' : ''}
                </p>
                {error && (
                    <p role="alert" className="text-center text-sm text-error-600">
                        {error}
                    </p>
                )}
            </div>
        );
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
        >
            <div className="w-full space-y-4">
                {/* Top Bar Info */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                            <span className="font-medium">{pdfFiles.length}</span>
                            <span>file{pdfFiles.length !== 1 ? 's' : ''}</span>
                            <span aria-hidden="true" className="text-gray-300">
                                /
                            </span>
                            <span className="font-medium">{totalPages}</span>
                            <span>page{totalPages !== 1 ? 's' : ''}</span>
                            <span aria-hidden="true" className="text-gray-300">
                                /
                            </span>
                            <span className="font-mono">{formatSize(totalSize)}</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={clearAll}
                            className="h-11 text-gray-600 hover:text-error-600"
                        >
                            <Trash className="w-4 h-4 mr-2" weight="bold" />
                            Clear all
                        </Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                    <div className="space-y-4 lg:col-span-3">
                        <StepHeading step={1}>Files</StepHeading>
                        <div
                            {...getRootProps()}
                            className={cn(
                                'dropzone relative min-h-100 p-4 sm:p-6',
                                isDragActive && 'border-primary bg-primary-100',
                            )}
                        >
                            <input {...getInputProps()} />

                            <SortableContext items={pdfFiles.map((p) => p.id)} strategy={rectSortingStrategy}>
                                <div className="flex flex-wrap gap-4">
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

                                    {/* Add More Card */}
                                    <motion.button
                                        type="button"
                                        className="relative w-[calc(50%-8px)] sm:w-[calc(33.333%-11px)] md:w-[calc(25%-12px)] dropzone p-4 cursor-pointer flex flex-col items-center justify-center text-center min-h-50"
                                        onClick={open}
                                    >
                                        <Plus className="mb-2 size-7 text-brand" weight="bold" />
                                        <span className="text-sm font-medium text-ink">Add PDF</span>
                                    </motion.button>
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

                            {isDragActive && (
                                <div className="absolute inset-0 flex items-center justify-center bg-primary-50/90 rounded-2xl z-20">
                                    <p className="text-lg font-semibold text-brand">Drop PDFs here to add</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="lg:col-span-1">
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
                </div>
            </div>
        </DndContext>
    );
}

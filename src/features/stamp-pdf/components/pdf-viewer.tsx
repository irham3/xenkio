'use client';

import React from 'react';
import { Pencil } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import { BoxOverlay, PageCanvas, PageStage, type LoadedPdf } from '../../sign-pdf/placement';
import { MIN_STAMP_SIZE, STAMP_UNITS_PER_POINT } from '../constants';
import type { PDFStamp } from '../types';
import { StampPreview } from './stamp-preview';

const MIN_SIZE = {
    width: MIN_STAMP_SIZE.width / STAMP_UNITS_PER_POINT,
    height: MIN_STAMP_SIZE.height / STAMP_UNITS_PER_POINT,
};

interface PdfViewerProps {
    pdf: LoadedPdf;
    stamps: PDFStamp[];
    currentPageIndex: number;
    selectedStampId: string | null;
    editingStampId: string | null;
    onUpdateStamp: (id: string, updates: Partial<PDFStamp>) => void;
    onRemoveStamp: (id: string) => void;
    onSelectStamp: (id: string | null) => void;
    onEditStamp: (id: string) => void;
    onPageChange: (index: number) => void;
}

export function PdfViewer({
    pdf,
    stamps,
    currentPageIndex,
    selectedStampId,
    editingStampId,
    onUpdateStamp,
    onRemoveStamp,
    onSelectStamp,
    onEditStamp,
    onPageChange,
}: PdfViewerProps) {
    return (
        <div className="flex flex-col items-center gap-4">
            <div className="h-[70vh] min-h-[480px] w-full">
                <PageStage
                    pdf={pdf}
                    pageIndex={currentPageIndex}
                    onPageChange={onPageChange}
                    onDeselect={() => onSelectStamp(null)}
                >
                    {stamps
                        .filter((s) => s.pageIndex === currentPageIndex)
                        .map((stamp) => (
                            <BoxOverlay
                                key={stamp.id}
                                page={pdf.pages[currentPageIndex]}
                                box={stamp}
                                label={`${stamp.type} stamp`}
                                selected={selectedStampId === stamp.id}
                                minSize={MIN_SIZE}
                                onChange={(box) => onUpdateStamp(stamp.id, box)}
                                onSelect={() => onSelectStamp(stamp.id)}
                                onDeselect={() => onSelectStamp(null)}
                                onRemove={() => onRemoveStamp(stamp.id)}
                                action={
                                    <button
                                        type="button"
                                        aria-label="Edit stamp content"
                                        aria-pressed={editingStampId === stamp.id}
                                        title="Edit content"
                                        className={cn(
                                            'relative block rounded-full border p-1.5 shadow-medium transition-colors after:absolute after:-inset-2',
                                            editingStampId === stamp.id
                                                ? 'border-primary bg-primary text-white'
                                                : 'border-gray-200 bg-surface hover:bg-primary-50 hover:text-brand',
                                        )}
                                        onClick={() => onEditStamp(stamp.id)}
                                    >
                                        <Pencil className="h-3.5 w-3.5" weight="duotone" />
                                    </button>
                                }
                            >
                                <StampPreview stamp={stamp} />
                            </BoxOverlay>
                        ))}
                </PageStage>
            </div>

            {/* Page thumbnails */}
            {pdf.pages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2 max-w-full">
                    {pdf.pages.map((_, i) => {
                        const pageStampCount = stamps.filter((s) => s.pageIndex === i).length;
                        return (
                            <button
                                key={i}
                                type="button"
                                onClick={() => onPageChange(i)}
                                aria-label={`Go to page ${i + 1}`}
                                aria-current={i === currentPageIndex ? 'page' : undefined}
                                className={cn(
                                    'relative flex-shrink-0 w-16 h-20 border-2 rounded overflow-hidden bg-surface transition-colors',
                                    i === currentPageIndex ? 'border-primary' : 'border-gray-200 hover:border-gray-400',
                                )}
                            >
                                <PageCanvas doc={pdf.doc} pageIndex={i} className="object-contain" />
                                {pageStampCount > 0 && (
                                    <span className="absolute top-0.5 right-0.5 bg-primary text-white text-xs font-semibold rounded-full w-4 h-4 flex items-center justify-center">
                                        {pageStampCount}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

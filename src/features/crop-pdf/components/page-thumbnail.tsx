'use client';

import { useState, useRef, useEffect } from 'react';
import { Check } from '@phosphor-icons/react/dist/ssr';
import { cn } from '@/lib/utils';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { PdfCanvas } from './pdf-canvas';

// ============================================================================
// Page thumbnail strip
// ============================================================================
interface PageThumbnailProps {
    pageNumber: number;
    isActive: boolean;
    hasCrop: boolean;
    onClick: () => void;
    pdfDocument: PDFDocumentProxy;
}

export function PageThumbnail({ pageNumber, isActive, hasCrop, onClick, pdfDocument }: PageThumbnailProps) {
    const buttonRef = useRef<HTMLButtonElement>(null);
    const [isVisible, setIsVisible] = useState(false);

    // Long documents only render the thumbnails that are scrolled into view.
    useEffect(() => {
        const button = buttonRef.current;
        if (!button) return;
        const observer = new IntersectionObserver((entries) => {
            if (entries.some((entry) => entry.isIntersecting)) {
                setIsVisible(true);
                observer.disconnect();
            }
        });
        observer.observe(button);
        return () => observer.disconnect();
    }, []);

    return (
        <button
            ref={buttonRef}
            type="button"
            onClick={onClick}
            aria-label={`Page ${pageNumber}`}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
                'relative shrink-0 w-16 h-20 rounded-xl overflow-hidden border-2 transition-colors duration-200',
                isActive
                    ? 'border-primary ring-2 ring-primary-200'
                    : 'border-gray-200 hover:border-primary-300'
            )}
        >
            {isVisible && <PdfCanvas pdfDocument={pdfDocument} pageNumber={pageNumber} scale={0.3} />}
            <div className="absolute bottom-0 inset-x-0 bg-black/60 px-1">
                <span className="text-xs text-white font-medium">{pageNumber}</span>
            </div>
            {hasCrop && (
                <div className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-primary rounded-full flex items-center justify-center">
                    <Check className="w-2 h-2 text-white"  weight="duotone"/>
                </div>
            )}
        </button>
    );
}
